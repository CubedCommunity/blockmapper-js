import { ByteArray, Int, type TagObject } from "@cubedcommunity/nbt";
import type { Block } from "@cubedcommunity/types";
import { Schematic } from "../schematic";
import type { BlockData } from "../types";
import { parseBlockState } from "../utils";
import legacyMapper from "./legacy.json";

export function read(tag: TagObject): Schematic {
    const blocks: BlockData = {
        palette: [],
        data: []
    };

    const blockIds = tag.Blocks as ByteArray;
    const blockData = tag.Data as ByteArray;
    const materials = tag.Materials as string;
    const width = (tag.Width as Int).value;
    const height = (tag.Height as Int).value;
    const length = (tag.Length as Int).value;

    const palette: Record<string, number> = {};
    for (let x = 0; x < width; ++x) {
        for (let y = 0; y < height; ++y) {
            for (let z = 0; z < length; ++z) {
                const index = y * width * length + z * width + x;
                const id = `${blockIds[index]}:${blockData[index]}`;
                let key = (legacyMapper.blocks as Record<string, string>)[id];
                if (!key) {
                    throw new Error('Unknown legacy block: ' + id);
                }

                let state: number;
                if (key in palette) {
                    state = palette[key]!;
                } else {
                    state = blocks.palette.push(parseBlockState<Block>(key)) - 1;
                    palette[key] = state;
                }

                blocks.data[index] = state;
            }
        }
    }

    return new Schematic({
        format: {
            type: 'mcedit',
            version: materials === 'Alpha' ? 1 : undefined,
        },
        width,
        height,
        length,
        blocks
    });
}
