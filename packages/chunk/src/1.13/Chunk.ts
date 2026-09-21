import type { Block, BlockEntity, Entity, PosVector3 } from "@cubedcommunity/types";
import { CHUNK_HEIGHT, DEFAULT_BIOME, EMPTY_BLOCK_TYPE, SECTION_WIDTH } from "../constants";
import type { BiomeData, ChunkInterface, ChunkOptions, ChunkSectionInterface, ChunkSectionOptions } from "../types";
import { isEqual, toSectionPos } from "../utils";
import { ChunkSection } from "./ChunkSection";
import type { NBT } from "prismarine-nbt";

export class Chunk implements ChunkInterface {
    static readonly section = ChunkSection;

    nbtData?: NBT;
    dataVersion?: number;
    xPos: number;
    zPos: number;
    minY: number = 0;
    worldHeight: number = CHUNK_HEIGHT;

    sections: ChunkSectionInterface[];
    biomes: BiomeData;
    blockEntities: BlockEntity[];
    entities: Entity[] = [];

    constructor(options: ChunkOptions) {
        this.sections = [];

        this.xPos = options.xPos;
        this.zPos = options.zPos;

        this.biomes = options.biomes || {
            data: Array(SECTION_WIDTH * SECTION_WIDTH).fill(0),
            palette: [DEFAULT_BIOME]
        };

        this.blockEntities = options.blockEntities || [];
        this.entities = options.entities || [];

        this._setSections(options.sections || []);
    }

    getBlock(pos: PosVector3): Block {
        this._checkPosition(pos);

        const section = this.getSection(pos);

        return section
            ? section.getBlock(toSectionPos(pos))
            : { type: EMPTY_BLOCK_TYPE, properties: {} };
    }

    setBlock(pos: PosVector3, block?: Block | string): void {
        this._checkPosition(pos);

        let section = this.getSection(pos);

        if (!block) {
            block = EMPTY_BLOCK_TYPE;
        }
        if (typeof block === 'string') {
            block = {
                type: block,
                properties: {}
            };
        }

        if (!section) {
            if (block.type === EMPTY_BLOCK_TYPE) {
                return;
            }

            this._setSections([{y: pos.y >> 4}]);
            section = this.getSection(pos)!;
        }

        section.setBlock(toSectionPos(pos), block);

        // Remove block entity at same position
        const blockEntity = this.getBlockEntity(pos);
        if (blockEntity) {
            this.blockEntities.splice(this.blockEntities.indexOf(blockEntity), 1);
        }
    }

    getBiome(pos: PosVector3): string {
        this._checkPosition(pos);

        const id = this.biomes.data[this._getBiomeIndex(pos)]!;
        return this.biomes.palette[id]!;
    }

    setBiome(pos: PosVector3, biome: string): void {
        this._checkPosition(pos);

        const index = this._getBiomeIndex(pos)
        const oldId = this.biomes.data[index]!;

        // if id >= 0, new biome exists in palette at id
        let id = this.biomes.palette.findIndex(item => item === biome);

        // check if all instances of current biome would be removed once new biome is set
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
        this._checkPosition(pos);

        const section = this.getSection(pos);
        return section ? section.getBlockLight(toSectionPos(pos)) : 15;
    }

    setBlockLight(pos: PosVector3, light: number): void {
        this._checkPosition(pos);

        const section = this.getSection(pos);
        section && section.setBlockLight(toSectionPos(pos), light);
    }

    getSkyLight(pos: PosVector3): number {
        this._checkPosition(pos);

        const section = this.getSection(pos);
        return section ? section.getSkyLight(toSectionPos(pos)) : 15;
    }

    setSkyLight(pos: PosVector3, light: number): void {
        this._checkPosition(pos);

        const section = this.getSection(pos);
        section && section.setSkyLight(toSectionPos(pos), light);
    }

    getBlockEntity(pos: PosVector3): BlockEntity | undefined {
        this._checkPosition(pos);

        if (!this.blockEntities.length) {
            return undefined;
        }

        pos = this.chunkToWorldCoords(pos);

        return this.blockEntities.find(entity => isEqual(entity.pos, pos));
    }

    getEntity(pos: PosVector3): Entity | undefined {
        this._checkPosition(pos);

        if (!this.entities.length) {
            return undefined;
        }

        pos = this.chunkToWorldCoords(pos);

        return this.entities.find(entity => isEqual(entity.pos, pos));
    }

    getSection(pos: PosVector3): ChunkSectionInterface | undefined {
        return this.sections[(pos.y - this.minY) >> 4];
    }

    chunkToWorldCoords(pos: PosVector3): PosVector3 {
        return {
            x: (this.xPos * 16) + pos.x,
            y: pos.y,
            z: (this.zPos * 16) + pos.z
        };
    }

    protected _setSections(sections: ChunkSectionOptions[]): void {
        const minY = Math.abs(this.minY >> 4);

        for (const section of sections) {
            this.sections[section.y + minY] = new ChunkSection(section);
        }
    }

    protected _checkPosition(pos: PosVector3): void {
        if (pos.x < 0 || pos.x > 15
            || pos.z < 0 || pos.z > 15
            || pos.y < this.minY || pos.y > this.minY + this.worldHeight - 1
        ) {
            throw new Error('Position is out of bounds of chunk');
        }
    }

    protected _getBiomeIndex(pos: PosVector3): number {
        return (pos.z * 16) | pos.x;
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
        const maxY = this.minY + this.worldHeight - 1;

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
                        if (++nextY > maxY) {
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
