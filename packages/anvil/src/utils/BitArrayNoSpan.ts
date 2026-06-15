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
    valuesPerLong: number;

    constructor(options: BitArrayOptions) {
        const valuesPerLong = Math.floor(64 / options.bitsPerValue);
        const bufferSize = Math.ceil(options.capacity / valuesPerLong) * 2;

        this.capacity = options.capacity;
        this.bitsPerValue = options.bitsPerValue;
        this.valuesPerLong = valuesPerLong;
        this.valueMask = (1 << options.bitsPerValue) - 1;

        this.data = new Uint32Array(bufferSize);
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
        const array = [];

        for (let i = 0; i < this.capacity; i++) {
            array.push(this.get(i));
        }
        return array;
    }

    /**
     * Create a new BitArray from an array of longs
     */
    static fromLongArray(array: [number, number][], bitsPerValue: number): BitArray {
        const bitArray = new BitArray({
            bitsPerValue,
            capacity: Math.floor(64 / bitsPerValue) * array.length
        });
        for (let i = 0; i < array.length; i++) {
            const j = i * 2;
            bitArray.data[j + 1] = array[i]![0];
            bitArray.data[j] = array[i]![1];
        }

        return bitArray;
    }

    /**
     * Create an array of longs from the bit array
     */
    toLongArray(): [number, number][] {
        const array: [number, number][] = [];

        for (let i = 0; i < this.data.length; i += 2) {
            array.push([
                this.data[i + 1]! << 32 >> 32,
                this.data[i]! << 32 >> 32]
            );
        }
        return array;
    }

    /**
     * Get integer value at the given index
     */
    get(index: number): number {
        if (index < 0 || index >= this.capacity) {
            throw new Error('Index is out of bounds');
        }

        const startLongIndex = Math.floor(index / this.valuesPerLong);
        const indexInLong = (index - startLongIndex * this.valuesPerLong) * this.bitsPerValue;

        if (indexInLong >= 32) {
            const indexInStartLong = indexInLong - 32;
            const startLong = this.data[startLongIndex * 2 + 1]!;
            return (startLong >>> indexInStartLong) & this.valueMask;
        }

        const startLong = this.data[startLongIndex * 2]!;
        const indexInStartLong = indexInLong;
        let result = startLong >>> indexInStartLong;
        const endBitOffset = indexInStartLong + this.bitsPerValue;

        if (endBitOffset > 32) {
            // Value stretches across multiple longs
            const endLong = this.data[startLongIndex * 2 + 1]!;
            result |= endLong << (32 - indexInStartLong);
        }
        return result & this.valueMask;
    }

    /**
     * Set integer value at given index
     */
    set(index: number, value: number): void {
        if (index < 0 || index >= this.capacity) {
            throw new Error('Index is out of bounds');
        }
        if (value > this.valueMask) {
            throw new Error('Value does not fit into bits per value');
        }

        const startLongIndex = Math.floor(index / this.valuesPerLong);
        const indexInLong = (index - startLongIndex * this.valuesPerLong) * this.bitsPerValue;

        if (indexInLong >= 32) {
            const indexInStartLong = indexInLong - 32;
            this.data[startLongIndex * 2 + 1] = (
                (this.data[startLongIndex * 2 + 1]! & ~(this.valueMask << indexInStartLong))
                | ((value & this.valueMask) << indexInStartLong)
            ) >>> 0;
            return;
        }

        const indexInStartLong = indexInLong;

        // Clear bits of this value first
        this.data[startLongIndex * 2] = (
            (this.data[startLongIndex * 2]! & ~(this.valueMask << indexInStartLong))
            | ((value & this.valueMask) << indexInStartLong)
        ) >>> 0;

        const endBitOffset = indexInStartLong + this.bitsPerValue;
        if (endBitOffset > 32) {
            // Value stretches across multiple longs
            this.data[startLongIndex * 2 + 1] = (
                (this.data[startLongIndex * 2 + 1]! & ~((1 << (endBitOffset - 32)) - 1))
                | (value >> (32 - indexInStartLong))
            ) >>> 0;
        }
    }

    /**
     * Create new bit array with current data using given capacity
     */
    resize(capacity: number): BitArray {
        const bitArray = new BitArray({
            bitsPerValue: this.bitsPerValue,
            capacity
        });

        const minCapacity = Math.min(capacity, this.capacity);
        for (let i = 0; i < minCapacity; ++i) {
            bitArray.set(i, this.get(i));
        }
        return bitArray;
    }

    /**
     * Create new bit array with current data using given bits per value
     */
    resizeTo(bitsPerValue: number): BitArray {
        const bitArray = new BitArray({
            bitsPerValue,
            capacity: this.capacity
        });

        for (let i = 0; i < this.capacity; ++i) {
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
