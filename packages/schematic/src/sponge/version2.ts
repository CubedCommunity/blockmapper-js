import { ByteArray, Int, Short, convertToNbt, type TagArray, type TagObject } from "@cubedcommunity/nbt";
import type { Block, Entity, PosVector3 } from "@cubedcommunity/types";
import * as nbt from "prismarine-nbt";
import type { NBT } from "prismarine-nbt";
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

const DEFAULT_DV = 1913;

export function read(tag: TagObject): Schematic {
    const blocks: BlockData = {
        palette: [],
        data: [],
        blockEntities: []
    };
    const biomes: BiomeData = {
        palette: [],
        data: [],
        isColumns: true
    };
    const entities: Entity[] = [];

    const paletteList = tag.Palette as Record<string, number | Int>;
    blocks.palette = paletteList ? parsePalette<Block>(paletteList, parseBlockState) : [];
    blocks.data = fromByteArray(tag.BlockData as ByteArray);

    const blockEntities = (tag.BlockEntities || tag.TileEntities || []) as TagObject[];
    blockEntities.forEach((entity) => {
        const pos = entity.Pos as [number, number, number];
        blocks.blockEntities!.push({
            id: entity.Id as string,
            pos: {
                x: pos[0],
                y: pos[1],
                z: pos[2]
            },
            data: entity
        });
    });

    if ('BiomeData' in tag) {
        const biomePalette = tag.BiomePalette as Record<string, number | Int>;
        biomes.palette = biomePalette ? parsePalette<string>(biomePalette) : [];
        biomes.data = fromByteArray(tag.BiomeData as ByteArray);
    }

    if ('Entities' in tag) {
        const worldPos = (tag.Offset || [0, 0, 0]) as [number, number, number];
        (tag.Entities as TagObject[]).forEach((entity) => {
            const pos = entity.Pos as [number, number, number];
            entities.push({
                id: entity.Id as string,
                pos: {
                    x: 0 - (worldPos[0] - pos[0]),
                    y: 0 - (worldPos[1] - pos[1]),
                    z: 0 - (worldPos[2] - pos[2])
                },
                data: 'Data' in entity ? entity.Data as TagObject : entity
            });
        });
    }

    const metadata = tag.Metadata as Record<string, unknown> || {};
    const origin = tag.Offset as [number, number, number] | undefined;
    metadata.origin = {
        x: origin ? origin[0] : 0,
        y: origin ? origin[1] : 0,
        z: origin ? origin[2] : 0,
    };
    if ('WEOffsetX' in metadata) {
        metadata.offset = {
            x: (metadata.WEOffsetX as Int).value,
            y: (metadata.WEOffsetY as Int).value,
            z: (metadata.WEOffsetZ as Int).value
        };
    }

    return new Schematic({
        format: {
            type: 'sponge',
            dataVersion: 'DataVersion' in tag
                ? (tag.DataVersion as Int).value
                : DEFAULT_DV,
            version: 2
        },
        width: (tag.Width as Short).value,
        height: (tag.Height as Short).value,
        length: (tag.Length as Short).value,
        metadata,
        blocks,
        biomes: biomes.data.length ? biomes : undefined,
        entities: entities.length ? entities : undefined
    });
}

export function write(schematic: Schematic): NBT {
    const isFormatEqual = schematic.format.type === 'sponge' && schematic.format.version === 2;

    const data = {
        Version: nbt.int(2),
        DataVersion: nbt.int(schematic.format.dataVersion || DEFAULT_DV),
        Width: nbt.short(schematic.width),
        Height: nbt.short(schematic.height),
        Length: nbt.short(schematic.length),
    } as NBT['value'];

    const metadata: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(schematic.metadata)) {
        if (key !== 'origin' && key !== 'offset') {
            metadata[key] = value;
        }
    }
    if ('offset' in schematic.metadata && !('WEOffsetX' in metadata)) {
        const offset = schematic.metadata.offset as PosVector3;
        metadata.WEOffsetX = new Int(offset.x);
        metadata.WEOffsetY = new Int(offset.y);
        metadata.WEOffsetZ = new Int(offset.z);
    }
    if ('origin' in schematic.metadata) {
        const origin = schematic.metadata.origin as PosVector3;
        data.Offset = nbt.intArray([origin.x, origin.y, origin.z]);
    }
    if (Object.keys(metadata).length) {
        data.Metadata = convertToNbt(metadata as TagObject);
    }

    if (schematic.blocks) {
        data.PaletteMax = nbt.int(schematic.blocks.palette.length);
        data.Palette = convertToNbt(writePalette(schematic.blocks.palette, writeBlockState));
        data.BlockData = convertToNbt(toByteArray(schematic.blocks.data));

        if (isFormatEqual && schematic.blocks.blockEntities && schematic.blocks.blockEntities.length) {
            data.BlockEntities = convertToNbt(
                schematic.blocks.blockEntities.map(entry => entry.data) as TagArray
            );
        }
    }

    if (schematic.biomes) {
        let biomeData = schematic.biomes.data;
        if (!schematic.biomes.isColumns) {
            biomeData = biomeData.slice(0, schematic.width * schematic.length);
        }
        data.BiomePaletteMax = nbt.int(schematic.biomes.palette.length);
        data.BiomePalette = convertToNbt(writePalette(schematic.biomes.palette));
        data.BiomeData = convertToNbt(toByteArray(biomeData));
    }

    if (isFormatEqual && schematic.entities && schematic.entities.length) {
        data.Entities = convertToNbt(
            schematic.entities.map(entry => entry.data) as TagArray
        );
    }

    return nbt.comp(data, "") as NBT;
}
