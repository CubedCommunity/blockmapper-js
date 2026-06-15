import {
    SECTION_VOLUME,
    type BiomeData,
    type BlockData,
    type ChunkConstructor,
    type ChunkInterface,
    type ChunkOptions,
    type ChunkSectionInterface,
    type ChunkSectionOptions
} from "@cubedcommunity/chunk";
import type { Version } from "@cubedcommunity/mc-data-anvil";
import { convertFromNbt, type TagObject } from "@cubedcommunity/nbt";
import { TagType, simplify, type List, type NBT } from "prismarine-nbt";
import { readBlockEntities, readPalette } from "../1.13/read";
import { writeBlockEntities, writePalette } from "../1.13/write";
import type { ConverterInterface } from "../types";
import { BitArray } from "../utils/BitArrayNoSpan";
import type { ChunkData, ChunkSectionData, Compound } from "./types";
import { isLightDataEmpty } from "../utils";

export async function loader(
    version: Version,
    chunkOptions: Partial<ChunkOptions>,
    Chunk: ChunkConstructor
): Promise<ConverterInterface>
{
    function readSections(options: ChunkOptions, sections: ChunkSectionData[]): void {
        options.sections = [];

        for (const section of sections) {
            readSection(options.sections, section);
        }
    }

    function readSection(sections: ChunkSectionOptions[], section: ChunkSectionData): void {
        // skip sections that dont have block states (such as outside world height)
        if (!section.block_states) {
            return;
        }

        const bitsPerBlock = Math.max(4, Math.ceil(Math.log2(section.block_states.palette.length)));
        const bitsPerBiome = Math.ceil(Math.log2(section.biomes.palette.length));

        const blocks = 'data' in section.block_states
            ? BitArray.fromLongArray(section.block_states.data!, bitsPerBlock).toArray()
            : Array(SECTION_VOLUME).fill(0);

        const biomes = 'data' in section.biomes
            ? BitArray.fromLongArray(section.biomes.data!, bitsPerBiome).toArray()
            : Array(4 * 4 * 4).fill(0);

        sections.push({
            y: section.Y,
            blocks: {
                palette: readPalette(section.block_states.palette),
                data: blocks
            },
            biomes: {
                palette: section.biomes.palette,
                data: biomes
            },
            blockLight: readLight(section.BlockLight),
            skyLight: readLight(section.SkyLight)
        });
    }

    function readLight(light?: number[]): number[] | undefined {
        if (!light) {
            return;
        }

        const bitArray = new BitArray({ bitsPerValue: 4, capacity: SECTION_VOLUME });
        bitArray.data = new Uint32Array(new Int8Array(light).buffer);

        return bitArray.toArray();
    }

    function writeSections(chunk: ChunkInterface): Compound['value'][] {
        return chunk.sections.map(section => writeSection(section));
    }

    function writeSection(section: ChunkSectionInterface): Compound['value'] {
        const data: Compound['value'] = {
            Y: {
                type: TagType.Byte,
                value: section.y
            },
            block_states: {
                type: TagType.Compound,
                value: writeBlocks(section.blocks)
            },
            biomes: {
                type: TagType.Compound,
                value: writeBiomes(section.biomes!)
            }
        };
        if (!isLightDataEmpty(section.blockLight)) {
            data.BlockLight = {
                type: TagType.ByteArray,
                value: writeLight(section.blockLight)
            };
        }
        if (!isLightDataEmpty(section.skyLight)) {
            data.SkyLight = {
                type: TagType.ByteArray,
                value: writeLight(section.skyLight)
            };
        }

        return data;
    }

    function writeBlocks(blocks: BlockData): Compound['value'] {
        const palette = writePalette(blocks.palette);

        const result: Compound['value'] = {
            palette: {
                type: TagType.List,
                value: {
                    type: TagType.Compound,
                    value: palette
                }
            }
        };

        if (palette.length > 1) {
            const bitsPerBlock = Math.max(4, Math.ceil(Math.log2(palette.length)));
            result.data = {
                type: TagType.LongArray,
                value: BitArray.fromArray(blocks.data, bitsPerBlock).toLongArray()
            };
        }

        return result;
    }

    function writeBiomes(biomes: BiomeData): Compound['value'] {
        const result: Compound['value'] = {
            palette: {
                type: TagType.List,
                value: {
                    type: TagType.String,
                    value: biomes.palette
                }
            }
        };

        if (biomes.palette.length > 1) {
            const bitsPerBiome = Math.ceil(Math.log2(biomes.palette.length));
            result.data = {
                type: TagType.LongArray,
                value: BitArray.fromArray(biomes.data, bitsPerBiome).toLongArray()
            };
        }

        return result;
    }

    function writeLight(light: number[]): number[] {
        return Array.from(new Int8Array(BitArray.fromArray(light, 4).data.buffer));
    }

    function getChunkLevelNbt(chunk: ChunkInterface): Compound['value'] {
        return chunk.nbtData ? (chunk.nbtData as Compound).value : {};
    }

    return {
        nbtToChunk(nbtData: NBT): ChunkInterface {
            const data = simplify(nbtData) as ChunkData;
            const options = Object.assign({}, chunkOptions) as ChunkOptions;

            options.xPos = data.xPos;
            options.zPos = data.zPos;

            readSections(options, data.sections);

            const blockEntities = data.block_entities && data.block_entities.length
                ? convertFromNbt(nbtData.value.block_entities as List<TagType>)
                : [];
            readBlockEntities(options, blockEntities as TagObject[]);

            const chunk = new Chunk(options);
            chunk.nbtData = nbtData;
            chunk.dataVersion = data.DataVersion;

            return chunk;
        },

        chunkToNbt(chunk: ChunkInterface, chunkX: number, chunkZ: number): NBT {
            const data = Object.assign({}, getChunkLevelNbt(chunk));

            data.xPos = { type: TagType.Int, value: chunkX ?? chunk.xPos };
            data.zPos = { type: TagType.Int, value: chunkZ ?? chunk.zPos };
            data.yPos = { type: TagType.Int, value: chunk.minY >> 4 };

            data.DataVersion = {
                type: TagType.Int,
                value: chunk.dataVersion || version.dataVersion
            };

            data.sections = {
                type: TagType.List,
                value: { type: TagType.Compound, value: writeSections(chunk) }
            };

            const blockEntities = writeBlockEntities(chunk.blockEntities);
            data.block_entities = {
                type: TagType.List,
                value: {
                    type: blockEntities.length ? TagType.Compound : 'end' as TagType,
                    value: blockEntities
                }
            };

            delete data.PostProcessing;
            delete data.block_ticks;
            delete data.fluid_ticks;

            return {
                name: '',
                type: TagType.Compound,
                value: data
            };
        }
    };
}
