import { ChunkInterface } from "@cubedcommunity/chunk";
import path from "path";
import { NBT } from "prismarine-nbt";
import { loader } from "./chunk";
import { RegionFile } from "./region";
import { AnvilOptions, ConverterInterface } from "./types";

export class Anvil {
    path: string;
    allowCreateRegions: boolean;
    regions: Record<string, RegionFile>;

    private _converter: Promise<ConverterInterface>;

    constructor (options: AnvilOptions) {
        this.regions = {};
        this.path = options.path;
        this.allowCreateRegions = options.allowCreateRegions || false;

        this._converter = loader(options.version, options.chunkOptions || {});
    }

    /**
     * Load a chunk from given chunk coordinates
     */
    async load(x: number, z: number): Promise<ChunkInterface | null> {
        const data = await this.loadRaw(x, z);
        if (data == null) {
            return null;
        }
        return (await this._converter).nbtToChunk(data);
    }

    /**
     * Load a chunk as raw nbt data from given chunk coordinates
     */
    async loadRaw(x: number, z: number): Promise<NBT | null> {
        const region = await this.getRegion(x, z);
        const result = await region.read(x & 0x1F, z & 0x1F);

        await region.close();
        return result;
    }

    /**
     * Save a chunk at given chunk coordinates
     */
    async save(x: number, z: number, chunk: ChunkInterface): Promise<void> {
        const nbt = (await this._converter).chunkToNbt(chunk, x, z);
        await this.saveRaw(x, z, nbt);
    }

    /**
     * Save nbt data representing a chunk at given chunk coordinates
     */
    async saveRaw(x: number, z: number, nbt: NBT): Promise<void> {
        const region = await this.getRegion(x, z);
        await region.write(x & 0x1F, z & 0x1F, nbt);
        await region.close();
    }

    /**
     * Get all chunks in a region for given region coordinates
     */
    async getAllChunksInRegion(x: number, z: number, raw?: false): Promise<(ChunkInterface | null)[]>;
    async getAllChunksInRegion(x: number, z: number, raw: true): Promise<(NBT | null)[]>;
    async getAllChunksInRegion(x: number, z: number, raw: boolean = false): Promise<(ChunkInterface | NBT | null)[]> {
        const region = await this.getRegion(x * 32, z * 32);
        const chunks: Promise<NBT | null | ChunkInterface>[] = [];
        const load = (raw ? this.loadRaw : this.load).bind(this);

        for (let _x = 0; _x < 32; _x++) {
            for (let _z = 0; _z < 32; _z++) {
                if (region.hasChunk(_x, _z)) {
                    chunks.push(load(x * 32 + _x, z * 32 + _z));
                }
            }
        }

        const result = await Promise.all(chunks);
        await region.close();

        return result;
    }

    /**
     * Retrieve a region instance for given chunk coordinates
     */
    async getRegion(x: number, z: number): Promise<RegionFile> {
        if (typeof x !== 'number' || typeof z !== 'number') {
            throw new Error('Missing x or z arguments.');
        }

        const name = this.getRegionFileName(x, z);
        let region = this.regions[name];

        if (region === undefined) {
            region = new RegionFile(name, this.allowCreateRegions);
            this.regions[name] = region;
            await region.initialize();
        }

        return region;
    }

    /**
     * Close all region file handles
     */
    async close(): Promise<void> {
        return Promise.all(
            Object.keys(this.regions)
            .map(name => this.regions[name]!.close())
        )
        .then(() => {});
    }

    /**
     * Retrieve absolute region filename for given chunk coordinates
     */
    getRegionFileName(x: number, z: number): string {
        const region = { x: x >> 5, z: z >> 5 };

        return path.join(this.path, `r.${region.x}.${region.z}.mca`);
    }
}
