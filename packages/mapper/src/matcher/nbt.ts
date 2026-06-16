import { Byte, Float, Int, Long, Short, type Tag, type TagObject } from "@cubedcommunity/nbt";
import type { ItemMappingNbt, ItemMatcher } from "../types";
import { TagType, type Tags } from "prismarine-nbt";

export default function itemNbtMatcher(data: ItemMappingNbt['nbt']): ItemMatcher {
    const entries = Object.entries(data).map(parseNbtEntry);

    return (item) => {
        if ('tag' in item) {
            return entries.every(entry => matchPath(item.tag as TagObject, 0, entry));
        }

        return false;
    };
}

interface NbtMatcherEntry {
    path: string[]
    value: string
    matchString: StringMatcher
    matchByte?: ByteMatcher
    matchShort?: ShortMatcher
    matchInt?: IntMatcher
    matchLong?: LongMatcher
    matchFloat?: FloatMatcher
    matchDouble?: DoubleMatcher
    matchElement?: ElementMatcher
}

type StringMatcher = (value: string | Tags[TagType.String]) => boolean;
type ElementMatcher = (value: unknown) => boolean;
type ByteMatcher = (value: Byte | Tags[TagType.Byte]) => boolean;
type ShortMatcher = (value: Short | Tags[TagType.Short]) => boolean;
type IntMatcher = (value: Int | Tags[TagType.Int]) => boolean;
type LongMatcher = (value: Long | Tags[TagType.Long]) => boolean;
type FloatMatcher = (value: Float | Tags[TagType.Float]) => boolean;
type DoubleMatcher = (value: number | Tags[TagType.Double]) => boolean;

function parseNbtEntry([key, value]: [string, string]): NbtMatcherEntry {
    let matchString: StringMatcher;
    if (value.startsWith('regex:')) {
        matchString = matchRegex(value.substring(6));
    }
    else if (value.startsWith('iregex:')) {
        matchString = matchIRegex(value.substring(7));
    }
    else if (value.startsWith('pattern:')) {
        matchString = matchPattern(value.substring(8), compareString);
    }
    else if (value.startsWith('ipattern:')) {
        matchString = matchPattern(value.substring(9).toLowerCase(), compareStringIns);
    }
    else {
        matchString = matchStringExact(value);
    }

    return {
        path: key.split('.'),
        value,
        matchString,

    };
}

function matchPath(nbt: TagObject, index: number, entry: NbtMatcherEntry): boolean {

}

function matchValue(value: Tag, entry: NbtMatcherEntry): boolean {

}

function matchStringExact(pattern: string): StringMatcher {
    return (value) => pattern === (value as string);
}

function matchRegex(pattern: string): StringMatcher {
    const regex = new RegExp(pattern);

    return (value) => regex.test(value as string);
}

function matchIRegex(pattern: string): StringMatcher {
    const regex = new RegExp(pattern, "iu");

    return (value) => regex.test(value as string);
}

type StringComparator = (pattern: string, value: string) => boolean;

function matchPattern(pattern: string, compare: StringComparator): StringMatcher {
    return (value) => {
    };
}

function compareString(pattern: string, value: string): boolean {
    return pattern === value;
}

function compareStringIns(pattern: string, value: string): boolean {
    return pattern === value || pattern === value.toLowerCase();
}
