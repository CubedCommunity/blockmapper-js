import type { Block, BlockEntity, Entity, PosVector3 } from "@cubedcommunity/types";
import { EMPTY_BLOCK_TYPE, MAXIMUM_WORLD_HEIGHT, MAXIMUM_Y_HEIGHT, MINIMUM_WORLD_HEIGHT, MINIMUM_Y_HEIGHT } from "../constants";
import type { ChunkInterface, ChunkOptions, ChunkSectionInterface, ChunkSectionOptions } from "../types";
import { isEqual, toSectionPos } from "../utils";
import { ChunkSection } from "./ChunkSection";
import { NBT } from "prismarine-nbt";

export class Chunk implements ChunkInterface {
    static readonly section = ChunkSection;

    nbtData?: NBT;
    dataVersion?: number;
    xPos: number;
    zPos: number;
    minY: number;
    worldHeight: number;

    sections: ChunkSectionInterface[];
    blockEntities: BlockEntity[];

    constructor(options: ChunkOptions) {
        this.sections = [];

        this.xPos = options.xPos;
        this.zPos = options.zPos;

        if (options.minY && options.minY < MINIMUM_Y_HEIGHT) {
            throw new Error(`Chunk minimum Y height cannot be lower then ${MINIMUM_Y_HEIGHT}`);
        }
        if (options.minY && options.minY > MAXIMUM_Y_HEIGHT - MINIMUM_WORLD_HEIGHT) {
            throw new Error(
                `Chunk minimum Y height cannot be higher then ${MAXIMUM_Y_HEIGHT - MINIMUM_WORLD_HEIGHT}`
            );
        }

        if (options.worldHeight && options.worldHeight < MINIMUM_WORLD_HEIGHT) {
            throw new Error(`Total chunk height cannot be lower then ${MINIMUM_WORLD_HEIGHT}`);
        }
        if (options.worldHeight && options.worldHeight > MAXIMUM_WORLD_HEIGHT) {
            throw new Error(`Total chunk height cannot be higher then ${MAXIMUM_WORLD_HEIGHT}`);
        }

        this.minY = options.minY ?? -64;
        this.worldHeight = options.worldHeight ?? 384;

        if ((this.minY + this.worldHeight) > MAXIMUM_Y_HEIGHT) {
            throw new Error(
                `Maximum build height cannot be higher then ${MAXIMUM_Y_HEIGHT - 1} (minY + worldHeight - 1)`
            );
        }

        this.blockEntities = options.blockEntities || [];

        this._setSections(options.sections || []);
    }

    getBlock(pos: PosVector3): Block {
        this._checkPosition(pos);

        return this.getSection(pos).getBlock(toSectionPos(pos));
    }

    setBlock(pos: PosVector3, block?: string | Block | undefined): void {
        this._checkPosition(pos);

        if (!block) {
            block = EMPTY_BLOCK_TYPE;
        }
        if (typeof block === 'string') {
            block = {
                type: block,
                properties: {}
            };
        }

        this.getSection(pos).setBlock(toSectionPos(pos), block);

        // Remove block entity at same position
        const blockEntity = this.getBlockEntity(pos);
        if (blockEntity) {
            this.blockEntities.splice(this.blockEntities.indexOf(blockEntity), 1);
        }
    }

    getBiome(pos: PosVector3): string {
        this._checkPosition(pos);

        return this.getSection(pos).getBiome(toSectionPos(pos));
    }

    setBiome(pos: PosVector3, biome: string): void {
        this._checkPosition(pos);

        this.getSection(pos).setBiome(toSectionPos(pos), biome);
    }

    getBlockLight(pos: PosVector3): number {
        this._checkPosition(pos);

        return this.getSection(pos).getBlockLight(toSectionPos(pos));
    }

    setBlockLight(pos: PosVector3, light: number): void {
        this._checkPosition(pos);

        this.getSection(pos).setBlockLight(toSectionPos(pos), light);
    }

    getSkyLight(pos: PosVector3): number {
        this._checkPosition(pos);

        return this.getSection(pos).getSkyLight(toSectionPos(pos));
    }

    setSkyLight(pos: PosVector3, light: number): void {
        this._checkPosition(pos);

        this.getSection(pos).setSkyLight(toSectionPos(pos), light);
    }

    getBlockEntity(pos: PosVector3): BlockEntity | undefined {
        this._checkPosition(pos);

        if (!this.blockEntities.length) {
            return undefined;
        }

        pos = this.chunkToWorldCoords(pos);

        return this.blockEntities.find(entity => isEqual(entity.pos, pos));
    }

    getEntity(_pos: PosVector3): Entity | undefined {
        return undefined;
    }

    getSection(pos: PosVector3): ChunkSectionInterface {
        return this.sections[(pos.y - this.minY) >> 4]!;
    }

    chunkToWorldCoords(pos: PosVector3): PosVector3 {
        return {
            x: (this.xPos * 16) + pos.x,
            y: pos.y,
            z: (this.zPos * 16) + pos.z
        };
    }

    protected _setSections(sections: ChunkSectionOptions[]) {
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
            throw new Error('Position is out of bounds.');
        }
    }

    [Symbol.iterator](): Iterator<PosVector3> {
        let nextX = 0;
        let nextY = this.minY;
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
