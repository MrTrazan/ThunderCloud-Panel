<?php

namespace Pterodactyl\Support;

use Illuminate\Support\Facades\DB;
use Pterodactyl\Models\Allocation;
use Pterodactyl\Exceptions\DisplayException;

class AutoAllocationHelper
{
    /**
     * Find the first unassigned allocation on a node, or automatically create a free
     * internal port allocation (31000-49999) on the node's primary IP so headless
     * bots and services can be deployed even if all game ports are currently in use.
     *
     * @throws \Pterodactyl\Exceptions\DisplayException
     */
    public static function resolveOrCreate(int $nodeId, ?string $notes = null): Allocation
    {
        return DB::transaction(function () use ($nodeId, $notes) {
            $existing = Allocation::query()
                ->where('node_id', $nodeId)
                ->whereNull('server_id')
                ->orderBy('id')
                ->lockForUpdate()
                ->first();

            if ($existing instanceof Allocation) {
                return $existing;
            }

            $primaryAllocation = Allocation::query()
                ->where('node_id', $nodeId)
                ->orderBy('id')
                ->first();

            $ip = $primaryAllocation?->ip ?: '0.0.0.0';
            $ipAlias = $primaryAllocation?->ip_alias;

            $usedPorts = Allocation::query()
                ->where('node_id', $nodeId)
                ->where('ip', $ip)
                ->pluck('port')
                ->map(fn ($port) => (int) $port)
                ->all();

            $usedMap = array_flip($usedPorts);
            $chosenPort = null;

            for ($port = 31000; $port <= 49999; ++$port) {
                if (!isset($usedMap[$port])) {
                    $chosenPort = $port;
                    break;
                }
            }

            if ($chosenPort === null) {
                for ($port = 20000; $port <= 30999; ++$port) {
                    if (!isset($usedMap[$port])) {
                        $chosenPort = $port;
                        break;
                    }
                }
            }

            if ($chosenPort === null) {
                throw new DisplayException('No available ports remain on the selected node to auto-allocate.');
            }

            return Allocation::create([
                'node_id' => $nodeId,
                'ip' => $ip,
                'ip_alias' => $ipAlias,
                'port' => $chosenPort,
                'notes' => $notes ?: 'Auto-allocated port',
                'server_id' => null,
            ]);
        });
    }
}
