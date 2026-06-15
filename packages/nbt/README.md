# Cubed NBT
A wrapper around `prismarine-nbt` to allow simplified objects while retaining type information.

## Usage
```ts
import * as fs from "fs/promises";
import { parseNbt, convertFromNbt, convertToNbt } from "@cubedcommunity/nbt";

/**
 * Parse and convert nbt data from file.
 */
async function parse(file: string) {
    return parseNbt(await fs.readFile(file));
}

// convert from prismarine-nbt data (not simplified)
tag = convertFromNbt(nbt);

// convert to prismarine-nbt data
nbt = convertToNbt(tag);
```

## API
### parseNbt(buffer: Buffer): Promise\<Tag\>
Parse and convert nbt data from buffer.

### convertFromNbt(nbt: Tags\[TagType\]): Tag
Convert nbt data parsed with prismarine-nbt (but not simplified).

### convertToNbt(tag: Tag): NBT
Convert nbt to prismarine-nbt format.
Result can be passed to prismarine-nbt's `writeUncompressed()`.
