import { PosVector3 } from ".";
import { TagObject } from "@cubedcommunity/nbt";

export interface Block {
    type: string;
    properties: Record<string, string>;
}

export interface PosVector3 {
    x: number;
    y: number;
    z: number;
}

export interface BlockEntity {
    id: string;
    pos: PosVector3;
    data: TagObject;
}

export interface Entity {
    id: string;
    pos: PosVector3;
    data: TagObject;
}
