import { Int, convertFromNbt, parseNbt, type TagObject } from "@cubedcommunity/nbt";
import type { NBT } from "prismarine-nbt";
import { read as readMCEdit } from "./mcedit";
import { Schematic } from "./schematic";
import { read as readSpongeV2 } from "./sponge/version2";
import { read as readSpongeV3 } from "./sponge/version3";
import { read as readStructure } from "./structure";
import type { SchematicType } from "./types";

/**
 * Read schematic from buffer / nbt data
 */
export async function readSchematic(data: Buffer | NBT): Promise<Schematic> {
    let tag = (data instanceof Buffer
        ? await parseNbt(data)
        : convertFromNbt(data as NBT)
    ) as TagObject;

    let type: SchematicType | undefined;
    if ("Schematic" in tag) {
        // unwrap sponge v3 schematic
        tag = tag["Schematic"] as TagObject;
    }

    if ('Materials' in tag) {
        type = 'mcedit';
    }
    else if ("Blocks" in tag || "BlockData" in tag || "Biomes" in tag || "BiomeData" in tag) {
        type = "sponge";
    }
    else if ("blocks" in tag) {
        type = "structure";
    }

    switch (type) {
        case 'sponge':
            switch ((tag["Version"] as Int).value) {
                case 1:
                case 2:
                    return readSpongeV2(tag);
                case 3:
                    return readSpongeV3(tag);
                default:
                    throw new Error('Unsupported Sponge schematic version.');
            }
        case 'structure':
            return readStructure(tag);
        case 'mcedit':
            return readMCEdit(tag);
        default:
            throw new Error('Unsupported schematic format.');
    }
}
