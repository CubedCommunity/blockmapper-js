import { EMPTY_BLOCK_TYPE, SECTION_VOLUME, type BlockData } from "@cubedcommunity/chunk";
import type { Block } from "@cubedcommunity/types";
import { makeUInt } from "../1.13/read";
import type { Long } from "../1.13/types";
import { neededBits } from "../utils";
import { BitArray } from "../utils/BitArrayNoSpan";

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
