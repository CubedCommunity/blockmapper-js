import type { ChunkInterface } from "@cubedcommunity/chunk";
import type { Mapping, ParsedMapping } from "./types";
import { getBlockMapping, getItemMapping, ITEM_FRAME_ID, parseMapping } from "./utils";

export function mapChunk(chunk: ChunkInterface, mapping: Mapping | ParsedMapping): boolean
{
    const map = parseMapping(mapping);
    const anyBiomeMap = map.blocks['*'] || {};
    let modified = false;

    for (const pos of chunk) {
        const block = chunk.getBlock(pos);
        const biome = chunk.getBiome(pos);

        let blockMapping = biome && biome in map
            ? getBlockMapping(block, map.blocks[biome]!) || getBlockMapping(block, anyBiomeMap)
            : getBlockMapping(block, anyBiomeMap);

        if (blockMapping) {
            if (blockMapping.keepStates) {
                blockMapping = {
                    block: {
                        type: blockMapping.block.type,
                        properties: block.properties
                    },
                    biome: blockMapping.biome
                };
            }

            chunk.setBlock(pos, blockMapping.block);
            if (blockMapping.biome) {
                chunk.setBiome(pos, blockMapping.biome);
            }
            modified = true;
        }
    }

    const entities = chunk.entities || [];
    for (const entity of entities) {
        if (entity.id === ITEM_FRAME_ID) {
            const itemMapping = getItemMapping(entity, map.itemFrames);

            if (itemMapping) {

            }
        }
    }

    return modified;
}
