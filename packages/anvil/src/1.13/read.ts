import { EMPTY_BLOCK_TYPE, SECTION_VOLUME, type BlockData, type ChunkOptions } from "@cubedcommunity/chunk";
import type { BiomeData as BiomeInfo } from "@cubedcommunity/mc-data-anvil";
import type { Int, TagObject } from "@cubedcommunity/nbt";
import type { Block } from "@cubedcommunity/types";
import { neededBits } from "../utils";
import { BitArray } from "../utils/BitArray";
import type { BlockPaletteEntry, Long } from "./types";

export function readBlocks(blocks: Long[] = [], palette: Block[]): BlockData | undefined {
    if (!blocks.length
        || palette.length === 1 && palette[0]!.type === EMPTY_BLOCK_TYPE
    ) {
        return;
    }

    const data = new BitArray({
        bitsPerValue: Math.max(4, neededBits(palette.length - 1)),
        capacity: SECTION_VOLUME
    });

    for (let i = 0; i < blocks.length; i++) {
        data.data[i * 2] = blocks[i]![1] >>> 0;
        data.data[i * 2 + 1] = blocks[i]![0] >>> 0;
    }

    return { data: data.toArray(), palette };
}

export function readPalette(palette: BlockPaletteEntry[] = []): Block[] {
    return palette.map(block => ({
        type: block.Name,
        properties: block.Properties || {}
    }));
}

export function readLight(light?: number[]): number[] | undefined {
    if (!light) {
        return;
    }

    const data = new BitArray({ bitsPerValue: 4, capacity: SECTION_VOLUME });
    for (let i = 0; i < data.data.length; i += 2) {
        const i4 = i * 4;
        data.data[i + 1] = makeUInt(light[i4]!, light[i4 + 1]!, light[i4 + 2]!, light[i4 + 3]!)
        data.data[i] = makeUInt(light[i4 + 4]!, light[i4 + 5]!, light[i4 + 6]!, light[i4 + 7]!)
    }

    return data.toArray();
}

export function readBiomes(options: ChunkOptions, biomes: number[], biomeInfo: BiomeInfo): void {
    if (!biomes.length) {
        return;
    }

    options.biomes = {
        data: [],
        palette: []
    };

    const paletteIndex: Record<string, number> = {};

    for (const id of biomes) {
        const biome = id in biomeInfo.index.id
            ? 'minecraft:' + biomeInfo.index.id[id]!.name
            : id.toString();

        if (!paletteIndex[biome]) {
            paletteIndex[biome] = options.biomes.palette.length;
            options.biomes.palette.push(biome);
        }
        options.biomes.data.push(paletteIndex[biome]!);
    }
}

export function readEntities(options: ChunkOptions, entities: TagObject[]): void {
    if (!entities.length) {
        return;
    }

    options.entities = entities.map(entity => ({
        id: entity.id as string,
        pos: {
            x: (entity.Pos as number[])[0]!,
            y: (entity.Pos as number[])[1]!,
            z: (entity.Pos as number[])[2]!
        },
        data: entity
    }));
}

export function readBlockEntities(options: ChunkOptions, blockEntities: TagObject[]): void {
    if (!blockEntities.length) {
        return;
    }

    options.blockEntities = blockEntities.map(entity => ({
        id: entity.id as string,
        pos: {
            x: (entity.x as Int).value,
            y: (entity.y as Int).value,
            z: (entity.z as Int).value
        },
        data: entity
    }));
}

export function makeUInt(a: number, b: number, c: number, d: number): number {
    return (((a & 0xFF) << 24) | ((b & 0xFF) << 16) | ((c & 0xFF) << 8) | (d & 0xFF)) >>> 0;
}
