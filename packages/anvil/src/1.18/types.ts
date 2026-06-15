import { TagType, Tags } from "prismarine-nbt";

export interface ChunkData {
    xPos: Int;
    zPos: Int;
    yPos: Int;
    sections: ChunkSectionData[];
    block_entities?: ChunkBlockEntityData[];
    DataVersion: Int;
}

export interface ChunkSectionData {
    Y: Byte;
    block_states: ChunkSectionBlockData;
    biomes: ChunkSectionBiomeData;
    BlockLight?: Byte[];
    SkyLight?: Byte[];
}

export interface ChunkSectionBlockData {
    palette: BlockPaletteEntry[];
    data?: Long[];
}

export interface BlockPaletteEntry {
    Name: string;
    Properties?: Record<string, string>;
}

export interface ChunkSectionBiomeData {
    palette: string[];
    data?: Long[];
}

export interface ChunkBlockEntityData extends Record<string, unknown> {
    id: string;
    x: Int;
    y: Int;
    z: Int;
}

export type Byte = number;

export type Short = number;

export type Int = number;

export type Long = [number, number];

export type Double = number;

export type Compound = Tags[TagType.Compound];
