import { loader as chunkLoader, ChunkOptions } from "@cubedcommunity/chunk";
import { getVersionInfo, Version } from "@cubedcommunity/mc-data-anvil";
import implementations from "./implementations.json";
import { ConverterInterface, ConverterLoader } from "./types";

export async function loader(mcVersion: string | Version, chunkOptions: Partial<ChunkOptions>): Promise<ConverterInterface> {
    const version = typeof mcVersion === 'string' ? getVersionInfo(mcVersion) : mcVersion;

    if (!version) {
        throw new Error(`Unknown version ${mcVersion}`);
    }

    const loaderPath = (implementations.loader as Record<string, string>)[version.majorVersion!];

    if (!loaderPath) {
        throw new Error(`Unsupported version: ${version}`);
    }

    const _loader = require(loaderPath).loader as ConverterLoader;

    return await _loader(version, chunkOptions, await chunkLoader(version));
}
