import { ByteArray, Int } from "@cubedcommunity/nbt";
import type { Block } from "@cubedcommunity/types";

export function isEqual(obj: Record<string, any>, props: Record<string, any>): boolean {
    for (let key of Object.keys(props)) {
        if (!(key in obj) || props[key] !== obj[key]) {
            return false;
        }
    }
    return true;
}

export function isBlockEqual(block1: Block, block2: Block): boolean {
    return block2.type === block1.type
        && isEqual(block1.properties, block2.properties)
        && isEqual(block2.properties, block1.properties);
}

/**
 * Parse palette data
 */
export function parsePalette<T>(data: Record<string, number | Int>, parser?: (str: string) => T): T[] {
    const result: T[] = [];

    for (const [str, id] of Object.entries(data)) {
        result[id instanceof Int ? id.value : id] = parser ? parser(str) : str as T;
    }

    return result;
}

/**
 * Write palette data
 */
export function writePalette<T>(data: T[], replacer?: (value: T) => string): Record<string, Int> {
    const result: Record<string, Int> = {};

    data.forEach((value, id) => {
        result[replacer ? replacer(value) : value as string] = new Int(id);
    });

    return result;
}

/**
 * Parse block state string
 */
export function parseBlockState<T>(str: string): T {
    if (str.includes('[')) {
        let [type, props] = str.split('[');
        props = props!.substring(0, props!.length - 1);

        return {
            type: type!,
            properties: Object.fromEntries(
                props.split(',').map(x => x.split('='))
            )
        } as T;
    }

    return {
        type: str,
        properties: {}
    } as T;
}

export type BlockStates = Record<string, string>;

/**
 * Sort block states
 */
export function sortBlockStates(states: BlockStates): BlockStates {
    const result: BlockStates = {};

    Object.keys(states).sort().forEach(key => {
        result[key] = states[key]!;
    });

    return result;
}

/**
 * Write block state string
 */
export function writeBlockState(value: Block): string {
    let result: string = value.type;
    const blockStates = sortBlockStates(value.properties);
    const props: string[] = [];

    for (const key in blockStates) {
        props.push(`${key}=${blockStates[key]}`);
    }

    if (props.length) {
        result += `[${props.join(',')}]`;
    }

    return result;
}

/**
 * Convert byte array to varint array
 */
export function fromByteArray(data: ByteArray): number[] {
    const result: number[] = [];
    let i = 0;

    while (i < data.length) {
        let value = 0;
        let varintLength = 0;

        while (true) {
            value |= (data[i]! & 127) << (varintLength++ * 7);
            if (varintLength > 5) {
                throw new Error('VarInt too big');
            }
            if ((data[i++]! & 128) !== 128) {
                break;
            }
        }
        result.push(value);
    }
    return result;
}

/**
 * Convert varint array to byte array
 */
export function toByteArray(data: number[]): ByteArray {
    const result: ByteArray = new ByteArray();

    for (let id of data) {
        while ((id & -128) !== 0) {
            result.push((id | 128) << 24 >> 24);
            id >>>= 7;
        }
        result.push(id << 24 >> 24);
    }

    return result;
}
