# Cubed Schematic

Read, write and manipulate minecraft schematics.

Supported formats:
* [MCEdit](https://minecraft.gamepedia.com/Schematic_file_format) (.schematic) - Read only
* [Sponge](https://github.com/SpongePowered/Schematic-Specification) Version 1-3 (.schem) - Read / Write
* [Structure Block](https://minecraft.wiki/w/Structure_file) (.nbt) - Read / Write

WorldEdit versions and formats:
* 6.x.x (< mc 1.13) writes to MCEdit format
* 7.0.x - 7.2.x (mc 1.13 - 1.20.1) writes to Sponge version 2 format
* 7.3.x + (mc 1.20.2) writes to Sponge version 3 format

Supports reading the follow:
* Biomes (sponge v2-3)
* Block Entities (sponge, structure)
* Entities (sponge v2-3, structure)

When writing to the same format and version the schematic was read from, entities and block entities will be preserved.
Otherwise they will be removed from the output to prevent incompatibilities.

## Usage
```ts
import * as fs from "fs/promises";
import {
    Schematic,
    SchematicType,
    readSchematic,
    writeSchematic
} from "@cubedcommunity/schematic";

/**
 * Read a schematic from file.
 * Schematic format is auto-detected, and is one of 'mcedit', 'sponge' or 'structure'
 */
async function read(file: string): Schematic {
    return readSchematic(await fs.readFile(file));
}

/**
 * Write a schematic to a file.
 * Format can be either 'sponge' or 'structure', defaults to the one it was read from.
 * Version is for sponge schematic format, defaults to 3.
 */
async function write(
    file: string,
    schematic: Schematic,
    format?: SchematicType,
    version?: number
) {
    await fs.writefile(
        file,
        await writeSchematic(schematic, format, version)
    );
}

// Iterating over coordinates in schematic
for (const pos of schematic) {
    // pos is an object {x: number, y: number, z: number} for the current iteration

    block = schematic.getBlock(pos);
}
```

## API

### Schematic (class)
A schematic instance.
* format:
  - type: string - schematic type ('mcedit', 'sponge' or 'structure').
  - dataVersion?: number - mc data version read from file, if one was present.
  - version?: number - schematic format version (used by sponge format).
* width: number - the width (pos X) of the schematic in blocks.
* height: number - the height (pos Y) of the schematic in blocks.
* length: number - the length (pos Z) of the schematic in blocks.
* blocks:
  - palette: Block[] - an array of the different block states in the schematic.
    - type: string - the identifier of the block, such as `minecraft:air`.
    - properties: object - a map of properties for this block, where key is the property and value is the value.
  - data: number[] - indices in the palette for each blocks in y,z,x order.
  - blockEntities: BlockEntity[] - an array of block entities read from file.
    - id: string - the identifier of the (block) entity, such as `minecraft:sign`.
    - pos: object - the position of the (block) entity, relative to the lowest position (0, 0, 0) of the schematic.
    - data: object - the data for the (block) entity, contents vary depending on the type.
* biomes:
  - palette: string[] - an array of the different biomes in the schematic.
  - data: number[] - indices in the palette for each biome in y,z,x order.
* entities: Entity[] - an array of entities read from file.
    - id: string - the identifier of the entity, such as `minecraft:sign`.
    - pos: object - the position of the entity, relative to the lowest position (0, 0, 0) of the schematic.
    - data: object - the data for the entity, contents vary depending on the type.

NOTE: blocks, block entities, biomes and/or entities might be empty, based on what was present in the file.

#### Schematic.contains(pos): boolean
Returns if a given position is within the bounds of the schematic.

#### Schematic.getBlock(pos): Block | undefined
Retrieve the block at the given position, if the schematic has blocks.

#### Schematic.setBlock(pos, block)
Set block at the given position, or `minecraft:air` if block is omitted / nullish.
Any existing block entities at the given position will be removed.

#### Schematic.getBiome(pos): string | undefined
Retrieve the biome at the given position, if the schematic has biomes.

#### Schematic.setBiome(pos, biome)
Set biome at the given position.

#### Schematic.getBlockEntity(pos): BlockEntity | undefined
Retrieve the block entity at the given position, if one is present.

#### Schematic.getEntity(pos): Entity | undefined
Retrieve the first entity at the given block position, if one is present.

#### Schematic.getEntities(pos): Entity[]
Retrieve list of entities at the given block position.

### readSchematic(data: Buffer | NBT): Promise\<Schematic\>
Read a schematic from a buffer / nbt data (parsed using prismarine-nbt).
Gziped buffer is supported.

### writeSchematic(schematic, format, version): Promise\<Buffer\>
Write a schematic to a buffer. Result is gziped and ready to write to a file.
