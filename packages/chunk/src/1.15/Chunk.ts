import type { PosVector3 } from "@cubedcommunity/types";
import { Chunk as BaseChunk } from "../1.13/Chunk";
import { DEFAULT_BIOME } from "../constants";
import type { ChunkOptions } from "../types";

export class Chunk extends BaseChunk {
    constructor(options: ChunkOptions) {
        super(options);

        this.biomes = options.biomes || {
            data: Array(4 * 4 * 64).fill(0),
            palette: [DEFAULT_BIOME]
        };
    }

    protected override _getBiomeIndex(pos: PosVector3): number {
        return ((pos.y >> 2) & 63) << 4 | ((pos.z >> 2) & 3) << 2 | ((pos.x >> 2) & 3);
    }
}
