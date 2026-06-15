import type {
    ChunkConstructor,
    ChunkInterface,
    ChunkOptions,
    ChunkSectionInterface,
    ChunkSectionOptions
} from "@cubedcommunity/chunk";
import { biomes as getBiomeData, type Version } from "@cubedcommunity/mc-data-anvil";
import { convertFromNbt, type TagObject } from "@cubedcommunity/nbt";
import { TagType, simplify, type List, type NBT } from "prismarine-nbt";
import { readBiomes, readBlockEntities, readEntities, readPalette } from "../1.13/read";
import type { ChunkData, ChunkSectionData, Compound } from "../1.13/types";
import { writeBiomes, writeBlockEntities, writeEntities, writePalette } from "../1.13/write";
import type { ConverterInterface } from "../types";
import { readBlocks, readLight } from "./read";
import { writeBlocks, writeLight } from "./write";
import { isLightDataEmpty } from "../utils";

export async function loader(
    version: Version,
    chunkOptions: Partial<ChunkOptions>,
    Chunk: ChunkConstructor
): Promise<ConverterInterface>
{
    const biomeData = (await getBiomeData(version))!;

    function readSections(options: ChunkOptions, sections: ChunkSectionData[]): void {
        options.sections = [];

        for (const section of sections) {
            readSection(options.sections, section);
        }
    }

    function readSection(sections: ChunkSectionOptions[], section: ChunkSectionData): void {
        const blocks = readBlocks(section.BlockStates, readPalette(section.Palette));

        if (!blocks) {
            return;
        }

        const data: ChunkSectionOptions = {
            y: section.Y,
            blocks: blocks,
            blockLight: readLight(section.BlockLight),
            skyLight: readLight(section.SkyLight)
        };

        sections.push(data);
    }

    function writeSections(chunk: ChunkInterface): Compound['value'][] {
        const sections: Compound['value'][] = [];

        for (let y = 0; y < 16; y++) {
            const section = chunk.sections[y];
            if (section && section.y >= 0 && section.y < 16) {
                sections.push(writeSection(section));
            }
        }

        return sections;
    }

    function writeSection(section: ChunkSectionInterface): Compound['value'] {
        const data: Compound['value'] = {
            Y: {
                type: TagType.Byte,
                value: section.y
            },
            BlockStates: {
                type: TagType.LongArray,
                value: writeBlocks(section.blocks.data, section.blocks.palette.length)
            },
            Palette: {
                type: TagType.List,
                value: {
                    type: TagType.Compound,
                    value: writePalette(section.blocks.palette)
                }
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

    function getChunkLevelNbt(chunk: ChunkInterface): Compound['value'] {
        return chunk.nbtData
            ? ((chunk.nbtData as Compound).value.Level as Compound).value
            : {};
    }

    return {
        nbtToChunk(nbtData: NBT): ChunkInterface {
            const data = simplify(nbtData) as ChunkData;
            const options = Object.assign({}, chunkOptions) as ChunkOptions;

            options.xPos = data.Level.xPos;
            options.zPos = data.Level.zPos;

            readSections(options, data.Level.Sections);
            readBiomes(options, data.Level.Biomes || [], biomeData);

            if (version.majorVersion === '1.16') {
                const entities = data.Level.Entities && data.Level.Entities.length
                    ? convertFromNbt((nbtData.value.Level as Compound).value.Entities as List<TagType>)
                    : [];
                readEntities(options, entities as TagObject[]);
            }

            const blockEntities = data.Level.TileEntities && data.Level.TileEntities.length
                ? convertFromNbt((nbtData.value.Level as Compound).value.TileEntities as List<TagType>)
                : [];
            readBlockEntities(options, blockEntities as TagObject[]);

            const chunk = new Chunk(options);
            chunk.nbtData = nbtData;
            chunk.dataVersion = data.DataVersion;

            return chunk;
        },

        chunkToNbt(chunk: ChunkInterface, chunkX: number, chunkZ: number): NBT {
            const levelData = Object.assign({}, getChunkLevelNbt(chunk));

            levelData.xPos = { type: TagType.Int, value: chunkX ?? chunk.xPos };
            levelData.zPos = { type: TagType.Int, value: chunkZ ?? chunk.zPos };
            levelData.Biomes = { type: TagType.IntArray, value: writeBiomes(chunk.biomes!, biomeData) };
            levelData.Sections = {
                type: TagType.List,
                value: { type: TagType.Compound, value: writeSections(chunk) }
            };

            if (version.majorVersion === '1.16') {
                const entities = writeEntities(chunk.entities!);
                levelData.Entities = {
                    type: TagType.List,
                    value: {
                        type: entities.length ? TagType.Compound : 'end' as TagType,
                        value: entities
                    }
                };
            }
            const blockEntities = writeBlockEntities(chunk.blockEntities);
            levelData.TileEntities = {
                type: TagType.List,
                value: {
                    type: blockEntities.length ? TagType.Compound : 'end' as TagType,
                    value: blockEntities
                }
            };
            // force game to regenerate missing properties
            levelData.shouldSave = {
                type: TagType.Byte,
                value: 1
            };

            delete levelData.PostProcessing;
            delete levelData.TileTicks;
            delete levelData.ToBeTicked;
            delete levelData.LiquidTicks;
            delete levelData.LiquidsToBeTicked;

            return {
                name: '',
                type: TagType.Compound,
                value: {
                    Level: {
                        type: TagType.Compound,
                        value: levelData
                    },
                    DataVersion: {
                        type: TagType.Int,
                        value: chunk.dataVersion || version.dataVersion
                    }
                }
            };
        },
    }
}
