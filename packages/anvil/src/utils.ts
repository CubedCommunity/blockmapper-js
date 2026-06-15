/**
 * Gives number of bits needed to represent value
 */
export function neededBits(value: number): number {
    return 32 - Math.clz32(value);
}

/**
 * Check if light data is empty
 */
export function isLightDataEmpty(light: number[]): boolean {
    const unique = [...new Set(light)];

    return unique.length === 1 && unique[0] === 0;
}

/**
 * Sort blockstates object
 */
export function sortBlockStates(states: Record<string, string>): Record<string, string> {
    const result: Record<string, string> = {};

    Object.keys(states).sort().forEach(key => {
        result[key] = states[key]!;
    });

    return result;
}
