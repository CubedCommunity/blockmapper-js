import type { Block, PosVector3 } from "@cubedcommunity/types";

/**
 * Returns pos vector as a string key
 */
export function posKey(pos: PosVector3): string {
    return `${pos.x},${pos.y},${pos.z}`;
}

/**
 * Convert chunk position to section position
 */
export function toSectionPos(pos: PosVector3): PosVector3 {
    return {x: pos.x, y: pos.y & 15, z: pos.z};
}

/**
 * Get index in block array for given position
 */
export function getBlockIndex(pos: PosVector3): number {
    return (pos.y << 8) | (pos.z << 4) | pos.x;
}

export function isEqual(obj: Record<string, any>, props: Record<string, any>): boolean {
    for (let key of Object.keys(props)) {
        if (!(key in obj) || props[key] !== obj[key]) {
            return false;
        }
    }
    return true;
}

export function isBlockEqual(block1: Block, block2: Block): boolean {
    return block2.type === block1.type
        && isEqual(block1.properties, block2.properties)
        && isEqual(block2.properties, block1.properties);
}
