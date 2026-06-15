/**
 * Height in blocks of a chunk column, before 1.18
 */
export const CHUNK_HEIGHT = 256;
/**
 * Height in blocks of a chunk section
 */
export const SECTION_HEIGHT = 16;
/**
 * Width in blocks of a chunk section
 */
export const SECTION_WIDTH = 16;
/**
 * Volume in blocks of a chunk section
 */
export const SECTION_VOLUME = SECTION_HEIGHT * SECTION_WIDTH * SECTION_WIDTH;

/**
 * Default / empty block. Chunk section is empty if it only contains this block.
 */
export const EMPTY_BLOCK_TYPE = 'minecraft:air';

export const DEFAULT_BIOME = 'minecraft:plains';

/**
 * Minimum y position, as of 1.18
 */
export const MINIMUM_Y_HEIGHT = -2032;
/**
 * Maximum y position, as of 1.18
 */
export const MAXIMUM_Y_HEIGHT = 2032;
/**
 * Minimum total world height, as of 1.18
 */
export const MINIMUM_WORLD_HEIGHT = 16;
/**
 * Maximum total world height, as of 1.18
 */
export const MAXIMUM_WORLD_HEIGHT = 4064;
/**
 * Volume of biome areas of a chunk section
 */
export const BIOME_SECTION_VOLUME = SECTION_VOLUME / (4 * 4 * 4) | 0;
