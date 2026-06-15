import { Block, BlockEntity, Entity, PosVector3 } from "@cubedcommunity/types";
import { NBT } from "prismarine-nbt";

export interface BlockData {
    palette: Block[];
    data: number[];
}

export interface BiomeData {
    palette: string[];
    data: number[];
}

export interface ChunkOptions {
    /**
     * X position of the chunk (in absolute chunks from world x, z origin)
     */
    xPos: number;
    /**
     * Z position of the chunk (in absolute chunks from world x, z origin)
     */
    zPos: number;
    /**
     * Biome data for the chunk (before 1.18)
     */
    biomes?: BiomeData;
    /**
     * Data for the chunk sections
     */
    sections?: ChunkSectionOptions[];
    /**
     * Block entity data
     */
    blockEntities?: BlockEntity[];
    /**
     * Entity data (before 1.17)
     */
    entities?: Entity[];
    /**
     * Minimum build height of the world (as of 1.18).
     * Defaults to -64
     */
    minY?: number;
    /**
     * Total height of the world (as of 1.18).
     * Defaults to 384
     */
    worldHeight?: number;
}

export interface ChunkSectionOptions {
    /**
     * Y position of the section
     */
    y: number;
    /**
     * Block data for the section
     */
    blocks?: BlockData;
    /**
     * Block light data for the section
     */
    blockLight?: number[];
    /**
     * Sky light data for the section
     */
    skyLight?: number[];
    /**
     * Biome data for the section (as of 1.18)
     */
    biomes?: BiomeData;
}

export interface ChunkInterface extends Iterable<PosVector3> {
    /**
     * X position of the chunk (in absolute chunks from world x, z origin)
     */
    xPos: number;
    /**
     * Z position of the chunk (in absolute chunks from world x, z origin)
     */
    zPos: number;
    /**
     * Minimum build height of the world
     */
    minY: number;
    /**
     * Total height of the world (as of 1.18)
     */
    worldHeight: number;

    nbtData?: NBT;
    dataVersion?: number;

    /**
     * The chunk sections in the chunk
     */
    sections: ChunkSectionInterface[];
    /**
     * Biome data for the chunk.
     *
     * Always present in versions below 1.18.
     * Moved to sections as of 1.18.
     */
    biomes?: BiomeData;
    /**
     * Entity data in the chunk.
     * Note: positions are relative to world origin.
     *
     * Always present in versions below 1.17.
     * Moved to different file as of 1.17.
     */
    entities?: Entity[];
    /**
     * Block entity data in the chunk.
     * Note: positions are relative to world origin.
     */
    blockEntities: BlockEntity[];

    /**
     * Retrieve chunk section at given Y position
     */
    getSection(pos: PosVector3): ChunkSectionInterface | undefined;

    /**
     * Retrieve block at given position
     */
    getBlock(pos: PosVector3): Block;

    /**
     * Set block at given position.
     * Defaults to `minecraft:air` if omitted.
     */
    setBlock(pos: PosVector3, block?: Block | string): void;

    /**
     * Retrieve biome at given position
     */
    getBiome(pos: PosVector3): string;

    /**
     * Set biome at given position
     */
    setBiome(pos: PosVector3, biome: string): void;

    /**
     * Retrieve block light at given position
     */
    getBlockLight(pos: PosVector3): number;

    /**
     * Set block light at given position
     */
    setBlockLight(pos: PosVector3, light: number): void

    /**
     * Retrieve sky light at given position
     */
    getSkyLight(pos: PosVector3): number;

    /**
     * Set sky light at given position
     */
    setSkyLight(pos: PosVector3, light: number): void;

    /**
     * Retrieve block entity at given position
     */
    getBlockEntity(pos: PosVector3): BlockEntity | undefined;

    /**
     * Retrieve entity at given position
     */
    getEntity(pos: PosVector3): Entity | undefined;
}

export interface ChunkConstructor {
    readonly section: ChunkSectionConstructor;
    readonly prototype: ChunkInterface;
    new (options: ChunkOptions): ChunkInterface;
}

export interface ChunkSectionInterface extends Iterable<PosVector3> {
    /**
     * Y position of the section
     */
    y: number;
    /**
     * Block data in the section
     */
    blocks: BlockData;
    /**
     * Block light in the section
     */
    blockLight: number[];
    /**
     * Sky light in the section
     */
    skyLight: number[];
    /**
     * Biome data in the section.
     *
     * Not present in versions below 1.18.
     * Always present as of 1.18.
     */
    biomes?: BiomeData;

    /**
     * Retrieve block at given position
     */
    getBlock(pos: PosVector3): Block;

    /**
     * Set block at given position
     */
    setBlock(pos: PosVector3, block: Block): void;

    /**
     * Retrieve biome at given position
     */
    getBiome(pos: PosVector3): string;

    /**
     * Set biome at given position
     */
    setBiome(pos: PosVector3, biome: string): void;

    /**
     * Retrieve block light at given position
     */
    getBlockLight(pos: PosVector3): number;

    /**
     * Set block light at given position
     */
    setBlockLight(pos: PosVector3, light: number): void

    /**
     * Retrieve sky light at given position
     */
    getSkyLight(pos: PosVector3): number;

    /**
     * Set sky light at given position
     */
    setSkyLight(pos: PosVector3, light: number): void;

    /**
     * Checks if the section is empty (contains only empty blocks / air)
     */
    isEmpty(): boolean;
}

export interface ChunkSectionConstructor {
    readonly prototype: ChunkSectionInterface;
    new (options: ChunkSectionOptions): ChunkSectionInterface;
}
