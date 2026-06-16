import { TagObject } from "@cubedcommunity/nbt";
import { Block } from "@cubedcommunity/types";

export interface Mapping {
    blocks: Record<string, MappingGroup>
    itemFrames?: Record<string, ItemMappingGroup[]>
}

export interface MappingGroup extends Record<string, string | BlockMapping> {}

export interface BlockMapping {
    block: string
    biome?: string
    keepStates?: boolean
}

export interface ItemMappingGroup {
    conditions?: ItemMappingNbt | ItemMappingComponents
    replacement: string | ItemMappingReplacement
}

export interface ItemMappingNbt {
    nbt: Record<string, string>
}

export interface ItemMappingComponents {
    components: Record<string, string>
}

export interface ItemMappingReplacement {
    item: string
    data?: Record<string, any>
    replaceData?: boolean
}

export interface ParsedMapping {
    parsed: true
    blocks: Record<string, ParsedMappingGroup>
    itemFrames: Record<string, ParsedItemMappingGroup[]>
}

export interface ParsedMappingGroup extends Record<string, ParsedMappingStates> {}

export interface ParsedMappingStates extends Record<string, ParsedBlockMapping> {}

export interface ParsedBlockMapping {
    block: Block
    biome?: string
    keepStates?: boolean
}

export interface ParsedItemMappingGroup {
    matches: ItemMatcher
    weight: number
    replacement: ParsedItemMappingReplacement
}

export type ItemMatcher = (item: TagObject) => boolean;

export interface ParsedItemMappingReplacement {
    item: string
    data?: Record<string, any>
    replaceData?: boolean
}

export interface BlockType {
    type: string
    props: string
}
