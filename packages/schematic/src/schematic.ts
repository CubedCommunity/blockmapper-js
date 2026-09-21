import type { Block, BlockEntity, Entity, PosVector3 } from "@cubedcommunity/types";
import type { BiomeData, BlockData, SchematicOptions, SchematicType } from "./types";
import { isBlockEqual, isEqual } from "./utils";

export class Schematic implements Iterable<PosVector3> {
    format: {
        type: SchematicType;
        dataVersion?: number;
        version?: number;
    };
    width: number;
    height: number;
    length: number;
    metadata: Record<string, unknown>;
    blocks?: BlockData;
    biomes?: BiomeData;
    entities?: Entity[];

    private _blockCounts: Map<number, number> = new Map();
    private _biomeCounts: Map<number, number> = new Map();

    constructor (options: SchematicOptions) {
        this.format = options.format;
        this.width = options.width;
        this.height = options.height;
        this.length = options.length;
        this.metadata = options.metadata || {};
        this.blocks = options.blocks;
        this.biomes = options.biomes;
        this.entities = options.entities;

        this._readBlockCounts();
        this._readBiomeCounts();
    }

    /**
     * Returns if position is within the bounds of the schematic.
     */
    contains(pos: PosVector3): boolean {
        return pos.x < this.width
            && pos.y < this.height
            && pos.z < this.length
            && pos.x >= 0
            && pos.y >= 0
            && pos.z >= 0;
    }

    /**
     * Retrieve block at given position.
     */
    getBlock(pos: PosVector3): Block | undefined {
        if (!this.blocks || !this.contains(pos)) {
            return undefined;
        }

        const id = this.blocks.data[this._getIndex(pos)]!;
        return this.blocks.palette[id];
    }

    /**
     * Set block at given position.
     * Defaults to `minecraft:air` if omitted.
     */
    setBlock(pos: PosVector3, block?: Block | string): void {
        if (!this.blocks || !this.contains(pos)) {
            return;
        }

        if (!block) {
            block = 'minecraft:air';
        }
        if (typeof block === 'string') {
            block = { type: block, properties: {} };
        }

        // index of pos in data blocks array
        const idx = this._getIndex(pos);
        // old block id existing at index
        const oldId = this.blocks.data[idx]!;

        // if id >= 0, new block exists in palette at id
        let id = this.blocks.palette.findIndex(item => isBlockEqual(item, block));

        // check if all instances of existing block would be removed once new block is set
        if (this._blockCounts.get(oldId) === 1) {
            if (id === -1) {
                // replace old block with new
                this.blocks.palette[oldId] = block;
            } else {
                this._blockCounts.delete(oldId);
                this._blockCounts.set(id, (this._blockCounts.get(id) || 0) + 1);

                this.blocks.data[idx] = id;
                // remove old id and shift palette down, adjusting ids in data array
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
            this._blockCounts.set(id, (this._blockCounts.get(id) || 0) + 1);
            this.blocks.palette[id] = block;
            this.blocks.data[idx] = id;
        }

        // Remove block entity at same position so theres no conflicts
        const blockEntity = this.getBlockEntity(pos);
        if (blockEntity) {
            this.blocks.blockEntities!.splice(this.blocks.blockEntities!.indexOf(blockEntity), 1);
        }
    }

    /**
     * Retrieve biome at given position
     */
    getBiome(pos: PosVector3): string | undefined {
        if (!this.biomes || !this.contains(pos)) {
            return undefined;
        }

        if (this.biomes.isColumns) {
            pos = {x: pos.x, y: 0, z: pos.z};
        }

        const id = this.biomes.data[this._getIndex(pos)]!;
        return this.biomes.palette[id];
    }

    /**
     * Set biome at given position.
     */
    setBiome(pos: PosVector3, biome: string): void {
        if (!this.biomes || !this.contains(pos)) {
            return;
        }

        if (this.biomes.isColumns) {
            pos = {x: pos.x, y: 0, z: pos.z};
        }

        const idx = this._getIndex(pos);
        const oldId = this.biomes.data[idx]!;

        // if id >= 0, new biome exists in palette at id
        let id = this.biomes.palette.findIndex(item => item === biome);

        // check if all instances of existing biome would be removed once new biome is set
        if (this._biomeCounts.get(oldId) === 1) {
            if (id === -1) {
                // replace old biome with new
                this.biomes.palette[oldId] = biome;
            } else {
                this._biomeCounts.delete(oldId);
                this._biomeCounts.set(id, (this._biomeCounts.get(id) || 0) + 1);

                this.biomes.data[idx] = id;
                // remove old id and shift palette down, adjusting ids in data array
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
            this.biomes.data[idx] = id;
            this._biomeCounts.set(id, (this._biomeCounts.get(id) || 0) + 1);
        }
    }

    /**
     * Retrieve block entity data at given position.
     */
    getBlockEntity(pos: PosVector3): BlockEntity | undefined {
        if (!this.blocks || !this.blocks.blockEntities || !this.contains(pos)) {
            return;
        }

        return this.blocks.blockEntities.find((entity) => isEqual(entity.pos, pos));
    }

    /**
     * Retrieve entity data at given position.
     */
    getEntity(pos: PosVector3): Entity | undefined {
        if (!this.entities || !this.contains(pos)) {
            return;
        }

        return this.entities.find((entity) => {
            const entityPos = {
                x: Math.floor(entity.pos.x),
                y: Math.floor(entity.pos.y),
                z: Math.floor(entity.pos.z)
            };
            return isEqual(entityPos, pos);
        });
    }

    /**
     * Retrieve list of entities at given position.
     */
    getEntities(pos: PosVector3): Entity[] {
        if (!this.entities || !this.contains(pos)) {
            return [];
        }

        return this.entities.filter((entity) => {
            const entityPos = {
                x: Math.floor(entity.pos.x),
                y: Math.floor(entity.pos.y),
                z: Math.floor(entity.pos.z)
            };
            return isEqual(entityPos, pos);
        });
    }

    private _getIndex(pos: PosVector3): number {
        return (pos.y * this.length + pos.z) * this.width + pos.x;
    }

    private _readBlockCounts(): void {
        if (!this.blocks)
            return;

        this.blocks.data.forEach(id => {
            const count = this._blockCounts.get(id) || 0;
            this._blockCounts.set(id, count + 1);
        });
    }

    private _readBiomeCounts(): void {
        if (!this.biomes)
            return;

        this.biomes.data.forEach(id => {
            const count = this._biomeCounts.get(id) || 0;
            this._biomeCounts.set(id, count + 1);
        });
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
                if (++nextX > this.width - 1) {
                    nextX = 0;
                    if (++nextZ > this.length - 1) {
                        nextZ = 0;
                        if (++nextY > this.height - 1) {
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
