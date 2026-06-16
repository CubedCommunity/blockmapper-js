import type { TagObject } from "@cubedcommunity/nbt";
import type { Block, Entity } from "@cubedcommunity/types";
import type {
    BlockMapping,
    BlockType,
    ItemMappingGroup,
    ItemMatcher,
    Mapping,
    MappingGroup,
    ParsedBlockMapping,
    ParsedItemMappingGroup,
    ParsedItemMappingReplacement,
    ParsedMapping,
    ParsedMappingGroup,
} from "./types";

export const ITEM_FRAME_ID = 'minecraft:item_frame';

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
    }
}

/**
 * Get item mapping for given entity
 */
export function getItemMapping(entity: Entity, mapping: ParsedMapping['itemFrames']): ParsedItemMappingReplacement | undefined {
    const item = (entity.data.Item || entity.data.item) as TagObject | undefined;
    if (!item || !item.id) {
        return;
    }

    const groups = mapping[item.id as string];
    if (!groups || !groups.length) {
        return;
    }

    return groups.find(map => map.matches(item))?.replacement;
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
        blocks: {},
        itemFrames: {}
    };

    for (const key in mapping.blocks) {
        let newKey = !key.includes(':') && key !== '*'
            ? 'minecraft:' + key
            : key;

        result.blocks[newKey] = parseMappingGroup(mapping.blocks[key]!);
    }

    if ('itemFrames' in mapping) {
        for (const key in mapping.itemFrames) {
            let newKey = !key.includes(':') ? 'minecraft:' + key : key;

            result.itemFrames![newKey] = (mapping.itemFrames![key]!)
                .map(parseItemMapping)
                .sort((a, b) => b.weight - a.weight);
        }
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

export function parseItemMapping(mapping: ItemMappingGroup): ParsedItemMappingGroup {
    const [matches, weight] = buildItemMatcher(mapping);
    let replacement = mapping.replacement;

    if (typeof replacement === 'string') {
        replacement = {
            item: replacement
        };
    } else {
        replacement = Object.assign({}, replacement);
    }

    if (!replacement.item.includes(':')) {
        replacement.item = 'minecraft:' + replacement.item;
    }

    return { matches, weight, replacement };
}

function buildItemMatcher(mapping: ItemMappingGroup): [ItemMatcher, number] {
    const conditions = mapping.conditions;
    if (!conditions) {
        return [() => true, 0];
    }

    if ('nbt' in conditions) {
        return [
            itemNbtMatcher(conditions.nbt),
            Object.keys(conditions.nbt).length
        ];
    }

    return [
        itemComponentsMatcher(conditions.components),
        Object.keys(conditions.components).length
    ];
}
