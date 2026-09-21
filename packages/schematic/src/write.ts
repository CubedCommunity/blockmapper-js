import { writeUncompressed, type NBT } from "prismarine-nbt";
import { promisify } from "util";
import { gzip } from "zlib";
import { Schematic } from "./schematic";
import { write as writeSpongeV2 } from "./sponge/version2";
import { write as writeSpongeV3 } from "./sponge/version3";
import { write as writeNbtStructure } from "./structure";
import type { SchematicType } from "./types";

const gzipPromise = promisify(gzip);

/**
 * Write a schematic to buffer.
 */
export async function writeSchematic(
    schematic: Schematic,
    format?: SchematicType,
    version?: number
): Promise<Buffer> {
    const data = _write(schematic, format, version);

    return gzipPromise(writeUncompressed(data));
}

function _write(schematic: Schematic, format?: SchematicType, version?: number): NBT {
    format = format || schematic.format.type;
    version = version || schematic.format.version;

    switch (format) {
        case "sponge":
            switch (version) {
                case 1:
                    const result = writeSpongeV2(schematic);

                    result.value.Version!.value = 1;
                    delete result.value.DataVersion;
                    delete result.value.BiomeData;
                    delete result.value.BiomePalette;
                    if ('Entities' in result.value) {
                        result.value.TileEntities = result.value.Entities;
                        delete result.value.Entities;
                    }
                    return result;
                case 2:
                    return writeSpongeV2(schematic);
                case 3:
                case undefined:
                    return writeSpongeV3(schematic);
                default:
                    throw new Error('Unsupported Sponge schematic version.');
            }
        case 'nbt':
            return writeNbtStructure(schematic);
        case 'mcedit':
            throw new Error('MCEdit schematic format is not supported for writing.');
        default:
            throw new Error('Unsupported schematic format.');
    }
}
