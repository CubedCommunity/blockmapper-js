import { InvalidArgumentError } from "@commander-js/extra-typings";
import { readFile } from "node:fs/promises";
import path from "node:path";

export function resolvePath(_path: string): string {
    if (path.isAbsolute(_path)) {
        return path.normalize(_path);
    }
    return path.normalize(path.resolve(process.cwd(), _path));
}

export function parseIntValue(value: string): number {
    const result = parseInt(value, 10);
    if (isNaN(result)) {
        throw new InvalidArgumentError('value must be a number');
    }
    return result;
}

export async function readMappings(mappingsFile: string) {
    return JSON.parse(
        (await readFile( resolvePath(mappingsFile) )).toString()
    );
}
