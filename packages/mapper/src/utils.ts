import type { Block } from "@cubedcommunity/types";
import type {
    BlockMapping,
    BlockType,
    Mapping,
    MappingGroup,
    ParsedBlockMapping,
    ParsedMapping,
    ParsedMappingGroup,
} from "./types";

const _parseCache: Record<string, Block> = {};

export function parseBlockState(str: string): Block {
    let result = _parseCache[str];

    if (!result) {
        result = _parseBlockState(str);
        _parseCache[str] = result;
    }

    return result;
}

/**
 * Parse block state string
 */
function _parseBlockState(str: string): Block {
    if (!str.includes(':')) {
        str = "minecraft:" + str;
    }

    if (str.includes('[')) {
        let [type, props] = str.split('[');
        props = props!.substring(0, props!.length - 1);

        return {
            type: type!,
            properties: Object.fromEntries(
                props.split(',').map(x => x.split('='))
            )
        };
    }

    return {
        type: str,
        properties: {}
    };
}

export function parseBlockName(str: string): BlockType {
    if (!str.includes(':')) {
        str = "minecraft:" + str;
    }

    if (str.includes('[')) {
        let [type, props] = str.split('[');
        props = props!.substring(0, props!.length - 1);

        return {
            type: type!,
            props: normalizeBlockStatesString(props)
        };
    }

    return { type: str, props: '' };
}

const normalizedStateCache = new Map<string | Record<string, string>, string>();

export function normalizeBlockStatesString(input: string | Record<string, string>): string {
    const key = typeof input === 'string' ? input : JSON.stringify(input);
    let result = normalizedStateCache.get(key);

    if (!result) {
        result = _normalizeBlockStatesString(input);
        normalizedStateCache.set(key, result);
        normalizedStateCache.set(result, result);
    }

    return result;
}

function _normalizeBlockStatesString(input: string | Record<string, string>): string {
    const result: string[] = [],
        parsed = typeof input === 'string'
            ? Object.fromEntries(
                input.split(',').map(x => x.split('='))
            )
            : input;

    Object.keys(parsed).sort().forEach(key => {
        result.push(`${key}=${parsed[key]}`);
    });

    return result.join(',');
}

/**
 * Get block mapping for given block
 */
export function getBlockMapping(block: Block, mapping: ParsedMappingGroup): ParsedBlockMapping | undefined {
    if (block.type in mapping) {
        const states = normalizeBlockStatesString(block.properties);

        for (const key in mapping[block.type]!) {
            if (key === states) {
                return mapping[block.type]![key];
            }
        }

        if ('*' in mapping[block.type]!) {
            return mapping[block.type]!['*'];
        }
    }
}

/**
 * Parse mapping
 */
export function parseMapping(mapping: Mapping | ParsedMapping): ParsedMapping {
    if ('parsed' in mapping) {
        return mapping;
    }

    const result: ParsedMapping = {
        parsed: true,
        blocks: {}
    };

    for (const key in mapping.blocks) {
        let newKey = !key.includes(':') && key !== '*'
            ? 'minecraft:' + key
            : key;

        result.blocks[newKey] = parseMappingGroup(mapping.blocks[key]!);
    }

    return result;
}

/**
 * Parse block state keys
 */
export function parseMappingGroup(mapping: MappingGroup): ParsedMappingGroup {
    const map: ParsedMappingGroup = {};

    for (const key in mapping) {
        let entry = mapping[key]!;

        if (typeof entry === 'string') {
            entry = {
                block: entry
            };
        }

        const blockType = parseBlockName(key);

        map[blockType.type] = map[blockType.type] || {};
        map[blockType.type]![blockType.props || '*'] = parseBlockMapping(entry);
    }

    return map;
}

export function parseBlockMapping(mapping: BlockMapping): ParsedBlockMapping {
    const result: ParsedBlockMapping = {
        block: parseBlockState(mapping.block)
    };

    if (mapping.biome) {
        result.biome = mapping.biome;
    }
    if (mapping.keepStates) {
        result.keepStates = mapping.keepStates;
    }

    return result;
}
