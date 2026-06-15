import { Block, BlockEntity, Entity } from "@cubedcommunity/types";

export interface SchematicOptions {
    format: {
        type: SchematicType;
        dataVersion?: number;
        version?: number;
    };
    width: number;
    height: number;
    length: number;
    metadata?: Record<string, unknown>;
    blocks?: BlockData;
    biomes?: BiomeData;
    entities?: Entity[];
}

export interface BlockData {
    palette: Block[];
    data: number[];
    blockEntities?: BlockEntity[];
}

export interface BiomeData {
    palette: string[];
    data: number[];
    isColumns: boolean;
}

export type SchematicType = 'sponge' | 'structure' | 'mcedit';
