import { TagType, Tags } from "prismarine-nbt";

export interface ChunkData {
    Level: {
        xPos: Int;
        zPos: Int;
        Sections: ChunkSectionData[];
        Biomes?: Int[];
        Entities?: ChunkEntityData[];
        TileEntities?: ChunkBlockEntityData[];
    };
    DataVersion: Int;
}

export interface ChunkSectionData {
    Y: Byte;
    BlockStates?: Long[]
    Palette?: BlockPaletteEntry[];
    BlockLight?: Byte[];
    SkyLight?: Byte[];
}

export interface BlockPaletteEntry {
    Name: string;
    Properties?: Record<string, string>;
}

export interface ChunkEntityData extends Record<string, unknown> {
    id: string;
    Pos: [Double, Double, Double];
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
