import { Block } from "@cubedcommunity/types";

export interface Mapping {
    blocks: Record<string, MappingGroup>
}

export interface MappingGroup extends Record<string, string | BlockMapping> {}

export interface BlockMapping {
    block: string
    biome?: string
    keepStates?: boolean
}

export interface ParsedMapping {
    parsed: true
    blocks: Record<string, ParsedMappingGroup>
}

export interface ParsedMappingGroup extends Record<string, ParsedMappingStates> {}

export interface ParsedMappingStates extends Record<string, ParsedBlockMapping> {}

export interface ParsedBlockMapping {
    block: Block
    biome?: string
    keepStates?: boolean
}

export interface BlockType {
    type: string
    props: string
}
