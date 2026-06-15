import versions from "../minecraft-data/common/versions.json";
import type { Version } from "./types";
import { keyBy } from "./utils";

export const versionsByMinecraftVersion = keyBy(versions, "minecraftVersion");

export function getVersionInfo(mcVersion: string): Version | null {
    const version = versionsByMinecraftVersion[mcVersion];

    return version as Version || null;
}

export function resolveVersion(mcVersion: string | Version): Version | null {
    return typeof mcVersion === 'string' ? getVersionInfo(mcVersion) : mcVersion;
}
