import { DEFAULT_BIOME, type BiomeData } from "@cubedcommunity/chunk";
import type { BiomeData as BiomeInfo } from "@cubedcommunity/mc-data-anvil";
import { convertToNbt, type TagObject } from "@cubedcommunity/nbt";
import type { Block, BlockEntity, Entity } from "@cubedcommunity/types";
import { TagType, type Tags } from "prismarine-nbt";
import { neededBits, sortBlockStates } from "../utils";
import { BitArray } from "../utils/BitArray";

type Compound = Tags[TagType.Compound];

export function writeBlocks(blocks: number[], paletteLength: number): [number, number][] {
    const bitArray = BitArray.fromArray(
        blocks,
        Math.max(4, neededBits(paletteLength - 1))
    );
    const result: [number, number][] = Array(bitArray.data.length / 2);

    for (let i = 0; i < result.length; i++) {
        result[i] = [
            bitArray.data[i * 2 + 1]! << 0,
            bitArray.data[i * 2]! << 0
        ];
    }

    return result;
}

export function writePalette(palette: Block[]): Compound['value'][] {
    const result: Compound['value'][] = [];

    for (const block of palette) {
        const entry: Compound['value'] = {
            Name: {
                type: TagType.String,
                value: block.type
            }
        };

        if (Object.keys(block.properties).length) {
            entry.Properties = {
                type: TagType.Compound,
                value: {}
            };

            for (const [key, value] of Object.entries(sortBlockStates(block.properties))) {
                entry.Properties.value[key] = {
                    type: TagType.String,
                    value: value
                };
            }
        }
        result.push(entry);
    }

    return result;
}

export function writeLight(light: number[]): number[] {
    const bitArray = BitArray.fromArray(light, 4);
    const result: number[] = [];

    for (let i = 0; i < bitArray.data.length; i += 2) {
        let a = bitArray.data[i + 1]!;

        result.push(((a >> 24) & 0xFF) << 24 >> 24);
        result.push(((a >> 16) & 0xFF) << 24 >> 24);
        result.push(((a >> 8) & 0xFF) << 24 >> 24);
        result.push((a & 0xFF) << 24 >> 24);

        a = bitArray.data[i]!;
        result.push(((a >> 24) & 0xFF) << 24 >> 24);
        result.push(((a >> 16) & 0xFF) << 24 >> 24);
        result.push(((a >> 8) & 0xFF) << 24 >> 24);
        result.push((a & 0xFF) << 24 >> 24);
    }

    return result;
}

export function writeBiomes(biomes: BiomeData, biomeInfo: BiomeInfo): number[] {
    const palette = biomes.palette.map(biome => {
        const id = parseInt(biome, 10);
        if (!isNaN(id)) {
            return id;
        }

        biome = biome.replace('minecraft:', '');

        return biome in biomeInfo.index.name
            ? biomeInfo.index.name[biome]!.id
            : biomeInfo.index.name[DEFAULT_BIOME]!.id;
    });

    return biomes.data.map(id => palette[id]!);
}

export function writeEntities(entities: Entity[]): Compound['value'][] {
    return entities.map(
        entity => convertToNbt(entity.data as TagObject).value as Compound['value']
    );
}

export function writeBlockEntities(blockEntities: BlockEntity[]): Compound['value'][] {
    return blockEntities.map(
        entity => convertToNbt(entity.data as TagObject).value as Compound['value']
    );
}
