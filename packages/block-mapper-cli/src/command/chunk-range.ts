import { Command } from "@commander-js/extra-typings";
import { Anvil } from "@cubedcommunity/anvil";
import type { ChunkInterface } from "@cubedcommunity/chunk";
import { mapChunk, parseMapping, type ParsedMapping } from "@cubedcommunity/mapper";
import { MultiBar, Presets, SingleBar } from "cli-progress";
import { copyFile } from "node:fs/promises";
import { parseIntValue, readMappings, resolvePath } from "../utils";

export const chunkRangeCommand = new Command('chunk-range');

chunkRangeCommand
    .summary('Map a range of chunks')
    .description('Map blocks within range of chunks using provided mappings file')
    .usage('[options] -- <version> <regionPath> <mappingsFile> <x1> <z1> <x2> <z2>')
    .argument('<version>', 'minecraft version world was saved in')
    .argument('<regionPath>', 'path to the world\'s region directory (ex: ./world/region/)')
    .argument('<mappingsFile>', 'mappings file')
    .argument('<x1>', 'first chunk x coordinate', parseIntValue)
    .argument('<z1>', 'first chunk z coordinate', parseIntValue)
    .argument('<x2>', 'last chunk x coordinate', parseIntValue)
    .argument('<z2>', 'last chunk z coordinate', parseIntValue)
    .option('-b, --backup', 'create backups of region files before saving')
    .action(async (version, regionPath, mappingsFile, x1, z1, x2, z2, options) => {
        chunkRangeCommand.showHelpAfterError(false);

        const anvil = new Anvil({
            version: version,
            path: resolvePath(regionPath)
        });

        try {
            console.log('Loading mappings');
            const mapping = parseMapping(await readMappings(mappingsFile));

            console.log('Mapping blocks');
            const range = createPosRange(x1, z1, x2, z2);
            const chunksByRegion = groupChunksByRegion(range);

            const container = new MultiBar({}, Presets.legacy);

            const totalProgress = container.create(Object.keys(chunksByRegion).length, 0, null, {
                format: '[{bar}] {percentage}% | {value}/{total} Regions processed in {duration_formatted}'
            });

            const regionProgress = container.create(0, 0, { filename: ''}, {
                format: '[{bar}] {filename} | {value}/{total} Chunks processed'
            });

            let modified: number = 0;
            for (const key in chunksByRegion) {
                const [regionX, regionZ] = key.split(',').map(value => parseInt(value, 10)) as [number, number];

                regionProgress.update(0, { filename: `Region ${key}` });
                regionProgress.setTotal(chunksByRegion[key]!.length);

                const chunks = await loadChunks(anvil, regionX, regionZ, chunksByRegion[key]!);

                if (await processChunks(chunks, anvil, mapping, regionProgress, options.backup)) {
                    modified++;
                }

                totalProgress.increment();
            }

            container.stop();

            if (modified) {
                console.log(`${modified} regions modified.`);
            }

            await anvil.close();
            console.log('Done');
        }
        catch (error) {
            await anvil.close();
            chunkRangeCommand.error((error as Error).message);
        }
    });

type PosRange = {
    minX: number,
    minZ: number,
    maxX: number,
    maxZ: number
};

type ChunkCoords = {
    x: number,
    z: number
};

type RegionMap = Record<string, ChunkCoords[]>;

function createPosRange(x1: number, z1: number, x2: number, z2: number): PosRange {
    return {
        minX: Math.min(x1, x2),
        minZ: Math.min(z1, z2),
        maxX: Math.max(x1, x2),
        maxZ: Math.max(z1, z2)
    };
}

function groupChunksByRegion(range: PosRange): RegionMap {
    const result: RegionMap = {};

    for (let x = range.minX; x <= range.maxX; x++) {
        for (let z = range.minZ; z <= range.maxZ; z++) {
            const region = `${x >> 5},${z >>5}`;

            result[region] = result[region] || [];
            result[region].push({x, z});
        }
    }

    return result;
}

async function loadChunks(anvil: Anvil, x: number, z: number, chunks: ChunkCoords[])
{
    if (chunks.length === 1024) {
        return await anvil.getAllChunksInRegion(x, z);
    }

    const result: (ChunkInterface | null)[] = [];

    for (const coords of chunks) {
        result.push(await anvil.load(coords.x, coords.z));
    }

    await anvil.close();
    return result;
}

async function processChunks(
    chunks: (ChunkInterface|null)[],
    anvil: Anvil,
    mapping: ParsedMapping,
    progressBar: SingleBar,
    backup: boolean = false
): Promise<boolean>
{
    const modified: ChunkInterface[] = [];
    for (const chunk of chunks) {
        if (chunk && chunk.sections.length && mapChunk(chunk, mapping)) {
            modified.push(chunk);
        }

        progressBar.increment();
    }

    if (!modified.length) {
        return false;
    }

    if (backup) {
        const filename = anvil.getRegionFileName(modified[0]!.xPos, modified[0]!.zPos);
        await copyFile(filename, filename + '.bak');
    }

    for (const chunk of modified) {
        await anvil.save(chunk.xPos, chunk.zPos, chunk);
    }
    await anvil.close();

    return true;
}
