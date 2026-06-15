export interface Biome {
    /**
    * The unique identifier for a biome
    */
    id: number;
    /**
    * The name of a biome
    */
    name: string;
    /**
    * The category of a biome
    */
    category: string;
    /**
    * An indicator for the temperature in a biome
    */
    temperature: number;
    /**
    * The type of precipitation: none, rain or snow [before 1.19.4]
    */
    precipitation?: string;
    /**
    * True if a biome has any precipitation (rain or snow) [1.19.4+]
    */
    has_precipitation?: boolean;
    /**
    * The dimension of a biome: overworld, nether or end
    */
    dimension: string;
    /**
    * The display name of a biome
    */
    displayName: string;
    /**
    * The color in a biome
    */
    color: number;
    /**
    * How much rain there is in a biome [before 1.19.4]
    */
    rainfall?: number;
    [k: string]: unknown;
}

export interface Version {
    minecraftVersion: string;
    version: number;
    dataVersion: number;
    majorVersion: string;
}
