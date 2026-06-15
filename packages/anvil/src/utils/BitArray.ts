import { neededBits } from "../utils";

export interface BitArrayOptions {
    capacity: number;
    bitsPerValue: number;
}

export class BitArray {
    data: Uint32Array;
    capacity: number;
    bitsPerValue: number;
    valueMask: number;

    constructor(options: BitArrayOptions) {
        this.capacity = options.capacity;
        this.bitsPerValue = options.bitsPerValue;
        this.valueMask = (1 << options.bitsPerValue) - 1;
        this.data = new Uint32Array(Math.ceil((options.capacity * options.bitsPerValue) / 64) * 2);
    }

    /**
     * Create a new BitArray from an array of integers
     */
    static fromArray(array: number[], bitsPerValue: number): BitArray {
        const bitArray = new BitArray({
            bitsPerValue,
            capacity: array.length
        });

        for (let i = 0; i < array.length; i++) {
            bitArray.set(i, array[i]!);
        }
        return bitArray;
    }

    /**
     * Create an array of integers from the bit array
     */
    toArray(): number[] {
        const array: number[] = [];

        for (let i = 0; i < this.capacity; i++) {
            array.push(this.get(i));
        }
        return array;
    }

    /**
     * Get integer value at the given index
     */
    get(index: number): number {
        const bitIndex = index * this.bitsPerValue;
        const startLongIndex = bitIndex >>> 5;
        const startLong = this.data[startLongIndex]!;
        const indexInStartLong = bitIndex & 31;
        let result = startLong >>> indexInStartLong;
        const endBitOffset = indexInStartLong + this.bitsPerValue;

        if (endBitOffset > 32) {
            // Value stretches across multiple longs
            const endLong = this.data[startLongIndex + 1]!;
            result |= endLong << (32 - indexInStartLong);
        }
        return result & this.valueMask;
    }

    /**
     * Set integer value at given index
     */
    set(index: number, value: number): void {
        const bitIndex = index * this.bitsPerValue;
        const startLongIndex = bitIndex >>> 5;
        const indexInStartLong = bitIndex & 31;

        // Clear bits of this value first
        this.data[startLongIndex] = (
            (this.data[startLongIndex]! & ~(this.valueMask << indexInStartLong))
            | ((value & this.valueMask) << indexInStartLong)
        ) >>> 0;

        const endBitOffset = indexInStartLong + this.bitsPerValue;
        if (endBitOffset > 32) {
            // Value stretches across multiple longs
            this.data[startLongIndex + 1] = (
                (this.data[startLongIndex + 1]! & ~((1 << (endBitOffset - 32)) - 1))
                | (value >> (32 - indexInStartLong))
            ) >>> 0;
        }
    }

    /**
     * Create new bit array with current data using given bits per value
     */
    resizeTo(bitsPerValue: number): BitArray {
        const bitArray = new BitArray({
            bitsPerValue,
            capacity: this.capacity
        });

        for (let i = 0; i < this.capacity; i++) {
            const value = this.get(i);
            if (neededBits(value) > bitsPerValue) {
                throw new Error("Existing value in BitArray can't fit in new bits per value");
            }
            bitArray.set(i, value);
        }
        return bitArray;
    }

    length(): number {
        return this.data.length / 2;
    }
}
