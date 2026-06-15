import { ByteArray, Int, IntArray, Short, convertToNbt, type TagObject } from "@cubedcommunity/nbt";
import type { Block, Entity, PosVector3 } from "@cubedcommunity/types";
import * as nbt from "prismarine-nbt";
import { TagType, type NBT, type Tags, } from "prismarine-nbt";
import { Schematic } from "../schematic";
import type { BiomeData, BlockData } from "../types";
import {
    fromByteArray,
    parseBlockState,
    parsePalette,
    toByteArray,
    writeBlockState,
    writePalette
} from "../utils";

const DEFAULT_DV = 3578;

export function read(tag: TagObject): Schematic {
    const blocks: BlockData = {
        palette: [],
        data: [],
        blockEntities: []
    };
    const biomes: BiomeData = {
        palette: [],
        data: [],
        isColumns: false
    };
    const entities: Entity[] = [];

    if ('Blocks' in tag) {
        const blockData = tag.Blocks as TagObject;
        blocks.palette = parsePalette<Block>(
            blockData.Palette as Record<string, number | Int>,
            parseBlockState
        );
        blocks.data = fromByteArray(blockData.Data as ByteArray);

        const blockEntities = (blockData.BlockEntities || []) as TagObject[];
        blockEntities.forEach((entity) => {
            const pos = entity.Pos as [number, number, number];
            blocks.blockEntities!.push({
                id: entity.Id as string,
                pos: {
                    x: pos[0],
                    y: pos[1],
                    z: pos[2]
                },
                data: entity.Data as TagObject
            });
        });
    }

    if ('Biomes' in tag) {
        const biomeData = tag.Biomes as TagObject;
        biomes.palette = parsePalette(biomeData.Palette as Record<string, number | Int>);
        biomes.data = fromByteArray(biomeData.Data as ByteArray);
    }

    if ('Entities' in tag) {
        (tag.Entities as TagObject[]).forEach((entity) => {
            const pos = entity.Pos as [number, number, number];
            entities.push({
                id: entity.Id as string,
                pos: {
                    x: pos[0],
                    y: pos[1],
                    z: pos[2]
                },
                data: entity.Data as TagObject
            });
        });
    }

    const metadata = tag.Metadata as Record<string, unknown> || {};
    const offset = tag.Offset as [number, number, number] | undefined;
    metadata.offset = {
        x: (offset ? offset[0] : 0),
        y: (offset ? offset[1] : 0),
        z: (offset ? offset[2] : 0),
    };
    if ('WorldEdit' in metadata && 'Origin' in (metadata.WorldEdit as TagObject)) {
        const origin = (metadata.WorldEdit as TagObject).Origin as [number, number, number];
        metadata.origin = {
            x: origin[0],
            y: origin[1],
            z: origin[2]
        };
    }

    return new Schematic({
        format: {
            type: 'sponge',
            dataVersion: (tag.DataVersion as Int).value,
            version: 3
        },
        width: (tag.Width as Short).value,
        height: (tag.Height as Short).value,
        length: (tag.Length as Short).value,
        metadata: metadata,
        blocks: blocks.data.length ? blocks : undefined,
        biomes: biomes.data.length ? biomes : undefined,
        entities: entities.length ? entities : undefined
    });
}

export function write(schematic: Schematic): NBT {
    const isFormatEqual = schematic.format.type === 'sponge' && schematic.format.version === 3;

    const data = {
        Version: nbt.int(3),
        DataVersion: nbt.int(schematic.format.dataVersion || DEFAULT_DV),
        Width: nbt.short(schematic.width),
        Height: nbt.short(schematic.height),
        Length: nbt.short(schematic.length)
    } as NBT['value'];

    const metadata: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(schematic.metadata)) {
        if (key !== 'origin' && key !== 'offset') {
            metadata[key] = value;
        }
    }
    if ('origin' in schematic.metadata) {
        const origin = schematic.metadata.origin as PosVector3;
        metadata.WorldEdit = metadata.WorldEdit || {};
        (metadata.WorldEdit as Record<string, unknown>).Origin = new IntArray(origin.x, origin.y, origin.z);
    }
    if ('offset' in schematic.metadata) {
        const offset = schematic.metadata.offset as PosVector3;
        data.Offset = nbt.intArray([offset.x, offset.y, offset.z]);
    }
    if (Object.keys(metadata).length) {
        data.Metadata = convertToNbt(metadata as TagObject);
    }

    if (schematic.blocks) {
        const blocks = {
            Palette: convertToNbt(writePalette(schematic.blocks.palette, writeBlockState)),
            Data: convertToNbt(toByteArray(schematic.blocks.data))
        } as Tags[TagType.Compound]['value'];

        if (isFormatEqual && schematic.blocks.blockEntities && schematic.blocks.blockEntities.length) {
            blocks.BlockEntities = convertToNbt(
                schematic.blocks.blockEntities.map(entity => {
                    return {
                        Id: entity.id,
                        Pos: new IntArray(entity.pos.x, entity.pos.y, entity.pos.z),
                        Data: entity.data as TagObject
                    };
                })
            );
        }
        data.Blocks = {
            type: TagType.Compound,
            value: blocks
        };
    }

    if (schematic.biomes) {
        let biomeData = schematic.biomes.data;
        if (schematic.biomes.isColumns) {
            for (let i = 1; i < schematic.height; i++) {
                biomeData = biomeData.concat(schematic.biomes.data);
            }
        }
        data.Biomes = {
            type: TagType.Compound,
            value: {
                Palette: convertToNbt(writePalette(schematic.biomes.palette)),
                Data: convertToNbt(toByteArray(biomeData))
            }
        };
    }

    if (isFormatEqual && schematic.entities && schematic.entities.length) {
        data.Entities = convertToNbt(
            schematic.entities.map(entity => {
                return {
                    Id: entity.id,
                    Pos: new IntArray(entity.pos.x, entity.pos.y, entity.pos.z),
                    Data: entity.data as TagObject
                };
            })
        );
    }

    return nbt.comp({
        Schematic: {
            type: TagType.Compound,
            value: data
        }
    }, "") as NBT;
}
