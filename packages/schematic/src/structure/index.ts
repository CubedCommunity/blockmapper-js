import { Int, Tag, convertToNbt, type TagArray, type TagObject } from "@cubedcommunity/nbt";
import type { Block, BlockEntity, Entity, PosVector3 } from "@cubedcommunity/types";
import * as nbt from "prismarine-nbt";
import { TagType, type List, type NBT, type Tags } from "prismarine-nbt";
import { Schematic } from "../schematic";

const DEFAULT_DV = 1913;

function getIndex(pos: PosVector3, width: number, length: number): number {
    return (pos.y * length + pos.z) * width + pos.x;
}

export function read(tag: TagObject): Schematic {
    const palette: Block[] = [];
    const blocks: number[] = [];
    const blockEntities: BlockEntity[] = [];
    const entities: Entity[] = [];

    const size = tag['size'] as [Int, Int, Int];
    const width = size[0].value;
    const height = size[1].value;
    const length = size[2].value;

    // palettes may be configued as a list of different palettes, such as with shipwrecks
    const paletteList = 'palette' in tag
        ? tag['palette'] as TagArray
        : (tag['palettes'] as TagArray)[0] as TagArray;

    paletteList.forEach((entry, index) => {
        entry = paletteList[index] as TagObject;
        const block: Block = {
            type: entry['Name'] as string,
            properties: {}
        };

        const properties = entry['Properties'] as TagObject | undefined;
        if (properties) {
            for (const key in properties) {
                block.properties[key] = properties[key] as string;
            }
        }

        palette[index] = block;
    });

    const blocksList = tag['blocks'] as TagArray;
    blocksList.forEach((entry, index) => {
        entry = blocksList[index] as TagObject;
        const state = (entry['state'] as Int).value;
        const pos = entry['pos'] as [Int, Int, Int];
        const pos3 = {
            x: pos[0].value,
            y: pos[1].value,
            z: pos[2].value
        };

        const posIdx = getIndex(pos3, width, length);

        const nbtData = entry['nbt'] as TagObject | undefined;
        if (nbtData) {
            const blockEntity: BlockEntity = {
                id: nbtData['id'] as string,
                pos: pos3,
                data: nbtData
            };

            blockEntities.push(blockEntity);
        }

        blocks[posIdx] = state;
    });

    const entityList = tag['entities'] as TagArray || [];
    entityList.forEach((entry, index) => {
        entry = entityList[index] as TagObject;
        const pos = entry.pos as [number, number, number];
        entities.push({
            id: (entry.nbt as TagObject).id as string,
            pos: {
                x: pos[0],
                y: pos[1],
                z: pos[2]
            },
            data: entry.nbt as TagObject
        });
    });

    return new Schematic({
        format: {
            type: 'structure',
            dataVersion: 'DataVersion' in tag
                ? (tag['DataVersion'] as Int).value
                : DEFAULT_DV
        },
        width: width,
        height: height,
        length: length,
        blocks: {
            palette: palette,
            data: blocks,
            blockEntities: blockEntities
        },
        entities: entities
    });
}

export function write(schematic: Schematic): NBT {
    const palette: List<TagType.Compound>['value']['value'] = [];
    const blocks: List<TagType.Compound>['value']['value'] = [];
    const entities: List<TagType.Compound>['value']['value'] = [];

    const isFormatEqual = schematic.format.type === 'structure';

    if (schematic.blocks) {
        schematic.blocks.palette.forEach((block) => {
            const properties: Tags[TagType.Compound]['value'] = {};
            const entry: Tags[TagType.Compound]['value'] = {
                Name: {
                    type: TagType.String,
                    value: block.type
                },
                Properties: {
                    type: TagType.Compound,
                    value: properties
                }
            };

            if (Object.keys(block.properties).length) {
                for (const key in block.properties) {
                    properties[key] = {
                        type: TagType.String,
                        value: block.properties[key]!
                    };
                }
            } else {
                delete entry.Properties;
            }

            palette.push(entry);
        });

        for (const pos of schematic) {
            const block = schematic.getBlock(pos);
            if (block) {
                const index = getIndex(pos, schematic.width, schematic.length);
                const entry: Tags[TagType.Compound]['value'] = {
                    state: nbt.int(schematic.blocks.data[index]!),
                    pos: {
                        type: TagType.List,
                        value: {
                            type: TagType.Int,
                            value: [pos.x, pos.y, pos.z]
                        }
                    }
                };

                if (isFormatEqual) {
                    const blockEntity = schematic.getBlockEntity(pos);
                    if (blockEntity) {
                        entry.nbt = convertToNbt(blockEntity.data as Tag);
                    }
                }

                blocks.push(entry);
            }
        }
    }

    if (isFormatEqual && schematic.entities) {
        schematic.entities.forEach((entity) => {
            entities.push({
                id: nbt.string(entity.id),
                pos: convertToNbt([entity.pos.x, entity.pos.y, entity.pos.z]),
                data: convertToNbt(entity.data as TagObject)
            });
        });
    }

    return nbt.comp({
        size: {
            type: TagType.List,
            value: nbt.int([schematic.width, schematic.height, schematic.length])
        },
        DataVersion: nbt.int(schematic.format.dataVersion || DEFAULT_DV),
        palette: {
            type: TagType.List,
            value: {
                type: TagType.Compound,
                value: palette
            }
        },
        blocks: {
            type: TagType.List,
            value: {
                type: TagType.Compound,
                value: blocks
            }
        },
        entities: {
            type: TagType.List,
            value: {
                type: TagType.Compound,
                value: entities
            }
        }
    }, "") as NBT;
}
