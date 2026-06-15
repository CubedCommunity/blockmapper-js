#!/usr/bin/env node

import { Command } from "@commander-js/extra-typings";
import {
    red as errorColor,
    cyan,
    yellow,
    stderr,
    supportsColor
} from "chalk";
import { writeFile } from "node:fs/promises";
import stripAnsi from "strip-ansi";
import { chunkCommand } from "./command/chunk";
import { chunkRangeCommand } from "./command/chunk-range";
import { regionCommand } from "./command/region";
import { schematicCommand } from "./command/schematic";
import mappingsExample from "./mappings-example.json";
import mappingsFormat from "./mappings-format.json";
import { resolvePath } from "./utils";

const program = new Command();

program.name('block-mapper')
    .description(cyan("Cubed Block Mapper CLI"))
    .version("0.0.1")
    .showHelpAfterError()
    .configureOutput({
        getOutHasColors: () => !!supportsColor,
        getErrHasColors: () => !!stderr.supportsColor,
        outputError: (str, write) => write(errorColor(str)),
        stripColor: (str) => stripAnsi(str)
    })
    .addHelpText('after', `
${yellow('To use a negative coordinate value (-1) as an argument, add -- after the command name or options.')}
Example:
  $ block-mapper chunk [options] -- <version> <regionPath> <mappingsFile> <x> <z>
  $ block-mapper chunk [options] -- 1.21 ./world/region/ ./mappings.json -1 0
`);

program.command('example')
    .summary('Show example mappings file')
    .option('-o, --output <filename>', 'Output example mappings to specified file')
    .action(async (options) => {
        const result = JSON.stringify(mappingsExample, null, 4);

        if (!options.output) {
            return console.log(result);
        }

        await writeFile(
            resolvePath(options.output),
            result
        );
    });

program.command('mappings-format')
    .summary('Shows format of mappings file')
    .option('-o, --output <filename>', 'Output mappings format to specified file')
    .action(async (options) => {
        const result = JSON.stringify(mappingsFormat, null, 4);

        if (!options.output) {
            return console.log(result);
        }

        await writeFile(
            resolvePath(options.output),
            result
        );
    });

program.addCommand(schematicCommand);
schematicCommand.copyInheritedSettings(program);

program.addCommand(chunkCommand);
chunkCommand.copyInheritedSettings(program);

program.addCommand(chunkRangeCommand);
chunkRangeCommand.copyInheritedSettings(program);

program.addCommand(regionCommand);
regionCommand.copyInheritedSettings(program);

program.parseAsync();
