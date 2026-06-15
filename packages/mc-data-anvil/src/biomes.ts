import dataPaths from "../minecraft-data/common/biomes.json";
import { keyBy, type Dictionary } from "./utils";
import type { Biome, Version } from "./types";
import { resolveVersion } from "./version";

type VersionKey = keyof typeof dataPaths;

async function getData<T>(version: string) {
    const path: string | undefined = dataPaths[version as VersionKey];
    if (!path) {
        return null;
    }

    const filePath = `../minecraft-data/${path}.json`;

    return await require(filePath) as T;
}

export interface BiomeData {
    data: Biome[];
    index: {
        id: Dictionary<Biome>;
        name: Dictionary<Biome>;
    }
}

const _cache: Record<string, BiomeData> = {};

export async function biomes(mcVersion: string | Version) {
    const version = resolveVersion(mcVersion);
    if (!version) {
        return null;
    }

    if (!_cache[version.majorVersion]) {
        const data = await getData<Biome[]>(version.majorVersion);
        if (!data) {
            return null;
        }

        _cache[version.majorVersion] = {
            data,
            index: {
                id: keyBy(data, 'id'),
                name: keyBy(data, 'name')
            }
        };
    }

    return _cache[version.majorVersion]!;
}
