import type { Block, PosVector3 } from "@cubedcommunity/types";
import { BIOME_SECTION_VOLUME, DEFAULT_BIOME, EMPTY_BLOCK_TYPE, SECTION_VOLUME } from "../constants";
import type { BiomeData, BlockData, ChunkSectionInterface, ChunkSectionOptions } from "../types";
import { getBlockIndex, isBlockEqual } from "../utils";

export class ChunkSection implements ChunkSectionInterface {
    y: number;
    blocks: BlockData;
    biomes: BiomeData;
    blockLight: number[];
    skyLight: number[];

    constructor(options: ChunkSectionOptions) {
        this.blocks = options.blocks || {
            data: Array(SECTION_VOLUME).fill(0),
            palette: [{ type: EMPTY_BLOCK_TYPE, properties: {} }]
        };

        this.biomes = options.biomes || {
            data: Array(BIOME_SECTION_VOLUME).fill(0),
            palette: [DEFAULT_BIOME]
        };

        this.y = options.y;
        this.blockLight = options.blockLight || Array(SECTION_VOLUME).fill(0);
        this.skyLight = options.skyLight || Array(SECTION_VOLUME).fill(0);
    }

    getBlock(pos: PosVector3): Block {
        const id = this.blocks.data[getBlockIndex(pos)]!;
        return this.blocks.palette[id]!;
    }

    setBlock(pos: PosVector3, block: Block | string): void {
        const index = getBlockIndex(pos);
        const oldId = this.blocks.data[index]!;

        if (typeof block === 'string') {
            block = {
                type: block,
                properties: {}
            };
        }

        // if id >= 0, new block exists in palette at id
        let id = this.blocks.palette.findIndex(item => isBlockEqual(item, block));

        // check if all instances of old block would be removed
        if (!this._arrayHasMultiple(this.blocks.data, oldId)) {
            if (id === -1) {
                // replace old block with new
                this.blocks.palette[oldId] = block;
            } else {
                this.blocks.data[index] = id;
                // remove old id, shift palette down, and adjust ids in data array
                this.blocks.palette.splice(oldId, 1);
                this.blocks.data.forEach((value, index, list) => {
                    if (value > oldId) {
                        list[index]! -= 1;
                    }
                });
            }
        } else {
            if (id === -1) {
                id = this.blocks.palette.length;
            }
            this.blocks.palette[id] = block;
            this.blocks.data[index] = id;
        }
    }

    getBiome(pos: PosVector3): string {
        const id = this.biomes.data[this._getBiomeIndex(pos)]!;
        return this.biomes.palette[id]!;
    }

    setBiome(pos: PosVector3, biome: string): void {
        const index = this._getBiomeIndex(pos);
        const oldId = this.biomes.data[index]!;

        // if id >= 0, new biome exists in palette at id
        let id = this.biomes.palette.findIndex(item => item === biome);

        if (!this._arrayHasMultiple(this.biomes.data, oldId)) {
            if (id === -1) {
                // replace old biome with new
                this.biomes.palette[oldId] = biome;
            } else {
                this.biomes.data[index] = id;
                // remove old id, shift palette down, and adjust ids in data array
                this.biomes.palette.splice(oldId, 1);
                this.biomes.data.forEach((value, index, list) => {
                    if (value > oldId) {
                        list[index]! -= 1;
                    }
                });
            }
        } else {
            if (id === -1) {
                id = this.biomes.palette.length;
            }
            this.biomes.palette[id] = biome;
            this.biomes.data[index] = id;
        }
    }

    getBlockLight(pos: PosVector3): number {
        return this.blockLight[getBlockIndex(pos)]!;
    }

    setBlockLight(pos: PosVector3, light: number): void {
        if (light < 0 || light > 15) {
            throw new Error('Block light value must be from 0 to 15');
        }

        this.blockLight[getBlockIndex(pos)] = light;
    }

    getSkyLight(pos: PosVector3): number {
        return this.skyLight[getBlockIndex(pos)]!;
    }

    setSkyLight(pos: PosVector3, light: number): void {
        if (light < 0 || light > 15) {
            throw new Error('Sky light value must be from 0 to 15');
        }

        this.skyLight[getBlockIndex(pos)] = light;
    }

    isEmpty(): boolean {
        const id = this.blocks.palette.findIndex(block => block.type === EMPTY_BLOCK_TYPE);

        if (id === -1) {
            return false;
        }

        return this.blocks.data.filter(state => state !== id).length === 0;
    }

    protected _getBiomeIndex(pos: PosVector3): number {
        return ((pos.y >> 2) & 3) << 4 | ((pos.z >> 2) & 3) << 2 | ((pos.x >> 2) & 3);
    }

    private _arrayHasMultiple(data: any[], value: any): boolean {
        let found = 0;

        for (let i = 0; i < data.length; i++) {
            if (data[i] === value) {
                found++;
                if (found > 1) {
                    return true;
                }
            }
        }

        return false;
    }

    [Symbol.iterator](): Iterator<PosVector3> {
        let nextX = 0;
        let nextY = 0;
        let nextZ = 0;
        let done = false;

        return {
            next: () => {
                const result = { x: nextX, y: nextY, z: nextZ };

                if (nextX === -1) {
                    done = true;
                }
                if (++nextX > 15) {
                    nextX = 0;
                    if (++nextZ > 15) {
                        nextZ = 0;
                        if (++nextY > 15) {
                            nextX = -1;
                        }
                    }
                }

                return {
                    done,
                    value: result
                };
            }
        };
    }
}
