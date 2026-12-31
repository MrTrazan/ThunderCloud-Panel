import getServerResourceUsage, { ServerStats } from '@/api/server/getServerResourceUsage';

const MAX_CONCURRENT = 4;
let active = 0;
const queue: Array<() => void> = [];

function pump() {
    while (active < MAX_CONCURRENT && queue.length > 0) {
        const next = queue.shift();
        if (next) next();
    }
}

/**
 * Concurrency-limited resource stats fetcher so large admin server lists
 * ("Showing Others Servers") do not fire dozens of simultaneous requests on refresh.
 */
export function enqueueServerStats(uuid: string): Promise<ServerStats> {
    return new Promise((resolve, reject) => {
        const run = () => {
            active += 1;
            getServerResourceUsage(uuid)
                .then(resolve, reject)
                .finally(() => {
                    active = Math.max(0, active - 1);
                    pump();
                });
        };

        if (active < MAX_CONCURRENT) {
            run();
        } else {
            queue.push(run);
        }
    });
}
