import { Command } from "@commander-js/extra-typings";
import { Anvil } from "@cubedcommunity/anvil";
import type { ChunkInterface } from "@cubedcommunity/chunk";
import { mapChunk, parseMapping } from "@cubedcommunity/mapper";
import { Presets, SingleBar } from "cli-progress";
import { copyFile } from "node:fs/promises";
import path from "node:path";
import { readMappings, resolvePath } from "../utils";

export const regionCommand = new Command('region');

regionCommand
    .summary('Map all chunks in a region (may take a while)')
    .description('Map blocks within all chunks in a region using provided mappings file')
    .usage('[options] -- <version> <regionFile> <mappingsFile>')
    .argument('<version>', 'minecraft version world was saved in')
    .argument('<regionFile>', 'region file (ex: ./world/region/r.0.0.mca)')
    .argument('<mappingsFile>', 'mappings file')
    .option('-f, --force', 'save region file without creating backup')
    .action(async (version, regionFile, mappingsFile, options) => {
        regionCommand.showHelpAfterError(false);

        const _regionFile = resolvePath(regionFile);

        const regionPath = path.dirname(_regionFile);
        const [x, z] = path.basename(_regionFile)
            .split('.')
            .slice(1, 3)
            .map(value => parseInt(value, 10)) as [number, number];

        const anvil = new Anvil({
            version: version,
            path: regionPath
        });

        try {
            console.log('Loading mappings');
            const mapping = parseMapping(await readMappings(mappingsFile));

            console.log('Reading chunks from region file');
            const chunks = await anvil.getAllChunksInRegion(x, z);

            const progressBar = new SingleBar({
                format: 'Mapping blocks [{bar}] {percentage}% | {value}/{total} Chunks processed in {duration_formatted}',
            }, Presets.legacy);

            progressBar.start(chunks.length, 0);

            const modified: ChunkInterface[] = [];
            for (const chunk of chunks) {
                if (chunk && chunk.sections.length && mapChunk(chunk, mapping)) {
                    modified.push(chunk);
                }
                progressBar.increment();
            }

            progressBar.stop();

            if (!modified.length) {
                console.log('No chunks modified, exiting');
                return;
            }

            if (!options.force) {
                console.log('Creating backup of region file');
                const filename = anvil.getRegionFileName(x * 32, z * 32);
                await copyFile(filename, filename + '.bak');
            }

            console.log('Saving chunks to region file');
            for (const chunk of modified) {
                await anvil.save(chunk.xPos, chunk.zPos, chunk);
            }

            await anvil.close();
            console.log('Done');
        }
        catch (error) {
            await anvil.close();
            regionCommand.error((error as Error).message);
        }
    });
