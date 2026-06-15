import EventEmitter from "events";
import * as fs from "fs/promises";
import path from "path";
import { NBT, parseUncompressed, writeUncompressed } from "prismarine-nbt";
import { promisify } from "util";
import { deflate, gunzip, inflate } from "zlib";

const deflatePromise = promisify(deflate);
const gunzipPromise = promisify(gunzip);
const inflatePromise = promisify(inflate);

function createFilledBuffer (size: number, value: string | number | Uint8Array | undefined) {
    return Buffer.alloc(size, value);
}

export class RegionFile {
    static VERSION_GZIP = 1;
    static VERSION_DEFLATE = 2;
    static SECTOR_BYTES = 4096;
    static SECTOR_INTS = 4096 / 4;
    static CHUNK_HEADER_SIZE = 5;

    static debug = (..._args: any[]) => {};

    /**
     * Checks if provided coordinate is valid
     */
    static outOfBounds(x: number, z: number): boolean {
        return x < 0 || x >= 32 || z < 0 || z >= 32;
    }

    fileName: string;
    allowCreateFiles: boolean;
    lastModified: number | Date;

    private _queue: Promise<void>;
    private _init!: Promise<void>;
    private _file!: fs.FileHandle;
    private _fileOpen!: boolean;
    private _offsets!: number[];
    private _chunkTimestamps!: number[];
    private _sizeDelta!: number;
    private _sectorFree!: boolean[];

    constructor (fileName: string, allowCreateFiles: boolean = true) {
        this.fileName = fileName;
        this.allowCreateFiles = allowCreateFiles;
        this.lastModified = 0;
        this._queue = Promise.resolve();
    }

    /**
     * Initialize region
     */
    async initialize(): Promise<void> {
        this._init = this._initialize();
        await this._init;
        this._fileOpen = true;
    }

    private async _initialize(): Promise<void> {
        this._offsets = [];
        this._chunkTimestamps = [];
        this._sizeDelta = 0;

        try {
            this._file = await fs.open(this.fileName, 'r+');
        } catch (e) {
            if (!this.allowCreateFiles) {
                let fileName = path.basename(this.fileName);
                throw new Error(`Region file ${fileName} does not exist.`);
            }
            this._file = await fs.open(this.fileName, 'w+');
        }

        (this._file as fs.FileHandle & EventEmitter).on('close', () => {
            this._fileOpen = false;
        });

        const stat = await fs.stat(this.fileName);
        if (stat.isFile()) {
            this.lastModified = stat.mtime;
        }

        if (stat.size < RegionFile.SECTOR_BYTES) {
            await this._file.write(createFilledBuffer(RegionFile.SECTOR_BYTES, 0), 0, RegionFile.SECTOR_BYTES, 0);
            await this._file.write(createFilledBuffer(RegionFile.SECTOR_BYTES, 0), 0, RegionFile.SECTOR_BYTES, RegionFile.SECTOR_BYTES);

            this._sizeDelta += RegionFile.SECTOR_BYTES * 2;
        }

        if ((stat.size & 0xfff) !== 0) {
            /* the file size is not a multiple of 4KB, grow it */
            const remaining = RegionFile.SECTOR_BYTES - stat.size & 0xfff;
            await this._file.write(createFilledBuffer(remaining, 0), 0, remaining, stat.size);
        }

        /* set up the available sector map */
        const nSectors = stat.size / RegionFile.SECTOR_BYTES;
        this._sectorFree = [];

        for (let i = 0; i < nSectors; ++i) {
            this._sectorFree.push(true);
        }

        this._sectorFree[0] = false; // chunk offset table
        this._sectorFree[1] = false; // for the last modified info

        const offsets = (await this._file.read(Buffer.alloc(RegionFile.SECTOR_BYTES), 0, RegionFile.SECTOR_BYTES, 0)).buffer;
        for (let i = 0; i < RegionFile.SECTOR_INTS; ++i) {
            const offset = offsets.readUInt32BE(i * 4);
            this._offsets[i] = offset;
            if (offset !== 0 && (offset >> 8) + (offset & 0xFF) <= this._sectorFree.length) {
                for (let sectorNum = 0; sectorNum < (offset & 0xFF); ++sectorNum) {
                    this._sectorFree[(offset >> 8) + sectorNum] = false;
                }
            }
        }

        const chunkTimestamps = (
            await this._file.read(Buffer.alloc(RegionFile.SECTOR_BYTES), 0, RegionFile.SECTOR_BYTES, RegionFile.SECTOR_BYTES)
        ).buffer;
        for (let i = 0; i < RegionFile.SECTOR_INTS; ++i) {
            this._chunkTimestamps[i] = chunkTimestamps.readUInt32BE(i * 4);
        }
    }

    private async _openFile(): Promise<void> {
        if (!this._fileOpen) {
            await this.initialize();
        }
        await this._init;
    }

    /**
     * Read chunk nbt data from file.
     * Returns null if the chunk is not found or an error occurs.
     */
    async read(x: number, z: number): Promise<NBT | null> {
        await this._openFile();

        if (RegionFile.outOfBounds(x, z)) {
            throw new Error(`READ ${x},${z} out of bounds`);
        }

        const offset = this.getOffset(x, z)
        if (offset === 0) {
            RegionFile.debug(`READ ${x},${z} miss`);
            return null;
        }

        const sectorNumber = offset >> 8;
        const numSectors = offset & 0xFF;

        if (sectorNumber + numSectors > this._sectorFree.length) {
            RegionFile.debug(`READ ${x},${z} invalid sector`);
            return null;
        }

        const length = (
            await this._file.read(Buffer.alloc(4), 0, 4, sectorNumber * RegionFile.SECTOR_BYTES)
        ).buffer.readUInt32BE(0);

        if (length <= 1) {
            throw new Error('wrong length ' + length);
        }

        if (length > RegionFile.SECTOR_BYTES * numSectors) {
            RegionFile.debug(`READ ${x},${z} invalid length: ${length} > 4096 * ${numSectors}`);
            return null;
        }

        const version = (
            await this._file.read(Buffer.alloc(1), 0, 1, sectorNumber * RegionFile.SECTOR_BYTES + 4)
        ).buffer.readUInt8(0);
        const data = (
            await this._file.read(Buffer.alloc(length - 1), 0, length - 1, sectorNumber * RegionFile.SECTOR_BYTES + 5)
        ).buffer;

        let decompress;
        if (version === RegionFile.VERSION_GZIP) { // gzip
            decompress = gunzipPromise;
        }
        else if (version === RegionFile.VERSION_DEFLATE) { // zlib
            decompress = inflatePromise;
        }
        else {
            throw new Error(`READ ${x},${z} unknown version ${version}`);
        }

        return decompress(data).then(parseUncompressed);
    }

    /**
     * Write chunk nbt data to file.
     */
    async write(x: number, z: number, nbtData: NBT): Promise<void> {
        this._queue = this._queue.then(() => this._write(x, z, nbtData));
        await this._queue;
    }

    private async _write(x: number, z: number, nbtData: NBT): Promise<void> {
        await this._openFile();
        const uncompressedData = writeUncompressed(nbtData);
        const data = await deflatePromise(uncompressedData);

        const length = data.length + 1;
        const offset = this.getOffset(x, z);
        let sectorNumber = offset >> 8;
        const sectorsAllocated = offset & 0xFF;
        const sectorsNeeded = Math.floor((length + RegionFile.CHUNK_HEADER_SIZE) / RegionFile.SECTOR_BYTES) + 1;

        // maximum chunk size is 1MB
        if (sectorsNeeded >= 256) {
            throw new Error('maximum chunk size is 1MB');
        }

        if (sectorNumber !== 0 && sectorsAllocated === sectorsNeeded) {
            // we can simply overwrite the old sectors
            RegionFile.debug(`SAVE ${x}, ${z}, ${length}, rewrite`);
            await this._writeChunk(sectorNumber, data, length);
        } else {
            // we need to allocate new sectors

            // mark the sectors previously used for this chunk as free
            for (let i = 0; i < sectorsAllocated; ++i) {
                this._sectorFree[sectorNumber + i] = true;
            }

            // scan for a free space large enough to store this chunk
            let runStart = this._sectorFree.indexOf(true);
            let runLength = 0;
            if (runStart !== -1) {
                for (let i = runStart; i < this._sectorFree.length; ++i) {
                    if (runLength !== 0) {
                        if (this._sectorFree[i])
                            runLength++;
                        else
                            runLength = 0;
                    }
                    else if (this._sectorFree[i]) {
                        runStart = i
                        runLength = 1
                    }

                    if (runLength >= sectorsNeeded) {
                        break;
                    }
                }
            }

            if (runLength >= sectorsNeeded) {
                RegionFile.debug(`SAVE ${x}, ${z}, ${length} reuse`);
                // we found a free space large enough
                sectorNumber = runStart;

                await this.setOffset(x, z, (sectorNumber << 8) | sectorsNeeded);
                for (let i = 0; i < sectorsNeeded; ++i) {
                    this._sectorFree[sectorNumber + i] = false;
                }

                await this._writeChunk(sectorNumber, data, length);
            } else {
                // no free space large enough found -- we needto grow the file
                RegionFile.debug(`SAVE ${x}, ${z}, ${length} grow`);

                sectorNumber = this._sectorFree.length;
                const stat = await fs.stat(this.fileName);
                const toGrow = sectorsNeeded * RegionFile.SECTOR_BYTES;

                await this._file.write(createFilledBuffer(toGrow, 0), 0, toGrow, stat.size);

                for (let i = 0; i < sectorsNeeded; ++i) {
                    this._sectorFree.push(false);
                }

                this._sizeDelta += RegionFile.SECTOR_BYTES * sectorsNeeded;

                await this._writeChunk(sectorNumber, data, length);
                await this.setOffset(x, z, (sectorNumber << 8) | sectorsNeeded);
            }
        }
        await this.setTimestamp(x, z, Math.floor(Date.now() / 1000));

        RegionFile.debug(`FINISH SAVE ${x}, ${z}, ${length}`);
    }

    private async _writeChunk(sectorNumber: number, data: Buffer, length: number): Promise<void> {
        const buffer = Buffer.alloc(4 + 1 + length);

        buffer.writeUInt32BE(length, 0);
        buffer.writeUInt8(RegionFile.VERSION_DEFLATE, 4);
        data.copy(buffer, 5);

        await this._file.write(buffer, 0, buffer.length, sectorNumber * RegionFile.SECTOR_BYTES);
    }

    /**
     * Returns how much the region file has grown since it was last checked
     */
    getSizeDelta(): number {
        const result = this._sizeDelta;
        this._sizeDelta = 0;
        return result;
    }

    hasChunk(x: number, z: number): boolean {
        return this.getOffset(x, z) !== 0;
    }

    private getOffset(x: number, z: number): number {
        return this._offsets[x + z * 32]!;
    }

    private async setOffset(x: number, z: number, offset: number): Promise<void> {
        this._offsets[x + z * 32] = offset;
        const buffer = Buffer.alloc(4);
        buffer.writeInt32BE(offset, 0);

        await this._file.write(buffer, 0, buffer.length, (x + z * 32) * 4);
    }

    private async setTimestamp(x: number, z: number, value: number): Promise<void> {
        this._chunkTimestamps[x + z * 32] = value;
        const buffer = Buffer.alloc(4);
        buffer.writeInt32BE(value, 0);

        await this._file.write(buffer, 0, buffer.length, RegionFile.SECTOR_BYTES + (x + z * 32) * 4);
    }

    /**
     * Closes file handle
     */
    async close() {
        if (this._file) {
            await this._file.close();
        }
        this._fileOpen = false;
    }
}

if (process.env.NODE_DEBUG && /anvil/.test(process.env.NODE_DEBUG)) {
    RegionFile.debug = console.log;
}
