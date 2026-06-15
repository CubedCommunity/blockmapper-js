import { getVersionInfo, type Version } from "@cubedcommunity/mc-data-anvil";
import implementations from "./implementations.json";
import type { ChunkConstructor } from "./types";

export async function loader(mcVersion: string | Version): Promise<ChunkConstructor> {
    const version = typeof mcVersion === 'string' ? getVersionInfo(mcVersion) : mcVersion;

    if (!version) {
        throw new Error(`Unknown version ${mcVersion}`);
    }

    const chunkPath = (implementations.chunk as Record<string, string>)[version.majorVersion!];

    if (!chunkPath) {
        throw new Error(`Unsupported version: ${version}`);
    }

    try {
        return require(chunkPath).Chunk as ChunkConstructor;
    } catch (e) {
        if (e instanceof TypeError) {
            console.error(e);

            throw new Error(`No chunk implementation for ${version} found.`);
        } else {
            console.log(`Error while loading ${version}`);
            throw e;
        }
    }
}
