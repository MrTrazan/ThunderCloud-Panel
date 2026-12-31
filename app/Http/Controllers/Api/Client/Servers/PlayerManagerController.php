<?php

namespace Pterodactyl\Http\Controllers\Api\Client\Servers;

use GuzzleHttp\Client;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Pterodactyl\Models\Server;
use Pterodactyl\Facades\Activity;
use Pterodactyl\Repositories\Wings\DaemonFileRepository;
use Pterodactyl\Repositories\Wings\DaemonCommandRepository;
use Pterodactyl\Http\Controllers\Api\Client\ClientApiController;

class PlayerManagerController extends ClientApiController
{
    public function __construct(
        private DaemonFileRepository $fileRepository,
        private DaemonCommandRepository $commandRepository,
    ) {
        parent::__construct();
    }

    /**
     * Return merged player directory (ops, whitelist, bans, usercache, world playerdata UUIDs).
     */
    public function overview(Request $request, Server $server): JsonResponse
    {
        if (!$request->user()->can('file.read', $server) && !$request->user()->can('control.console', $server)) {
            abort(403, 'You do not have permission to view player data on this server.');
        }

        $repo = $this->fileRepository->setServer($server);
        $world = $this->detectWorldName($repo, (string) $request->query('world', ''));

        $ops = $this->readJsonFile($repo, '/ops.json');
        $whitelist = $this->readJsonFile($repo, '/whitelist.json');
        $bannedPlayers = $this->readJsonFile($repo, '/banned-players.json');
        $bannedIps = $this->readJsonFile($repo, '/banned-ips.json');
        $usercache = $this->readJsonFile($repo, '/usercache.json');

        $playerdataUuids = [];
        try {
            $dirList = $repo->getDirectory('/' . $world . '/playerdata');
            foreach ($dirList as $entry) {
                $name = (string) ($entry['name'] ?? '');
                if (!empty($entry['file']) && preg_match('/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.dat$/i', $name, $m) === 1) {
                    $playerdataUuids[strtolower($m[1])] = true;
                }
            }
        } catch (\Throwable) {
        }

        $byKey = [];
        $upsert = function (string $name, ?string $uuid) use (&$byKey): string {
            $cleanUuid = $uuid ? strtolower(trim($uuid)) : '';
            $cleanName = trim($name);
            $key = $cleanUuid !== '' ? $cleanUuid : 'name:' . strtolower($cleanName);

            if (!isset($byKey[$key])) {
                $byKey[$key] = [
                    'uuid' => $cleanUuid,
                    'name' => $cleanName ?: ($cleanUuid !== '' ? substr($cleanUuid, 0, 8) : 'Unknown'),
                    'isOp' => false,
                    'opLevel' => 0,
                    'isWhitelisted' => false,
                    'isBanned' => false,
                    'banReason' => '',
                    'hasPlayerData' => false,
                    'expiresOn' => '',
                ];
            } else {
                if ($cleanName !== '' && ($byKey[$key]['name'] === '' || str_starts_with($byKey[$key]['name'], substr($byKey[$key]['uuid'], 0, 8)))) {
                    $byKey[$key]['name'] = $cleanName;
                }
                if ($cleanUuid !== '' && $byKey[$key]['uuid'] === '') {
                    $byKey[$key]['uuid'] = $cleanUuid;
                }
            }

            return $key;
        };

        foreach ($usercache as $row) {
            if (!is_array($row)) {
                continue;
            }
            $k = $upsert((string) ($row['name'] ?? ''), (string) ($row['uuid'] ?? ''));
            $byKey[$k]['expiresOn'] = (string) ($row['expiresOn'] ?? '');
        }

        foreach ($ops as $row) {
            if (!is_array($row)) {
                continue;
            }
            $k = $upsert((string) ($row['name'] ?? ''), (string) ($row['uuid'] ?? ''));
            $byKey[$k]['isOp'] = true;
            $byKey[$k]['opLevel'] = (int) ($row['level'] ?? 4);
        }

        foreach ($whitelist as $row) {
            if (!is_array($row)) {
                continue;
            }
            $k = $upsert((string) ($row['name'] ?? ''), (string) ($row['uuid'] ?? ''));
            $byKey[$k]['isWhitelisted'] = true;
        }

        foreach ($bannedPlayers as $row) {
            if (!is_array($row)) {
                continue;
            }
            $k = $upsert((string) ($row['name'] ?? ''), (string) ($row['uuid'] ?? ''));
            $byKey[$k]['isBanned'] = true;
            $byKey[$k]['banReason'] = (string) ($row['reason'] ?? '');
        }

        foreach (array_keys($playerdataUuids) as $pUuid) {
            $k = $upsert('', $pUuid);
            $byKey[$k]['hasPlayerData'] = true;
        }

        foreach ($byKey as $k => $row) {
            if ($row['uuid'] !== '' && isset($playerdataUuids[$row['uuid']])) {
                $byKey[$k]['hasPlayerData'] = true;
            }
        }

        $players = array_values($byKey);
        usort($players, function (array $a, array $b) {
            if ($a['isOp'] !== $b['isOp']) {
                return $b['isOp'] <=> $a['isOp'];
            }
            if ($a['hasPlayerData'] !== $b['hasPlayerData']) {
                return $b['hasPlayerData'] <=> $a['hasPlayerData'];
            }
            return strcasecmp($a['name'], $b['name']);
        });

        return new JsonResponse([
            'world' => $world,
            'players' => $players,
            'ops' => $ops,
            'whitelist' => $whitelist,
            'bannedPlayers' => $bannedPlayers,
            'bannedIps' => $bannedIps,
        ]);
    }

    /**
     * Parse live NBT stats + inventory from world/playerdata/<uuid>.dat and stats/<uuid>.json.
     */
    public function playerDetails(Request $request, Server $server, string $playerUuid): JsonResponse
    {
        if (!$request->user()->can('file.read', $server) && !$request->user()->can('control.console', $server)) {
            abort(403, 'You do not have permission to view player inventory data.');
        }

        $cleanUuid = strtolower(trim($playerUuid));
        if (preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/', $cleanUuid) !== 1) {
            return new JsonResponse(['error' => 'Invalid Minecraft UUID.'], 422);
        }

        $repo = $this->fileRepository->setServer($server);
        $world = $this->detectWorldName($repo, (string) $request->query('world', ''));

        $nbtSummary = null;
        $nbtError = null;
        try {
            $raw = $repo->getContent('/' . $world . '/playerdata/' . $cleanUuid . '.dat', 2 * 1024 * 1024);
            $decodedBytes = str_starts_with($raw, "\x1f\x8b") ? @gzdecode($raw) : $raw;
            if (!is_string($decodedBytes) || $decodedBytes === '') {
                throw new \RuntimeException('Could not decompress playerdata file.');
            }
            $nbt = $this->parseNbt($decodedBytes);
            if (is_array($nbt)) {
                $nbtSummary = $this->extractPlayerSummary($nbt);
            }
        } catch (\Throwable $e) {
            $nbtError = 'No saved playerdata (.dat) found yet for this UUID.';
        }

        $statsSummary = null;
        try {
            $rawStats = $repo->getContent('/' . $world . '/stats/' . $cleanUuid . '.json', 1024 * 1024);
            $decodedStats = json_decode($rawStats, true);
            $custom = $decodedStats['stats']['minecraft:custom'] ?? [];
            if (is_array($custom)) {
                $playTicks = (int) ($custom['minecraft:play_time'] ?? $custom['minecraft:play_one_minute'] ?? 0);
                $statsSummary = [
                    'playMinutes' => (int) round($playTicks / 20 / 60),
                    'deaths' => (int) ($custom['minecraft:deaths'] ?? 0),
                    'mobKills' => (int) ($custom['minecraft:mob_kills'] ?? 0),
                    'playerKills' => (int) ($custom['minecraft:player_kills'] ?? 0),
                    'jumps' => (int) ($custom['minecraft:jump'] ?? 0),
                    'walkMeters' => (int) round(((int) ($custom['minecraft:walk_one_cm'] ?? 0)) / 100),
                ];
            }
        } catch (\Throwable) {
        }

        return new JsonResponse([
            'uuid' => $cleanUuid,
            'world' => $world,
            'nbt' => $nbtSummary,
            'nbtError' => $nbtError,
            'stats' => $statsSummary,
        ]);
    }

    /**
     * Add or remove entries in whitelist.json, ops.json, banned-players.json, or banned-ips.json,
     * and trigger matching live server command if running.
     */
    public function modifyList(Request $request, Server $server): JsonResponse
    {
        if (!$request->user()->can('file.update', $server) && !$request->user()->can('control.console', $server)) {
            abort(403, 'You do not have permission to modify server player lists.');
        }

        $data = $request->validate([
            'list' => ['required', 'in:whitelist,ops,banned-players,banned-ips'],
            'action' => ['required', 'in:add,remove'],
            'target' => ['required', 'string', 'max:64'],
            'reason' => ['nullable', 'string', 'max:180'],
            'level' => ['nullable', 'integer', 'min:1', 'max:4'],
            'uuid' => ['nullable', 'string', 'max:64'],
        ]);

        $target = trim($data['target']);
        $listName = $data['list'];
        $action = $data['action'];
        $file = '/' . $listName . '.json';
        $repo = $this->fileRepository->setServer($server);

        if ($listName !== 'banned-ips' && preg_match('/^[A-Za-z0-9_]{1,32}$/', $target) !== 1 && $action === 'add') {
            return new JsonResponse(['error' => 'Enter a valid Minecraft username (letters, numbers, underscores).'], 422);
        }

        $rows = $this->readJsonFile($repo, $file);
        $targetLow = strtolower($target);

        if ($listName === 'banned-ips') {
            $rows = array_values(array_filter($rows, fn ($r) => is_array($r) && strtolower((string) ($r['ip'] ?? '')) !== $targetLow));
            if ($action === 'add') {
                if (filter_var($target, FILTER_VALIDATE_IP) === false) {
                    return new JsonResponse(['error' => 'Enter a valid IPv4 or IPv6 address.'], 422);
                }
                $rows[] = [
                    'ip' => $target,
                    'created' => gmdate('Y-m-d H:i:s +0000'),
                    'source' => 'ThunderCloud Panel',
                    'expires' => 'forever',
                    'reason' => trim((string) ($data['reason'] ?? '')) ?: 'Banned by an operator.',
                ];
            }
            $repo->putContent($file, json_encode($rows, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n");
            $this->tryCommand($server, ($action === 'add' ? 'ban-ip ' : 'pardon-ip ') . $target);
        } else {
            $uuid = trim((string) ($data['uuid'] ?? ''));
            if ($action === 'add' && preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $uuid) !== 1) {
                $uuid = $this->resolveMinecraftUuid($repo, $target);
            }

            $rows = array_values(array_filter($rows, function ($r) use ($targetLow, $uuid) {
                if (!is_array($r)) {
                    return false;
                }
                $sameName = strtolower((string) ($r['name'] ?? '')) === $targetLow;
                $sameUuid = $uuid !== '' && strtolower((string) ($r['uuid'] ?? '')) === strtolower($uuid);
                return !$sameName && !$sameUuid;
            }));

            if ($action === 'add') {
                if ($listName === 'whitelist') {
                    $rows[] = ['uuid' => $uuid, 'name' => $target];
                } elseif ($listName === 'ops') {
                    $rows[] = [
                        'uuid' => $uuid,
                        'name' => $target,
                        'level' => (int) ($data['level'] ?? 4),
                        'bypassesPlayerLimit' => false,
                    ];
                } elseif ($listName === 'banned-players') {
                    $rows[] = [
                        'uuid' => $uuid,
                        'name' => $target,
                        'created' => gmdate('Y-m-d H:i:s +0000'),
                        'source' => 'ThunderCloud Panel',
                        'expires' => 'forever',
                        'reason' => trim((string) ($data['reason'] ?? '')) ?: 'Banned by an operator.',
                    ];
                }
            }

            $repo->putContent($file, json_encode($rows, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n");

            if ($listName === 'whitelist') {
                $this->tryCommand($server, ($action === 'add' ? 'whitelist add ' : 'whitelist remove ') . $target);
            } elseif ($listName === 'ops') {
                $this->tryCommand($server, ($action === 'add' ? 'op ' : 'deop ') . $target);
            } elseif ($listName === 'banned-players') {
                $reason = trim((string) ($data['reason'] ?? ''));
                $this->tryCommand($server, $action === 'add' ? ('ban ' . $target . ($reason !== '' ? ' ' . $reason : '')) : ('pardon ' . $target));
            }
        }

        try {
            Activity::event("server:players.{$listName}.{$action}")
                ->property(['target' => $target])
                ->log();
        } catch (\Throwable) {
        }

        return new JsonResponse(['saved' => true, 'rows' => $rows]);
    }

    private function tryCommand(Server $server, string $command): void
    {
        try {
            $this->commandRepository->setServer($server)->send($command);
        } catch (\Throwable) {
            // Server may be offline; JSON update still persisted cleanly.
        }
    }

    private function detectWorldName(DaemonFileRepository $repo, string $override): string
    {
        $cleanOverride = preg_replace('/[^a-zA-Z0-9 _.-]/', '', trim($override));
        if ($cleanOverride !== '' && $cleanOverride !== '..' && $cleanOverride !== '.') {
            return $cleanOverride;
        }
        try {
            $props = $repo->getContent('/server.properties', 131072);
            if (preg_match('/^level-name\s*=\s*(.+)$/m', $props, $m) === 1) {
                $candidate = preg_replace('/[^a-zA-Z0-9 _.-]/', '', trim($m[1]));
                if ($candidate !== '' && $candidate !== '..' && $candidate !== '.') {
                    return $candidate;
                }
            }
        } catch (\Throwable) {
        }

        return 'world';
    }

    private function readJsonFile(DaemonFileRepository $repo, string $path): array
    {
        try {
            $raw = $repo->getContent($path, 2 * 1024 * 1024);
            $decoded = json_decode($raw, true);
            return is_array($decoded) ? $decoded : [];
        } catch (\Throwable) {
            return [];
        }
    }

    private function resolveMinecraftUuid(DaemonFileRepository $repo, string $username): string
    {
        $low = strtolower($username);
        foreach ($this->readJsonFile($repo, '/usercache.json') as $row) {
            if (is_array($row) && strtolower((string) ($row['name'] ?? '')) === $low && !empty($row['uuid'])) {
                return (string) $row['uuid'];
            }
        }

        try {
            $client = new Client(['connect_timeout' => 2, 'timeout' => 3]);
            $res = $client->get('https://api.mojang.com/users/profiles/minecraft/' . urlencode($username));
            $data = json_decode((string) $res->getBody(), true);
            $rawId = strtolower((string) ($data['id'] ?? ''));
            if (preg_match('/^[0-9a-f]{32}$/', $rawId) === 1) {
                return sprintf(
                    '%s-%s-%s-%s-%s',
                    substr($rawId, 0, 8),
                    substr($rawId, 8, 4),
                    substr($rawId, 12, 4),
                    substr($rawId, 16, 4),
                    substr($rawId, 20, 12)
                );
            }
        } catch (\Throwable) {
        }

        // Standard Minecraft offline-mode UUIDv3 fallback
        $bytes = md5('OfflinePlayer:' . $username, true);
        $bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x30);
        $bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
        $hex = bin2hex($bytes);
        return sprintf('%s-%s-%s-%s-%s', substr($hex, 0, 8), substr($hex, 8, 4), substr($hex, 12, 4), substr($hex, 16, 4), substr($hex, 20, 12));
    }

    private function extractPlayerSummary(array $nbt): array
    {
        $modeNames = [0 => 'Survival', 1 => 'Creative', 2 => 'Adventure', 3 => 'Spectator'];
        $gm = (int) ($nbt['playerGameType'] ?? 0);

        $formatItems = function (mixed $rawList): array {
            if (!is_array($rawList)) {
                return [];
            }
            $items = [];
            foreach ($rawList as $it) {
                if (!is_array($it) || empty($it['id'])) {
                    continue;
                }
                $displayName = '';
                $tag = $it['tag'] ?? $it['components'] ?? null;
                if (is_array($tag)) {
                    $rawCustom = $tag['display']['Name'] ?? $tag['minecraft:custom_name'] ?? '';
                    if (is_string($rawCustom) && $rawCustom !== '') {
                        $jsonName = json_decode($rawCustom, true);
                        $displayName = is_array($jsonName) ? (string) ($jsonName['text'] ?? '') : trim($rawCustom, '"');
                    }
                }
                $items[] = [
                    'slot' => (int) ($it['Slot'] ?? 0),
                    'id' => str_replace('minecraft:', '', (string) $it['id']),
                    'fullId' => (string) $it['id'],
                    'count' => (int) ($it['Count'] ?? $it['count'] ?? 1),
                    'name' => $displayName,
                ];
            }
            usort($items, fn (array $a, array $b) => $a['slot'] <=> $b['slot']);
            return $items;
        };

        $posRaw = is_array($nbt['Pos'] ?? null) ? $nbt['Pos'] : [0, 64, 0];

        return [
            'health' => round((float) ($nbt['Health'] ?? 20), 1),
            'foodLevel' => (int) ($nbt['foodLevel'] ?? 20),
            'foodSaturation' => round((float) ($nbt['foodSaturationLevel'] ?? 5), 1),
            'xpLevel' => (int) ($nbt['XpLevel'] ?? 0),
            'xpProgress' => round((float) ($nbt['XpP'] ?? 0) * 100),
            'gameMode' => $gm,
            'gameModeName' => $modeNames[$gm] ?? 'Survival',
            'dimension' => str_replace('minecraft:', '', (string) ($nbt['Dimension'] ?? 'overworld')),
            'pos' => [
                'x' => round((float) ($posRaw[0] ?? 0), 1),
                'y' => round((float) ($posRaw[1] ?? 64), 1),
                'z' => round((float) ($posRaw[2] ?? 0), 1),
            ],
            'selectedSlot' => (int) ($nbt['SelectedItemSlot'] ?? 0),
            'inventory' => $formatItems($nbt['Inventory'] ?? []),
            'enderChest' => $formatItems($nbt['EnderItems'] ?? []),
        ];
    }

    /**
     * Minimal safe Big-Endian Minecraft NBT parser for playerdata/<uuid>.dat.
     */
    private function parseNbt(string $bytes): mixed
    {
        $offset = 0;
        $len = strlen($bytes);
        $type = $this->readUByte($bytes, $offset, $len);
        if ($type !== 10) {
            return null;
        }
        $this->readNbtString($bytes, $offset, $len);
        return $this->readTagPayload($bytes, $offset, $len, 10, 0);
    }

    private function readTagPayload(string $b, int &$o, int $len, int $type, int $depth): mixed
    {
        if ($depth > 48) {
            throw new \RuntimeException('NBT depth limit exceeded.');
        }

        return match ($type) {
            1 => $this->readByte($b, $o, $len),
            2 => $this->readShort($b, $o, $len),
            3 => $this->readInt($b, $o, $len),
            4 => $this->readLong($b, $o, $len),
            5 => $this->readFloat($b, $o, $len),
            6 => $this->readDouble($b, $o, $len),
            7 => $this->readByteArray($b, $o, $len),
            8 => $this->readNbtString($b, $o, $len),
            9 => $this->readList($b, $o, $len, $depth),
            10 => $this->readCompound($b, $o, $len, $depth),
            11 => $this->readIntArray($b, $o, $len),
            12 => $this->readLongArray($b, $o, $len),
            default => null,
        };
    }

    private function readCompound(string $b, int &$o, int $len, int $depth): array
    {
        $out = [];
        while ($o < $len) {
            $tagType = $this->readUByte($b, $o, $len);
            if ($tagType === 0) {
                break;
            }
            $name = $this->readNbtString($b, $o, $len);
            $out[$name] = $this->readTagPayload($b, $o, $len, $tagType, $depth + 1);
        }
        return $out;
    }

    private function readList(string $b, int &$o, int $len, int $depth): array
    {
        $elemType = $this->readUByte($b, $o, $len);
        $count = $this->readInt($b, $o, $len);
        if ($count <= 0) {
            return [];
        }
        $count = min($count, 2048);
        $out = [];
        for ($i = 0; $i < $count; $i++) {
            $out[] = $this->readTagPayload($b, $o, $len, $elemType, $depth + 1);
        }
        return $out;
    }

    private function readUByte(string $b, int &$o, int $len): int
    {
        if ($o + 1 > $len) throw new \RuntimeException('EOF');
        return ord($b[$o++]);
    }

    private function readByte(string $b, int &$o, int $len): int
    {
        if ($o + 1 > $len) throw new \RuntimeException('EOF');
        $v = unpack('c', $b[$o])[1];
        $o++;
        return $v;
    }

    private function readShort(string $b, int &$o, int $len): int
    {
        if ($o + 2 > $len) throw new \RuntimeException('EOF');
        $v = unpack('n', substr($b, $o, 2))[1];
        $o += 2;
        return $v >= 32768 ? $v - 65536 : $v;
    }

    private function readInt(string $b, int &$o, int $len): int
    {
        if ($o + 4 > $len) throw new \RuntimeException('EOF');
        $v = unpack('N', substr($b, $o, 4))[1];
        $o += 4;
        return $v >= 2147483648 ? $v - 4294967296 : $v;
    }

    private function readLong(string $b, int &$o, int $len): int
    {
        if ($o + 8 > $len) throw new \RuntimeException('EOF');
        $v = unpack('J', substr($b, $o, 8))[1];
        $o += 8;
        return (int) $v;
    }

    private function readFloat(string $b, int &$o, int $len): float
    {
        if ($o + 4 > $len) throw new \RuntimeException('EOF');
        $v = unpack('G', substr($b, $o, 4))[1];
        $o += 4;
        return (float) $v;
    }

    private function readDouble(string $b, int &$o, int $len): float
    {
        if ($o + 8 > $len) throw new \RuntimeException('EOF');
        $v = unpack('E', substr($b, $o, 8))[1];
        $o += 8;
        return (float) $v;
    }

    private function readNbtString(string $b, int &$o, int $len): string
    {
        if ($o + 2 > $len) throw new \RuntimeException('EOF');
        $slen = unpack('n', substr($b, $o, 2))[1];
        $o += 2;
        if ($slen <= 0) {
            return '';
        }
        if ($o + $slen > $len) throw new \RuntimeException('EOF');
        $str = substr($b, $o, $slen);
        $o += $slen;
        return $str;
    }

    private function readByteArray(string $b, int &$o, int $len): array
    {
        $cnt = max(0, $this->readInt($b, $o, $len));
        if ($o + $cnt > $len) throw new \RuntimeException('EOF');
        $o += $cnt;
        return [];
    }

    private function readIntArray(string $b, int &$o, int $len): array
    {
        $cnt = max(0, $this->readInt($b, $o, $len));
        if ($o + $cnt * 4 > $len) throw new \RuntimeException('EOF');
        $o += $cnt * 4;
        return [];
    }

    private function readLongArray(string $b, int &$o, int $len): array
    {
        $cnt = max(0, $this->readInt($b, $o, $len));
        if ($o + $cnt * 8 > $len) throw new \RuntimeException('EOF');
        $o += $cnt * 8;
        return [];
    }
}
