import { Schematic } from "@cubedcommunity/schematic";
import type { Mapping, ParsedMapping } from "./types";
import { getBlockMapping, parseMapping } from "./utils";

/**
 * Map blocks and biomes in schematic
 */
export function mapSchematic(schematic: Schematic, mapping: Mapping | ParsedMapping): boolean
{
    const map = parseMapping(mapping);
    const anyBiomeMap = map.blocks["*"] || {};
    let modified = false;

    if (!schematic.blocks) {
        return false;
    }

    for (const pos of schematic) {
        const biome = schematic.getBiome(pos);
        const block = schematic.getBlock(pos)!;

        let blockMapping = biome && biome in map.blocks
            ? getBlockMapping(block, map.blocks[biome]!) || getBlockMapping(block, anyBiomeMap)
            : getBlockMapping(block, anyBiomeMap);

        if (blockMapping) {
            if (blockMapping.keepStates) {
                blockMapping = {
                    block: {
                        type: blockMapping.block.type,
                        properties: { ...block.properties }
                    },
                    biome: blockMapping.biome
                };
            }

            schematic.setBlock(pos, blockMapping.block);
            if (blockMapping.biome) {
                schematic.setBiome(pos, blockMapping.biome);
            }
            modified = true;
        }
    }

    return modified;
}
