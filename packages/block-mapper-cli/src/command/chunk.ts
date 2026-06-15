import { Command } from "@commander-js/extra-typings";
import { Anvil } from "@cubedcommunity/anvil";
import { mapChunk } from "@cubedcommunity/mapper";
import { copyFile } from "node:fs/promises";
import { parseIntValue, readMappings, resolvePath } from "../utils";

export const chunkCommand = (new Command('chunk'));

chunkCommand
    .summary('Map a chunk')
    .description('Map blocks within a chunk using provided mappings file')
    .usage('[options] -- <version> <regionPath> <mappingsFile> <x> <z>')
    .argument('<version>', 'minecraft version world was saved in')
    .argument('<regionPath>', 'path to the world\'s region directory (ex: ./world/region/)')
    .argument('<mappingsFile>', 'mappings file')
    .argument('<x>', 'chunk x coordinate', parseIntValue)
    .argument('<z>', 'chunk z coordinate', parseIntValue)
    .option('-b, --backup', 'create backup of region file before saving')
    .action(async (version, regionPath, mappingsFile, x, z, options) => {
        chunkCommand.showHelpAfterError(false);

        const anvil = new Anvil({
            version: version,
            path: resolvePath(regionPath)
        });

        try {
            console.log('Loading mappings');
            const mapping = await readMappings(mappingsFile);

            console.log('Reading chunk data');
            const chunk = await anvil.load(x, z);
            if (chunk === null) {
                throw new Error(`Error reading data for chunk ${x}, ${z}.`);
            }

            if (!chunk.sections.length) {
                console.log('Chunk is empty, exiting');
                return;
            }

            console.log('Mapping blocks...');
            if (!mapChunk(chunk, mapping)) {
                console.log('No blocks modified in chunk, exiting');
                return;
            }

            if (options.backup) {
                console.log('Creating backup of region file');
                const filename = anvil.getRegionFileName(x, z);
                await copyFile(filename, filename + '.bak');
            }

            console.log('Saving chunk to region file');
            await anvil.save(chunk.xPos, chunk.zPos, chunk);
            console.log('Done');
        }
        catch (error) {
            chunkCommand.error((error as Error).message);
        }
        finally {
            await anvil.close();
        }
    });
