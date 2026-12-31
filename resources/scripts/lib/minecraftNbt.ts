/**
 * Lightweight, bounds-checked Minecraft Java Edition NBT reader for playerdata/<uuid>.dat.
 * Uses the native browser DecompressionStream('gzip') API — zero extra npm packages required.
 */

export interface NbtItem {
    slot: number;
    id: string;
    count: number;
    enchantCount: number;
    customName?: string;
}

export interface ParsedPlayerData {
    health: number;
    foodLevel: number;
    foodSaturation: number;
    xpLevel: number;
    xpProgress: number;
    gameMode: number;
    gameModeLabel: string;
    dimension: string;
    pos: [number, number, number] | null;
    selectedSlot: number;
    inventory: NbtItem[];
    enderItems: NbtItem[];
    armor: NbtItem[];
    offhand: NbtItem | null;
    onFire: number;
    air: number;
}

type NbtValue = number | string | number[] | NbtValue[] | NbtCompound;
interface NbtCompound {
    [key: string]: NbtValue;
}

const TAG_END = 0;
const TAG_BYTE = 1;
const TAG_SHORT = 2;
const TAG_INT = 3;
const TAG_LONG = 4;
const TAG_FLOAT = 5;
const TAG_DOUBLE = 6;
const TAG_BYTE_ARRAY = 7;
const TAG_STRING = 8;
const TAG_LIST = 9;
const TAG_COMPOUND = 10;
const TAG_INT_ARRAY = 11;
const TAG_LONG_ARRAY = 12;

const GAMEMODE_LABELS: Record<number, string> = {
    0: 'Survival',
    1: 'Creative',
    2: 'Adventure',
    3: 'Spectator',
};

const utf8Decoder = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8') : null;

class BinaryReader {
    private view: DataView;
    private bytes: Uint8Array;
    public offset = 0;

    constructor(buffer: ArrayBuffer) {
        this.view = new DataView(buffer);
        this.bytes = new Uint8Array(buffer);
    }

    private ensure(n: number) {
        if (this.offset + n > this.bytes.length || n < 0) {
            throw new Error('Unexpected end of NBT data.');
        }
    }

    readByte(): number {
        this.ensure(1);
        return this.view.getInt8(this.offset++);
    }

    readUByte(): number {
        this.ensure(1);
        return this.view.getUint8(this.offset++);
    }

    readShort(): number {
        this.ensure(2);
        const v = this.view.getInt16(this.offset, false);
        this.offset += 2;
        return v;
    }

    readUShort(): number {
        this.ensure(2);
        const v = this.view.getUint16(this.offset, false);
        this.offset += 2;
        return v;
    }

    readInt(): number {
        this.ensure(4);
        const v = this.view.getInt32(this.offset, false);
        this.offset += 4;
        return v;
    }

    readLong(): number {
        this.ensure(8);
        const hi = this.view.getInt32(this.offset, false);
        const lo = this.view.getUint32(this.offset + 4, false);
        this.offset += 8;
        return hi * 4294967296 + lo;
    }

    readFloat(): number {
        this.ensure(4);
        const v = this.view.getFloat32(this.offset, false);
        this.offset += 4;
        return v;
    }

    readDouble(): number {
        this.ensure(8);
        const v = this.view.getFloat64(this.offset, false);
        this.offset += 8;
        return v;
    }

    readString(): string {
        const len = this.readUShort();
        this.ensure(len);
        const slice = this.bytes.subarray(this.offset, this.offset + len);
        this.offset += len;
        if (utf8Decoder) {
            return utf8Decoder.decode(slice);
        }
        return String.fromCharCode(...Array.from(slice));
    }

    readPayload(tagType: number, depth = 0): NbtValue {
        if (depth > 32) {
            throw new Error('NBT nesting limit exceeded.');
        }

        switch (tagType) {
            case TAG_BYTE:
                return this.readByte();
            case TAG_SHORT:
                return this.readShort();
            case TAG_INT:
                return this.readInt();
            case TAG_LONG:
                return this.readLong();
            case TAG_FLOAT:
                return this.readFloat();
            case TAG_DOUBLE:
                return this.readDouble();
            case TAG_BYTE_ARRAY: {
                const len = this.readInt();
                this.ensure(len);
                const out: number[] = new Array(len);
                for (let i = 0; i < len; i++) {
                    out[i] = this.readByte();
                }
                return out;
            }
            case TAG_STRING:
                return this.readString();
            case TAG_LIST: {
                const itemType = this.readUByte();
                const len = this.readInt();
                if (len < 0 || len > 100_000) {
                    throw new Error('Invalid NBT list length.');
                }
                const list: NbtValue[] = [];
                for (let i = 0; i < len; i++) {
                    list.push(this.readPayload(itemType, depth + 1));
                }
                return list;
            }
            case TAG_COMPOUND: {
                const obj: NbtCompound = {};
                while (this.offset < this.bytes.length) {
                    const childType = this.readUByte();
                    if (childType === TAG_END) {
                        break;
                    }
                    const name = this.readString();
                    obj[name] = this.readPayload(childType, depth + 1);
                }
                return obj;
            }
            case TAG_INT_ARRAY: {
                const len = this.readInt();
                if (len < 0 || len > 100_000) {
                    throw new Error('Invalid NBT int array length.');
                }
                const out: number[] = new Array(len);
                for (let i = 0; i < len; i++) {
                    out[i] = this.readInt();
                }
                return out;
            }
            case TAG_LONG_ARRAY: {
                const len = this.readInt();
                if (len < 0 || len > 100_000) {
                    throw new Error('Invalid NBT long array length.');
                }
                const out: number[] = new Array(len);
                for (let i = 0; i < len; i++) {
                    out[i] = this.readLong();
                }
                return out;
            }
            default:
                throw new Error(`Unsupported NBT tag type: ${tagType}`);
        }
    }
}

async function maybeGunzip(buffer: ArrayBuffer): Promise<ArrayBuffer> {
    const view = new Uint8Array(buffer);
    const isGzip = view.length >= 2 && view[0] === 0x1f && view[1] === 0x8b;
    if (!isGzip) {
        return buffer;
    }

    const DS = (window as unknown as { DecompressionStream?: new (format: string) => TransformStream }).DecompressionStream;
    if (!DS) {
        throw new Error('This browser does not support DecompressionStream for gzipped .dat files.');
    }

    const ds = new DS('gzip');
    const stream = new Blob([buffer]).stream().pipeThrough(ds);
    return new Response(stream).arrayBuffer();
}

function asCompound(val: NbtValue | undefined): NbtCompound | null {
    return val && typeof val === 'object' && !Array.isArray(val) ? (val as NbtCompound) : null;
}

function asNumber(val: NbtValue | undefined, fallback = 0): number {
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    return fallback;
}

function parseItem(raw: NbtValue): NbtItem | null {
    const c = asCompound(raw);
    if (!c || typeof c.id !== 'string') return null;

    const tag = asCompound(c.tag);
    const components = asCompound(c.components);
    let enchantCount = 0;
    if (tag && Array.isArray(tag.Enchantments)) {
        enchantCount = tag.Enchantments.length;
    } else if (tag && Array.isArray(tag.ench)) {
        enchantCount = tag.ench.length;
    } else if (components) {
        const compEnch = asCompound(components['minecraft:enchantments']);
        const levels = compEnch ? asCompound(compEnch.levels) : null;
        if (levels) enchantCount = Object.keys(levels).length;
    }

    let customName: string | undefined;
    const display = tag ? asCompound(tag.display) : null;
    if (display && typeof display.Name === 'string') {
        try {
            const parsed = JSON.parse(display.Name);
            customName = typeof parsed === 'string' ? parsed : typeof parsed?.text === 'string' ? parsed.text : undefined;
        } catch {
            customName = display.Name;
        }
    } else if (components && typeof components['minecraft:custom_name'] === 'string') {
        try {
            const parsed = JSON.parse(components['minecraft:custom_name']);
            customName = typeof parsed === 'string' ? parsed : typeof parsed?.text === 'string' ? parsed.text : undefined;
        } catch {
            customName = components['minecraft:custom_name'];
        }
    }

    return {
        slot: asNumber(c.Slot, 0),
        id: c.id.replace(/^minecraft:/, ''),
        count: asNumber(c.count ?? c.Count, 1),
        enchantCount,
        customName,
    };
}

export async function parsePlayerDat(buffer: ArrayBuffer): Promise<ParsedPlayerData> {
    const rawBuffer = await maybeGunzip(buffer);
    const reader = new BinaryReader(rawBuffer);

    const rootType = reader.readUByte();
    if (rootType !== TAG_COMPOUND) {
        throw new Error('Root NBT element is not a compound tag.');
    }
    reader.readString(); // root name (usually empty)
    const root = asCompound(reader.readPayload(TAG_COMPOUND, 0));
    if (!root) {
        throw new Error('Could not parse playerdata compound.');
    }

    const posList = Array.isArray(root.Pos) ? root.Pos : null;
    const pos: [number, number, number] | null =
        posList && posList.length >= 3
            ? [
                  Math.round(asNumber(posList[0]) * 10) / 10,
                  Math.round(asNumber(posList[1]) * 10) / 10,
                  Math.round(asNumber(posList[2]) * 10) / 10,
              ]
            : null;

    const rawInv = Array.isArray(root.Inventory) ? root.Inventory : [];
    const allInv = rawInv.map(parseItem).filter((it): it is NbtItem => Boolean(it));
    const inventory = allInv.filter((it) => it.slot >= 0 && it.slot <= 35).sort((a, b) => a.slot - b.slot);
    const armor = allInv.filter((it) => it.slot >= 100 && it.slot <= 103).sort((a, b) => b.slot - a.slot);
    const offhand = allInv.find((it) => it.slot === -106) || null;

    const rawEnder = Array.isArray(root.EnderItems) ? root.EnderItems : [];
    const enderItems = rawEnder
        .map(parseItem)
        .filter((it): it is NbtItem => Boolean(it))
        .sort((a, b) => a.slot - b.slot);

    const gameMode = asNumber(root.playerGameType ?? root.GameType, 0);

    return {
        health: Math.round(asNumber(root.Health, 20) * 10) / 10,
        foodLevel: Math.round(asNumber(root.foodLevel, 20)),
        foodSaturation: Math.round(asNumber(root.foodSaturationLevel, 5) * 10) / 10,
        xpLevel: Math.round(asNumber(root.XpLevel, 0)),
        xpProgress: Math.max(0, Math.min(1, asNumber(root.XpP, 0))),
        gameMode,
        gameModeLabel: GAMEMODE_LABELS[gameMode] || `Mode ${gameMode}`,
        dimension: typeof root.Dimension === 'string' ? root.Dimension.replace(/^minecraft:/, '') : 'overworld',
        pos,
        selectedSlot: asNumber(root.SelectedItemSlot, 0),
        inventory,
        enderItems,
        armor,
        offhand,
        onFire: Math.max(0, asNumber(root.Fire, 0)),
        air: Math.max(0, asNumber(root.Air, 300)),
    };
}
