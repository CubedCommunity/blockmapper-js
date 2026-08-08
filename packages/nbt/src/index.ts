import * as nbt from "prismarine-nbt";
import { TagType, parse, type Tags } from "prismarine-nbt";

export class Byte {
    constructor (public value: number) {}
    valueOf() { return this.value }
}

export class Short {
    constructor (public value: number) {}
    valueOf() { return this.value }
}

export class Int {
    constructor (public value: number) {}
    valueOf() { return this.value }
}

export class Long {
    constructor (public value: bigint) {}
    valueOf() { return this.value }
}

export class Float {
    constructor (public value: number) {}
    valueOf() { return this.value }
}

export class Double {
    constructor (public value: number) {}
    valueOf() { return this.value }
}

export class ByteArray extends Array<number> {};
export class ShortArray extends Array<number> {};
export class IntArray extends Array<number> {};

export interface TagArray extends Array<Tag> {
    __nbtType?: TagType
}
export interface TagObject extends Record<string, Tag | undefined | null> {}
export interface TagMap extends Map<string, Tag> {}

export type Tag = Byte | Short | Int | Long | Float | Double | string
    | ByteArray | ShortArray | IntArray | BigInt64Array | TagArray | TagObject | TagMap;

/**
 * Parse and convert nbt data from buffer.
 */
export async function parseNbt(buffer: Buffer, useMaps: boolean = false): Promise<Tag> {
    return convertFromNbt(
        (await parse(buffer)).parsed,
        useMaps
    );
}

/**
 * Convert nbt data to custom tags
 */
export function convertFromNbt(nbt: Tags[TagType], useMaps: boolean = false): Tag {
    switch (nbt.type) {
        case TagType.Byte:
            return new Byte(nbt.value);
        case TagType.Short:
            return new Short(nbt.value);
        case TagType.Int:
            return new Int(nbt.value);
        case TagType.Long:
            return new Long(nbt.value.valueOf() as bigint);
        case TagType.Float:
            return new Float(nbt.value);
        case TagType.Double:
            return new Double(nbt.value);
        case TagType.String:
            return nbt.value;
        case TagType.List:
            const items: TagArray = [];
            nbt.value.value.forEach((item) => {
                items.push(convertFromNbt({type: nbt.value.type, value: item} as Tags[TagType], useMaps));
            });
            items.__nbtType = nbt.value.type;
            return items;
        case TagType.Compound:
            const object = useMaps ? new Map() : {};
            for (const [key, value] of Object.entries(nbt.value)) {
                if (useMaps) {
                    (<TagMap>object).set(key, convertFromNbt(value!, useMaps));
                } else {
                    (<TagObject>object)[key] = convertFromNbt(value!, useMaps);
                }
            }
            return object;
        case TagType.ByteArray:
            const byteArray = new ByteArray();
            nbt.value.forEach(item => byteArray.push(item));
            return byteArray;
        case TagType.ShortArray:
            const shortArray = new ShortArray();
            nbt.value.forEach(item => shortArray.push(item));
            return shortArray;
        case TagType.IntArray:
            const intArray = new IntArray();
            nbt.value.forEach(item => intArray.push(item));
            return intArray;
        case TagType.LongArray:
            return new BigInt64Array(nbt.value.map(value => value.valueOf() as bigint));
        default:
            throw new Error('Invalid tag type');
    }
}

/**
 * Convert custom tags to nbt data
 */
export function convertToNbt(tag: Tag): Tags[TagType] {
    switch (getTagType(tag)) {
        case TagType.Byte:
            return nbt.byte((tag as Byte).value);
        case TagType.Short:
            return nbt.short((tag as Short).value);
        case TagType.Int:
            return nbt.int((tag as Int).value);
        case TagType.Long:
            return nbt.long(tag as [number, number]);
        case TagType.Float:
            return nbt.float((tag as Float).value);
        case TagType.Double:
            return nbt.double((tag as Double).value);
        case TagType.String:
            return nbt.string(tag as string);
        case TagType.ByteArray:
            return nbt.byteArray(getValue(tag) as number[]);
        case TagType.ShortArray:
            return nbt.shortArray(getValue(tag) as number[]);
        case TagType.IntArray:
            return nbt.intArray(getValue(tag) as number[]);
        case TagType.LongArray:
            return {
                type: TagType.LongArray,
                value: getValue(tag) as [number, number][]
            };
        case TagType.List:
            return {
                type: TagType.List,
                value: {
                    type: (tag as TagArray).length
                        ? (tag as TagArray).__nbtType || getTagType((tag as TagArray).find(() => true)!)
                        : 'end' as TagType,
                    value: (tag as TagArray).map(convertToNbt).map(entry => entry.value)
                }
            };
        case TagType.Compound:
            const object: Tags[TagType.Compound]['value'] = {};
            for (const key in tag as TagObject) {
                object[key] = convertToNbt((tag as TagObject)[key]!);
            }
            return {
                type: TagType.Compound,
                value: object
            };
        default:
            throw new Error('Invalid tag type.')
    }
}

function getValue(tag: Tag): Tag | number {
    switch (true) {
        case tag instanceof Byte:
        case tag instanceof Short:
        case tag instanceof Int:
        case tag instanceof Float:
            return tag.value;
        case tag instanceof ByteArray:
        case tag instanceof ShortArray:
        case tag instanceof IntArray:
            return Array.from(tag);
        default:
            return tag;
    }
}

/**
 * Retrieve type of tag
 */
export function getTagType(tag: Tag): TagType {
    switch (true) {
        case tag instanceof Byte:
            return TagType.Byte;
        case tag instanceof Short:
            return TagType.Short;
        case tag instanceof Int:
            return TagType.Int;
        case typeof tag === 'bigint' || tag instanceof Long:
            return TagType.Long;
        case tag instanceof Float:
            return TagType.Float;
        case tag instanceof Double:
            return TagType.Double;
        case typeof tag === 'string':
            return TagType.String;
        case tag instanceof ByteArray:
            return TagType.ByteArray;
        case tag instanceof ShortArray:
            return TagType.ShortArray;
        case tag instanceof IntArray:
            return TagType.IntArray;
        case tag instanceof BigInt64Array:
            return TagType.LongArray;
        case tag instanceof Array:
            return TagType.List;
        case tag.constructor == Object || tag instanceof Map:
            return TagType.Compound;
        default:
            throw new Error('Invalid tag type.');
    }
}
