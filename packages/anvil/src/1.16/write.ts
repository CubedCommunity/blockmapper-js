import { neededBits } from "../utils";
import { BitArray } from "../utils/BitArrayNoSpan";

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
