import { Command, Option } from "@commander-js/extra-typings";
import { mapSchematic } from "@cubedcommunity/mapper";
import { readSchematic, writeSchematic, type SchematicType } from "@cubedcommunity/schematic";
import { readFile, writeFile } from "node:fs/promises";
import { readMappings, resolvePath } from "../utils";

export const schematicCommand = new Command('schematic');

schematicCommand
    .summary('Map a schematic')
    .description(`Map blocks within a schematic using provided mappings file.

Supports Sponge/WorldEdit schematics (.schem) and minecraft structure files (.nbt)`)
    .usage('[options] -- <schematicFile> <mappingsFile>')
    .argument('<schematicFile>', 'input schematic file')
    .argument('<mappingsFile>', 'mappings file')
    .option('-o, --output <file>', 'output schematic file (defaults to input file)')
    .addOption(
        new Option('-f, --format <format>', 'output schematic format (defaults to format of input)')
            .choices(['spongeV2', 'spongeV3', 'structure'])
    )
    .action(async (inputFile, mappingsFile, options) => {
        schematicCommand.showHelpAfterError(false);

        const inputPath = resolvePath(inputFile);

        try {
            console.log('Loading mappings');
            const mapping = await readMappings(mappingsFile);

            console.log('Reading schematic file');
            const schematic = await readSchematic(await readFile(inputPath));

            if (schematic.format.type === 'mcedit' && !options.format) {
                throw new Error('Saving schematics in mcedit format is not supported. Please specify a format to save as.');
            }

            console.log('Mapping blocks...');
            if (!mapSchematic(schematic, mapping)) {
                console.log('No blocks modified, exiting');
                return;
            }

            const outputPath = options.output
                ? resolvePath(options.output)
                : inputPath;

            let [format, version] = resolveFormat(options.format);

            console.log(`Saving schematic file`);
            await writeFile(
                outputPath,
                await writeSchematic(schematic, format, version)
            );

            console.log('Done');
        }
        catch (error) {
            schematicCommand.error((error as Error).message);
        }
    });

function resolveFormat(format: FormatType): [SchematicType | undefined, number | undefined] {
    switch (format) {
        case "spongeV2":
            return ['sponge', 2];
        case "spongeV3":
            return ['sponge', 3];
        case 'structure':
            return ['structure', undefined];
    }

    return [undefined, undefined];
}

type FormatType = "spongeV2" | "spongeV3" | "structure" | undefined;
