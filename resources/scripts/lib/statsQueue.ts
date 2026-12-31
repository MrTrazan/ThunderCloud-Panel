import getServerResourceUsage, { ServerStats } from '@/api/server/getServerResourceUsage';

interface CacheEntry {
    data: ServerStats;
    ts: number;
}

interface QueueItem {
    uuid: string;
    force: boolean;
    cancelled: boolean;
    resolve: (stats: ServerStats) => void;
    reject: (err: unknown) => void;
}

const MAX_CONCURRENT = 3;
const CACHE_TTL_MS = 12_000;
const STAGGER_MS = 45;

const cache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<ServerStats>>();
const queue: QueueItem[] = [];
let activeCount = 0;

function drainQueue(): void {
    if (activeCount >= MAX_CONCURRENT || queue.length === 0) {
        return;
    }

    while (activeCount < MAX_CONCURRENT && queue.length > 0) {
        const next = queue.shift()!;
        if (next.cancelled) {
            continue;
        }

        const cached = !next.force ? cache.get(next.uuid) : undefined;
        if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
            next.resolve(cached.data);
            continue;
        }

        activeCount += 1;
        const reqPromise = getServerResourceUsage(next.uuid)
            .then((data) => {
                cache.set(next.uuid, { data, ts: Date.now() });
                return data;
            })
            .finally(() => {
                inFlight.delete(next.uuid);
                activeCount = Math.max(0, activeCount - 1);
                if (queue.length > 0) {
                    setTimeout(drainQueue, STAGGER_MS);
                }
            });

        inFlight.set(next.uuid, reqPromise);
        reqPromise.then(next.resolve).catch(next.reject);
    }
}

export function getCachedServerStats(uuid: string): ServerStats | null {
    const entry = cache.get(uuid);
    if (!entry) return null;
    if (Date.now() - entry.ts > 60_000) return null;
    return entry.data;
}

export function requestServerStats(
    uuid: string,
    options?: { force?: boolean; priority?: boolean }
): { promise: Promise<ServerStats>; cancel: () => void } {
    const force = Boolean(options?.force);

    if (!force) {
        const cached = cache.get(uuid);
        if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
            return {
                promise: Promise.resolve(cached.data),
                cancel: () => undefined,
            };
        }
    }

    const existing = inFlight.get(uuid);
    if (existing && !force) {
        return {
            promise: existing,
            cancel: () => undefined,
        };
    }

    let itemRef: QueueItem | null = null;
    const promise = new Promise<ServerStats>((resolve, reject) => {
        const item: QueueItem = { uuid, force, cancelled: false, resolve, reject };
        itemRef = item;
        if (options?.priority) {
            queue.unshift(item);
        } else {
            queue.push(item);
        }
    });

    drainQueue();

    return {
        promise,
        cancel: () => {
            if (itemRef) {
                itemRef.cancelled = true;
            }
        },
    };
}
