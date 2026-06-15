import { ChunkConstructor, ChunkInterface, ChunkOptions } from "@cubedcommunity/chunk";
import { Version } from "@cubedcommunity/mc-data-anvil";
import { NBT } from "prismarine-nbt";

export interface AnvilOptions {
    version: string;
    path: string;
    chunkOptions?: ChunkOptions;
    allowCreateRegions?: boolean;
}

export interface ConverterInterface {
    /**
     * Create a Chunk instance from nbt data.
     */
    nbtToChunk(nbtData: NBT): ChunkInterface;

    /**
     * Convert a Chunk instance to nbt data.
     */
    chunkToNbt(chunk: ChunkInterface, chunkX: number, chunkZ: number): NBT;
}

export type ConverterLoader = (
    version: Version,
    options: Partial<ChunkOptions>,
    Chunk: ChunkConstructor
) => Promise<ConverterInterface>;
