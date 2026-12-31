import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ServerContext } from '@/state/server';
import { usePermissions } from '@/plugins/usePermissions';
import useWebsocketEvent from '@/plugins/useWebsocketEvent';
import { SocketEvent } from '@/components/server/events';
import http, { httpErrorToHuman } from '@/api/http';
import getFileContents from '@/api/server/files/getFileContents';
import saveFileContents from '@/api/server/files/saveFileContents';
import loadDirectory from '@/api/server/files/loadDirectory';
import getFileDownloadUrl from '@/api/server/files/getFileDownloadUrl';
import { ParsedPlayerData, parsePlayerDat } from '@/lib/minecraftNbt';
import { getAddonConfig, useHyperPrefs } from '@/lib/thundercloud';
import {
    SearchOutlineIcon,
    ShieldOutlineIcon,
    TrashOutlineIcon,
    UsersOutlineIcon,
} from '@/components/elements/HyperIcons';

type SubTab = 'online' | 'whitelist' | 'ops' | 'banned' | 'banned-ips' | 'data';

interface WhitelistEntry {
    uuid: string;
    name: string;
}

interface OpEntry {
    uuid: string;
    name: string;
    level: number;
    bypassesPlayerLimit: boolean;
}

interface BanEntry {
    uuid: string;
    name: string;
    created: string;
    source: string;
    expires: string;
    reason: string;
}

interface BanIpEntry {
    ip: string;
    created: string;
    source: string;
    expires: string;
    reason: string;
}

interface UserCacheEntry {
    name: string;
    uuid: string;
    expiresOn?: string;
}

function safeJsonArray<T>(raw: string): T[] {
    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
        return [];
    }
}

function prettifyItemId(id: string): string {
    return id
        .replace(/^minecraft:/, '')
        .split('_')
        .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
        .join(' ');
}

function PlayerAvatar({ name, showAvatars, size = 34 }: { name: string; showAvatars: boolean; size?: number }) {
    const [failed, setFailed] = useState(false);
    const initial = (name || '?').trim().charAt(0).toUpperCase();
    if (!showAvatars || failed || !name || /^[0-9a-f-]{32,36}$/i.test(name)) {
        return (
            <span
                style={{
                    width: `${size}px`,
                    height: `${size}px`,
                    borderRadius: '8px',
                    background: 'rgba(var(--hp-primary-rgb), 0.16)',
                    border: '1px solid rgba(var(--hp-primary-rgb), 0.4)',
                    color: '#fff',
                    fontWeight: 700,
                    fontSize: `${Math.max(12, Math.round(size * 0.42))}px`,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                }}
            >
                {initial}
            </span>
        );
    }

    return (
        <img
            src={`https://mc-heads.net/avatar/${encodeURIComponent(name)}/${size * 2}`}
            alt={name}
            width={size}
            height={size}
            loading={'lazy'}
            onError={() => setFailed(true)}
            style={{
                width: `${size}px`,
                height: `${size}px`,
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.12)',
                imageRendering: 'pixelated',
                flexShrink: 0,
            }}
        />
    );
}

export default function PlayerManagerTab({
    onBanner,
}: {
    onBanner: (b: { kind: 'ok' | 'err'; text: string } | null) => void;
}) {
    const [prefs] = useHyperPrefs();
    const pmCfg = getAddonConfig<{ worldFolder?: string; showAvatars?: boolean; allowCommands?: boolean }>(
        prefs,
        'player-manager'
    );
    const showAvatars = pmCfg.showAvatars !== false;
    const allowCommands = pmCfg.allowCommands !== false;

    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const status = ServerContext.useStoreState((state) => state.status.value);
    const [canConsole] = usePermissions(['control.console']);
    const isOnline = status === 'running';

    const [subTab, setSubTab] = useState<SubTab>('online');
    const [loading, setLoading] = useState(false);
    const [busyCmd, setBusyCmd] = useState(false);
    const [search, setSearch] = useState('');

    // File-backed lists
    const [worldName, setWorldName] = useState(
        typeof pmCfg.worldFolder === 'string' && pmCfg.worldFolder.trim() ? pmCfg.worldFolder.trim() : 'world'
    );
    const [whitelist, setWhitelist] = useState<WhitelistEntry[]>([]);
    const [ops, setOps] = useState<OpEntry[]>([]);
    const [banned, setBanned] = useState<BanEntry[]>([]);
    const [bannedIps, setBannedIps] = useState<BanIpEntry[]>([]);
    const [userCache, setUserCache] = useState<UserCacheEntry[]>([]);
    const [datUuids, setDatUuids] = useState<string[]>([]);

    // Online players detected via `list` console response
    const [onlinePlayers, setOnlinePlayers] = useState<string[]>([]);
    const [onlineCap, setOnlineCap] = useState<number | null>(null);
    const [selectedPlayer, setSelectedPlayer] = useState('');
    const [manualName, setManualName] = useState('');
    const [reasonInput, setReasonInput] = useState('');
    const [giveItem, setGiveItem] = useState('minecraft:diamond');
    const [giveCount, setGiveCount] = useState(16);
    const [tpTarget, setTpTarget] = useState('');
    const [msgText, setMsgText] = useState('');
    const [xpAmount, setXpAmount] = useState(10);

    // Add entry inputs
    const [newName, setNewName] = useState('');
    const [newOpLevel, setNewOpLevel] = useState(4);
    const [newBanReason, setNewBanReason] = useState('Banned by an operator.');
    const [newBanIp, setNewBanIp] = useState('');

    // NBT inspector state
    const [nbtUuid, setNbtUuid] = useState('');
    const [nbtLoading, setNbtLoading] = useState(false);
    const [nbtData, setNbtData] = useState<ParsedPlayerData | null>(null);
    const [nbtError, setNbtError] = useState('');

    const sendCommand = useCallback(
        async (command: string, okMsg?: string) => {
            if (!allowCommands) {
                onBanner({ kind: 'err', text: 'Console player commands are disabled in Addon Manager.' });
                return false;
            }
            if (!canConsole) {
                onBanner({ kind: 'err', text: 'You do not have control.console permission on this server.' });
                return false;
            }
            setBusyCmd(true);
            try {
                await http.post(`/api/client/servers/${uuid}/command`, { command });
                if (okMsg) onBanner({ kind: 'ok', text: okMsg });
                return true;
            } catch (err) {
                onBanner({ kind: 'err', text: `Command failed: ${httpErrorToHuman(err)}` });
                return false;
            } finally {
                setBusyCmd(false);
            }
        },
        [uuid, canConsole, allowCommands, onBanner]
    );

    // Parse live Minecraft `list` console output
    useWebsocketEvent(SocketEvent.CONSOLE_OUTPUT, (line: string) => {
        // eslint-disable-next-line no-control-regex
        const plain = String(line || '').replace(/\u001b\[[0-9;]*m/g, '');
        const match = plain.match(/There are\s+(\d+)\s+of a max of\s+(\d+)\s+players online:(.*)/i);
        if (match) {
            const cap = Number(match[2]);
            const rawList = (match[3] || '').trim();
            const names = rawList
                ? rawList
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                : [];
            setOnlineCap(Number.isFinite(cap) ? cap : null);
            setOnlinePlayers(names);
            if (!selectedPlayer && names.length > 0) {
                setSelectedPlayer(names[0]);
            }
        }
    });

    const loadAllFiles = useCallback(async () => {
        setLoading(true);
        let detectedWorld = worldName;
        try {
            const propsRaw = await getFileContents(uuid, '/server.properties');
            const m = propsRaw.match(/^level-name=(.+)$/m);
            if (m && m[1].trim()) {
                detectedWorld = m[1].trim();
                setWorldName(detectedWorld);
            }
        } catch {
            // keep default world folder
        }

        const [wl, op, bn, bi, uc] = await Promise.all([
            getFileContents(uuid, '/whitelist.json').catch(() => '[]'),
            getFileContents(uuid, '/ops.json').catch(() => '[]'),
            getFileContents(uuid, '/banned-players.json').catch(() => '[]'),
            getFileContents(uuid, '/banned-ips.json').catch(() => '[]'),
            getFileContents(uuid, '/usercache.json').catch(() => '[]'),
        ]);

        setWhitelist(safeJsonArray<WhitelistEntry>(wl));
        setOps(safeJsonArray<OpEntry>(op));
        setBanned(safeJsonArray<BanEntry>(bn));
        setBannedIps(safeJsonArray<BanIpEntry>(bi));
        setUserCache(safeJsonArray<UserCacheEntry>(uc));

        try {
            const files = await loadDirectory(uuid, `/${detectedWorld}/playerdata`);
            const uuids = files
                .filter((f) => f.isFile && /^[0-9a-f-]{32,36}\.dat$/i.test(f.name))
                .map((f) => f.name.replace(/\.dat$/i, ''));
            setDatUuids(uuids);
        } catch {
            setDatUuids([]);
        }
        setLoading(false);
    }, [uuid]);

    useEffect(() => {
        loadAllFiles();
    }, [loadAllFiles]);

    const nameByUuid = useMemo(() => {
        const m = new Map<string, string>();
        for (const u of userCache) if (u.uuid && u.name) m.set(u.uuid.toLowerCase(), u.name);
        for (const o of ops) if (o.uuid && o.name) m.set(o.uuid.toLowerCase(), o.name);
        for (const w of whitelist) if (w.uuid && w.name) m.set(w.uuid.toLowerCase(), w.name);
        for (const b of banned) if (b.uuid && b.name) m.set(b.uuid.toLowerCase(), b.name);
        return m;
    }, [userCache, ops, whitelist, banned]);

    const uuidByName = useMemo(() => {
        const m = new Map<string, string>();
        for (const [u, n] of Array.from(nameByUuid.entries())) {
            m.set(n.toLowerCase(), u);
        }
        return m;
    }, [nameByUuid]);

    const allKnownPlayers = useMemo(() => {
        const set = new Set<string>();
        onlinePlayers.forEach((n) => set.add(n));
        userCache.forEach((u) => u.name && set.add(u.name));
        ops.forEach((o) => o.name && set.add(o.name));
        whitelist.forEach((w) => w.name && set.add(w.name));
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [onlinePlayers, userCache, ops, whitelist]);

    const activeTarget = (selectedPlayer || manualName).trim();

    const inspectPlayerData = useCallback(
        async (targetUuidOrName: string) => {
            const clean = targetUuidOrName.trim();
            if (!clean) return;
            const resolvedUuid = /^[0-9a-f-]{32,36}$/i.test(clean)
                ? clean
                : uuidByName.get(clean.toLowerCase()) || '';

            if (!resolvedUuid) {
                setNbtError(`No playerdata UUID found for "${clean}" yet (pick a UUID from the list below or ensure the player joined once).`);
                setNbtData(null);
                return;
            }

            setNbtUuid(resolvedUuid);
            setNbtLoading(true);
            setNbtError('');
            try {
                const url = await getFileDownloadUrl(uuid, `/${worldName}/playerdata/${resolvedUuid}.dat`);
                const res = await fetch(url);
                if (!res.ok) throw new Error(`HTTP ${res.status} reading playerdata file.`);
                const buf = await res.arrayBuffer();
                const parsed = await parsePlayerDat(buf);
                setNbtData(parsed);
            } catch (err) {
                setNbtData(null);
                setNbtError(
                    `Could not parse /${worldName}/playerdata/${resolvedUuid}.dat: ${httpErrorToHuman(err)}`
                );
            } finally {
                setNbtLoading(false);
            }
        },
        [uuid, worldName, uuidByName]
    );

    const resolveUuidFallback = async (playerName: string): Promise<string> => {
        const cached = uuidByName.get(playerName.toLowerCase());
        if (cached) return cached;
        try {
            const res = await fetch(`https://playerdb.co/api/player/minecraft/${encodeURIComponent(playerName)}`);
            if (res.ok) {
                const json = await res.json();
                const id = json?.data?.player?.id;
                if (typeof id === 'string' && id.length >= 32) return id;
            }
        } catch {
            // fallback below for offline/cracked servers
        }
        return '00000000-0000-0000-0000-000000000000';
    };

    const addWhitelistEntry = async (e: React.FormEvent) => {
        e.preventDefault();
        const name = newName.trim();
        if (!name) return;
        if (isOnline && canConsole && allowCommands) {
            const ok = await sendCommand(`whitelist add ${name}`, `Added ${name} to whitelist.`);
            if (ok) {
                setNewName('');
                setTimeout(loadAllFiles, 700);
                return;
            }
        }
        const playerUuid = await resolveUuidFallback(name);
        const next = [...whitelist.filter((w) => w.name.toLowerCase() !== name.toLowerCase()), { uuid: playerUuid, name }];
        try {
            await saveFileContents(uuid, '/whitelist.json', JSON.stringify(next, null, 2));
            setWhitelist(next);
            setNewName('');
            onBanner({ kind: 'ok', text: `Saved ${name} to /whitelist.json.` });
        } catch (err) {
            onBanner({ kind: 'err', text: httpErrorToHuman(err) });
        }
    };

    const removeWhitelistEntry = async (entry: WhitelistEntry) => {
        if (isOnline && canConsole && allowCommands) {
            await sendCommand(`whitelist remove ${entry.name}`);
        }
        const next = whitelist.filter((w) => w.name.toLowerCase() !== entry.name.toLowerCase());
        try {
            await saveFileContents(uuid, '/whitelist.json', JSON.stringify(next, null, 2));
            setWhitelist(next);
            onBanner({ kind: 'ok', text: `Removed ${entry.name} from whitelist.` });
        } catch (err) {
            onBanner({ kind: 'err', text: httpErrorToHuman(err) });
        }
    };

    const addOpEntry = async (e: React.FormEvent) => {
        e.preventDefault();
        const name = newName.trim();
        if (!name) return;
        if (isOnline && canConsole && allowCommands) {
            const ok = await sendCommand(`op ${name}`, `Granted OP to ${name}.`);
            if (ok) {
                setNewName('');
                setTimeout(loadAllFiles, 700);
                return;
            }
        }
        const playerUuid = await resolveUuidFallback(name);
        const next = [
            ...ops.filter((o) => o.name.toLowerCase() !== name.toLowerCase()),
            { uuid: playerUuid, name, level: newOpLevel, bypassesPlayerLimit: false },
        ];
        try {
            await saveFileContents(uuid, '/ops.json', JSON.stringify(next, null, 2));
            setOps(next);
            setNewName('');
            onBanner({ kind: 'ok', text: `Saved ${name} to /ops.json (level ${newOpLevel}).` });
        } catch (err) {
            onBanner({ kind: 'err', text: httpErrorToHuman(err) });
        }
    };

    const removeOpEntry = async (entry: OpEntry) => {
        if (isOnline && canConsole && allowCommands) {
            await sendCommand(`deop ${entry.name}`);
        }
        const next = ops.filter((o) => o.name.toLowerCase() !== entry.name.toLowerCase());
        try {
            await saveFileContents(uuid, '/ops.json', JSON.stringify(next, null, 2));
            setOps(next);
            onBanner({ kind: 'ok', text: `Removed OP from ${entry.name}.` });
        } catch (err) {
            onBanner({ kind: 'err', text: httpErrorToHuman(err) });
        }
    };

    const addBanEntry = async (e: React.FormEvent) => {
        e.preventDefault();
        const name = newName.trim();
        if (!name) return;
        const reason = newBanReason.trim() || 'Banned by an operator.';
        if (isOnline && canConsole && allowCommands) {
            const ok = await sendCommand(`ban ${name} ${reason}`, `Banned ${name}.`);
            if (ok) {
                setNewName('');
                setTimeout(loadAllFiles, 700);
                return;
            }
        }
        const playerUuid = await resolveUuidFallback(name);
        const next = [
            ...banned.filter((b) => b.name.toLowerCase() !== name.toLowerCase()),
            {
                uuid: playerUuid,
                name,
                created: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' +0000',
                source: 'ThunderCloud Panel',
                expires: 'forever',
                reason,
            },
        ];
        try {
            await saveFileContents(uuid, '/banned-players.json', JSON.stringify(next, null, 2));
            setBanned(next);
            setNewName('');
            onBanner({ kind: 'ok', text: `Saved ban for ${name}.` });
        } catch (err) {
            onBanner({ kind: 'err', text: httpErrorToHuman(err) });
        }
    };

    const pardonPlayer = async (entry: BanEntry) => {
        if (isOnline && canConsole && allowCommands) {
            await sendCommand(`pardon ${entry.name}`);
        }
        const next = banned.filter((b) => b.name.toLowerCase() !== entry.name.toLowerCase());
        try {
            await saveFileContents(uuid, '/banned-players.json', JSON.stringify(next, null, 2));
            setBanned(next);
            onBanner({ kind: 'ok', text: `Unbanned ${entry.name}.` });
        } catch (err) {
            onBanner({ kind: 'err', text: httpErrorToHuman(err) });
        }
    };

    const addBanIpEntry = async (e: React.FormEvent) => {
        e.preventDefault();
        const ipVal = newBanIp.trim();
        if (!ipVal) return;
        const reason = newBanReason.trim() || 'Banned by an operator.';
        if (isOnline && canConsole && allowCommands) {
            const ok = await sendCommand(`ban-ip ${ipVal} ${reason}`, `Banned IP ${ipVal}.`);
            if (ok) {
                setNewBanIp('');
                setTimeout(loadAllFiles, 700);
                return;
            }
        }
        const next = [
            ...bannedIps.filter((b) => b.ip !== ipVal),
            {
                ip: ipVal,
                created: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' +0000',
                source: 'ThunderCloud Panel',
                expires: 'forever',
                reason,
            },
        ];
        try {
            await saveFileContents(uuid, '/banned-ips.json', JSON.stringify(next, null, 2));
            setBannedIps(next);
            setNewBanIp('');
            onBanner({ kind: 'ok', text: `Saved IP ban for ${ipVal}.` });
        } catch (err) {
            onBanner({ kind: 'err', text: httpErrorToHuman(err) });
        }
    };

    const pardonIp = async (entry: BanIpEntry) => {
        if (isOnline && canConsole && allowCommands) {
            await sendCommand(`pardon-ip ${entry.ip}`);
        }
        const next = bannedIps.filter((b) => b.ip !== entry.ip);
        try {
            await saveFileContents(uuid, '/banned-ips.json', JSON.stringify(next, null, 2));
            setBannedIps(next);
            onBanner({ kind: 'ok', text: `Unbanned IP ${entry.ip}.` });
        } catch (err) {
            onBanner({ kind: 'err', text: httpErrorToHuman(err) });
        }
    };

    const q = search.trim().toLowerCase();

    return (
        <div style={{ display: 'grid', gap: '16px' }}>
            {/* Top summary & sub-tabs */}
            <div className={'hp-card'} style={{ padding: '16px 18px', display: 'grid', gap: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <span className={'hp-icon-box hp-icon-box--sm'}>
                            <UsersOutlineIcon size={15} />
                        </span>
                        <div>
                            <div style={{ fontSize: '16px', fontWeight: 700, color: '#fff' }}>Player Manager</div>
                            <div style={{ fontSize: '12.5px', color: '#a1a1aa' }}>
                                Live actions, whitelist, OP, bans, and NBT inventory/health inspector
                                {onlineCap !== null ? ` • ${onlinePlayers.length}/${onlineCap} online` : ''}
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {isOnline && canConsole && allowCommands && (
                            <button
                                type={'button'}
                                className={'hp-btn-primary'}
                                disabled={busyCmd}
                                onClick={() => sendCommand('list', 'Sent "list" to console — player list updates when server responds.')}
                            >
                                Refresh Online
                            </button>
                        )}
                        <button type={'button'} className={'hp-btn-dark'} disabled={loading} onClick={loadAllFiles}>
                            {loading ? 'Loading...' : 'Reload Files'}
                        </button>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap', alignItems: 'center' }}>
                    {(
                        [
                            ['online', `Players & Actions (${allKnownPlayers.length})`],
                            ['whitelist', `Whitelist (${whitelist.length})`],
                            ['ops', `Operators (${ops.length})`],
                            ['banned', `Banned (${banned.length})`],
                            ['banned-ips', `Banned IPs (${bannedIps.length})`],
                            ['data', `Inventory & NBT (${datUuids.length})`],
                        ] as [SubTab, string][]
                    ).map(([id, label]) => (
                        <button
                            key={id}
                            type={'button'}
                            className={subTab === id ? 'hp-btn-primary' : 'hp-btn-dark'}
                            style={{ padding: '7px 13px', fontSize: '12.5px' }}
                            onClick={() => setSubTab(id)}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            {/* ONLINE / KNOWN PLAYERS & QUICK ACTIONS */}
            {subTab === 'online' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px' }}>
                    {/* Left: Player Picker */}
                    <div className={'hp-card'} style={{ padding: '18px', display: 'grid', gap: '12px', alignContent: 'start' }}>
                        <div style={{ position: 'relative' }}>
                            <SearchOutlineIcon
                                size={14}
                                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#71717a' }}
                            />
                            <input
                                type={'text'}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={'Filter known players...'}
                                style={{ width: '100%', height: '38px', padding: '0 12px 0 34px', fontSize: '13px' }}
                            />
                        </div>

                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input
                                type={'text'}
                                value={manualName}
                                onChange={(e) => {
                                    setManualName(e.target.value);
                                    setSelectedPlayer('');
                                }}
                                placeholder={'Or type any username...'}
                                style={{ flex: 1, height: '38px', padding: '0 12px', fontSize: '13px' }}
                            />
                        </div>

                        <div style={{ display: 'grid', gap: '7px', maxHeight: '360px', overflowY: 'auto' }}>
                            {allKnownPlayers.filter((n) => !q || n.toLowerCase().includes(q)).length === 0 ? (
                                <div style={{ fontSize: '13px', color: '#a1a1aa', padding: '16px', textAlign: 'center' }}>
                                    No saved players found yet. Type a username above or click <strong>Refresh Online</strong> while running.
                                </div>
                            ) : (
                                allKnownPlayers
                                    .filter((n) => !q || n.toLowerCase().includes(q))
                                    .map((name) => {
                                        const isOn = onlinePlayers.some((p) => p.toLowerCase() === name.toLowerCase());
                                        const isOp = ops.some((o) => o.name.toLowerCase() === name.toLowerCase());
                                        const active = activeTarget.toLowerCase() === name.toLowerCase();
                                        return (
                                            <button
                                                key={name}
                                                type={'button'}
                                                onClick={() => {
                                                    setSelectedPlayer(name);
                                                    setManualName('');
                                                }}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    gap: '10px',
                                                    padding: '9px 12px',
                                                    borderRadius: '10px',
                                                    border: active
                                                        ? '1px solid rgba(var(--hp-primary-rgb), 0.78)'
                                                        : '1px solid rgba(255,255,255,0.07)',
                                                    background: active
                                                        ? 'rgba(var(--hp-primary-rgb), 0.14)'
                                                        : 'rgba(12,10,9,0.75)',
                                                    cursor: 'pointer',
                                                    textAlign: 'left',
                                                }}
                                            >
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                                                    <PlayerAvatar name={name} showAvatars={showAvatars} size={32} />
                                                    <div style={{ minWidth: 0 }}>
                                                        <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                            {name}
                                                        </div>
                                                        <div style={{ fontSize: '11.5px', color: '#a1a1aa' }}>
                                                            {isOn ? 'Online' : 'Offline / Cached'}
                                                            {isOp ? ' • OP' : ''}
                                                        </div>
                                                    </div>
                                                </div>
                                                <span className={isOn ? 'hp-dot-online' : 'hp-dot-offline'} />
                                            </button>
                                        );
                                    })
                            )}
                        </div>
                    </div>

                    {/* Right: Actions Panel */}
                    <div className={'hp-card'} style={{ padding: '18px', display: 'grid', gap: '14px', alignContent: 'start' }}>
                        {!activeTarget ? (
                            <div style={{ padding: '32px 16px', textAlign: 'center', color: '#a1a1aa', fontSize: '13.5px' }}>
                                Select a player or enter a username to edit gamemode, health, inventory, OP, whitelist, or moderation.
                            </div>
                        ) : (
                            <>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <PlayerAvatar name={activeTarget} showAvatars={showAvatars} size={42} />
                                        <div>
                                            <div style={{ fontSize: '17px', fontWeight: 700, color: '#fff' }}>{activeTarget}</div>
                                            <div style={{ fontSize: '12px', color: isOnline ? '#4ade80' : '#f87171' }}>
                                                {isOnline ? 'Server Online — commands execute live' : 'Server Offline — start server for live commands'}
                                            </div>
                                        </div>
                                    </div>
                                    <button
                                        type={'button'}
                                        className={'hp-btn-dark'}
                                        onClick={() => {
                                            setSubTab('data');
                                            inspectPlayerData(activeTarget);
                                        }}
                                    >
                                        Inspect Inventory
                                    </button>
                                </div>

                                {/* Gamemode */}
                                <div>
                                    <div style={{ fontSize: '12px', fontWeight: 600, color: '#a1a1aa', marginBottom: '7px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                                        Gamemode
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '7px' }}>
                                        {(['survival', 'creative', 'adventure', 'spectator'] as const).map((gm) => (
                                            <button
                                                key={gm}
                                                type={'button'}
                                                className={'hp-btn-dark'}
                                                disabled={!isOnline || busyCmd}
                                                style={{ fontSize: '12px', padding: '7px 6px', textTransform: 'capitalize' }}
                                                onClick={() => sendCommand(`gamemode ${gm} ${activeTarget}`, `Set ${activeTarget} to ${gm}.`)}
                                            >
                                                {gm}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Health, Food, Moderation */}
                                <div>
                                    <div style={{ fontSize: '12px', fontWeight: 600, color: '#a1a1aa', marginBottom: '7px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                                        Health &amp; Quick Controls
                                    </div>
                                    <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
                                        <button
                                            type={'button'}
                                            className={'hp-btn-dark'}
                                            disabled={!isOnline || busyCmd}
                                            onClick={() => sendCommand(`effect give ${activeTarget} minecraft:instant_health 1 10 true`, `Healed ${activeTarget}.`)}
                                        >
                                            Heal
                                        </button>
                                        <button
                                            type={'button'}
                                            className={'hp-btn-dark'}
                                            disabled={!isOnline || busyCmd}
                                            onClick={() => sendCommand(`effect give ${activeTarget} minecraft:saturation 1 10 true`, `Fed ${activeTarget}.`)}
                                        >
                                            Feed
                                        </button>
                                        <button
                                            type={'button'}
                                            className={'hp-btn-dark'}
                                            disabled={!isOnline || busyCmd}
                                            onClick={() => sendCommand(`op ${activeTarget}`, `OP'd ${activeTarget}.`).then(() => setTimeout(loadAllFiles, 600))}
                                        >
                                            <ShieldOutlineIcon size={13} /> OP
                                        </button>
                                        <button
                                            type={'button'}
                                            className={'hp-btn-dark'}
                                            disabled={!isOnline || busyCmd}
                                            onClick={() => sendCommand(`deop ${activeTarget}`, `De-OP'd ${activeTarget}.`).then(() => setTimeout(loadAllFiles, 600))}
                                        >
                                            De-OP
                                        </button>
                                        <button
                                            type={'button'}
                                            className={'hp-btn-dark'}
                                            disabled={!isOnline || busyCmd}
                                            onClick={() => sendCommand(`whitelist add ${activeTarget}`, `Whitelisted ${activeTarget}.`).then(() => setTimeout(loadAllFiles, 600))}
                                        >
                                            + Whitelist
                                        </button>
                                        <button
                                            type={'button'}
                                            className={'hp-btn-danger'}
                                            disabled={!isOnline || busyCmd}
                                            onClick={() => sendCommand(`clear ${activeTarget}`, `Cleared inventory for ${activeTarget}.`)}
                                        >
                                            Clear Inv
                                        </button>
                                        <button
                                            type={'button'}
                                            className={'hp-btn-danger'}
                                            disabled={!isOnline || busyCmd}
                                            onClick={() => sendCommand(`kill ${activeTarget}`, `Killed ${activeTarget}.`)}
                                        >
                                            Kill
                                        </button>
                                    </div>
                                </div>

                                {/* Kick / Ban */}
                                <div style={{ display: 'grid', gap: '8px' }}>
                                    <input
                                        type={'text'}
                                        value={reasonInput}
                                        onChange={(e) => setReasonInput(e.target.value)}
                                        placeholder={'Reason (optional for kick / ban)...'}
                                        style={{ width: '100%', height: '38px', padding: '0 12px', fontSize: '13px' }}
                                    />
                                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                        <button
                                            type={'button'}
                                            className={'hp-btn-dark'}
                                            disabled={!isOnline || busyCmd}
                                            onClick={() =>
                                                sendCommand(
                                                    `kick ${activeTarget}${reasonInput.trim() ? ` ${reasonInput.trim()}` : ''}`,
                                                    `Kicked ${activeTarget}.`
                                                )
                                            }
                                        >
                                            Kick
                                        </button>
                                        <button
                                            type={'button'}
                                            className={'hp-btn-danger'}
                                            disabled={!isOnline || busyCmd}
                                            onClick={() =>
                                                sendCommand(
                                                    `ban ${activeTarget}${reasonInput.trim() ? ` ${reasonInput.trim()}` : ''}`,
                                                    `Banned ${activeTarget}.`
                                                ).then(() => setTimeout(loadAllFiles, 600))
                                            }
                                        >
                                            Ban
                                        </button>
                                        <button
                                            type={'button'}
                                            className={'hp-btn-dark'}
                                            disabled={!isOnline || busyCmd}
                                            onClick={() =>
                                                sendCommand(`pardon ${activeTarget}`, `Unbanned ${activeTarget}.`).then(() =>
                                                    setTimeout(loadAllFiles, 600)
                                                )
                                            }
                                        >
                                            Pardon
                                        </button>
                                    </div>
                                </div>

                                {/* Give Item & XP */}
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 84px auto', gap: '8px' }}>
                                    <input
                                        type={'text'}
                                        value={giveItem}
                                        onChange={(e) => setGiveItem(e.target.value)}
                                        placeholder={'minecraft:diamond'}
                                        style={{ height: '38px', padding: '0 12px', fontSize: '13px' }}
                                    />
                                    <input
                                        type={'number'}
                                        min={1}
                                        max={2304}
                                        value={giveCount}
                                        onChange={(e) => setGiveCount(Number(e.target.value) || 1)}
                                        style={{ height: '38px', padding: '0 10px', fontSize: '13px' }}
                                    />
                                    <button
                                        type={'button'}
                                        className={'hp-btn-primary'}
                                        disabled={!isOnline || busyCmd}
                                        onClick={() =>
                                            sendCommand(
                                                `give ${activeTarget} ${giveItem.trim()} ${Math.max(1, giveCount)}`,
                                                `Gave ${giveCount}x ${giveItem.trim()} to ${activeTarget}.`
                                            )
                                        }
                                    >
                                        Give
                                    </button>
                                </div>

                                {/* Teleport / XP / Message */}
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px' }}>
                                    <input
                                        type={'text'}
                                        value={tpTarget}
                                        onChange={(e) => setTpTarget(e.target.value)}
                                        placeholder={'Teleport target (player or X Y Z)'}
                                        style={{ height: '38px', padding: '0 12px', fontSize: '13px' }}
                                    />
                                    <button
                                        type={'button'}
                                        className={'hp-btn-dark'}
                                        disabled={!isOnline || busyCmd || !tpTarget.trim()}
                                        onClick={() => sendCommand(`tp ${activeTarget} ${tpTarget.trim()}`, `Teleported ${activeTarget}.`)}
                                    >
                                        TP
                                    </button>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 84px auto', gap: '8px' }}>
                                    <input
                                        type={'text'}
                                        value={msgText}
                                        onChange={(e) => setMsgText(e.target.value)}
                                        placeholder={'Private message (/msg)...'}
                                        style={{ height: '38px', padding: '0 12px', fontSize: '13px' }}
                                    />
                                    <input
                                        type={'number'}
                                        value={xpAmount}
                                        onChange={(e) => setXpAmount(Number(e.target.value) || 0)}
                                        title={'XP levels to add'}
                                        style={{ height: '38px', padding: '0 10px', fontSize: '13px' }}
                                    />
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                        <button
                                            type={'button'}
                                            className={'hp-btn-dark'}
                                            disabled={!isOnline || busyCmd || !msgText.trim()}
                                            onClick={() =>
                                                sendCommand(`msg ${activeTarget} ${msgText.trim()}`, `Sent message to ${activeTarget}.`).then(
                                                    (ok) => ok && setMsgText('')
                                                )
                                            }
                                        >
                                            Msg
                                        </button>
                                        <button
                                            type={'button'}
                                            className={'hp-btn-dark'}
                                            disabled={!isOnline || busyCmd}
                                            onClick={() => sendCommand(`xp add ${activeTarget} ${xpAmount} levels`, `Updated XP for ${activeTarget}.`)}
                                        >
                                            +XP
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* WHITELIST */}
            {subTab === 'whitelist' && (
                <div className={'hp-card'} style={{ padding: '18px', display: 'grid', gap: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                        <form onSubmit={addWhitelistEntry} style={{ display: 'flex', gap: '8px', flex: '1 1 280px' }}>
                            <input
                                type={'text'}
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                placeholder={'Username to whitelist...'}
                                style={{ flex: 1, height: '40px', padding: '0 12px', fontSize: '13.5px' }}
                            />
                            <button type={'submit'} className={'hp-btn-primary'}>Add</button>
                        </form>
                        {isOnline && (
                            <div style={{ display: 'flex', gap: '7px' }}>
                                <button type={'button'} className={'hp-btn-dark'} onClick={() => sendCommand('whitelist on', 'Whitelist turned ON.')}>Whitelist On</button>
                                <button type={'button'} className={'hp-btn-dark'} onClick={() => sendCommand('whitelist off', 'Whitelist turned OFF.')}>Whitelist Off</button>
                                <button type={'button'} className={'hp-btn-dark'} onClick={() => sendCommand('whitelist reload', 'Whitelist reloaded.')}>Reload</button>
                            </div>
                        )}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '10px' }}>
                        {whitelist.length === 0 ? (
                            <div style={{ color: '#a1a1aa', fontSize: '13.5px' }}>Whitelist is currently empty.</div>
                        ) : (
                            whitelist.map((entry) => (
                                <div key={`${entry.uuid}-${entry.name}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '10px 12px', borderRadius: '10px', background: 'rgba(12,10,9,0.78)', border: '1px solid rgba(255,255,255,0.07)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
                                        <PlayerAvatar name={entry.name} showAvatars={showAvatars} size={30} />
                                        <div style={{ minWidth: 0 }}>
                                            <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.name}</div>
                                            <div style={{ fontSize: '10.5px', color: '#71717a', fontFamily: 'monospace' }}>{entry.uuid.slice(0, 8)}...</div>
                                        </div>
                                    </div>
                                    <button type={'button'} className={'hp-btn-danger'} style={{ padding: '6px 9px' }} onClick={() => removeWhitelistEntry(entry)}>
                                        <TrashOutlineIcon size={13} />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {/* OPERATORS */}
            {subTab === 'ops' && (
                <div className={'hp-card'} style={{ padding: '18px', display: 'grid', gap: '14px' }}>
                    <form onSubmit={addOpEntry} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <input
                            type={'text'}
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder={'Username to grant OP...'}
                            style={{ flex: '1 1 220px', height: '40px', padding: '0 12px', fontSize: '13.5px' }}
                        />
                        <select value={newOpLevel} onChange={(e) => setNewOpLevel(Number(e.target.value))} style={{ height: '40px', padding: '0 12px', fontSize: '13px' }}>
                            <option value={1}>Level 1 (Bypass Spawn)</option>
                            <option value={2}>Level 2 (Commands)</option>
                            <option value={3}>Level 3 (Moderation)</option>
                            <option value={4}>Level 4 (Full Admin)</option>
                        </select>
                        <button type={'submit'} className={'hp-btn-primary'}>Add OP</button>
                    </form>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '10px' }}>
                        {ops.length === 0 ? (
                            <div style={{ color: '#a1a1aa', fontSize: '13.5px' }}>No operators listed in /ops.json.</div>
                        ) : (
                            ops.map((entry) => (
                                <div key={`${entry.uuid}-${entry.name}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '10px 12px', borderRadius: '10px', background: 'rgba(12,10,9,0.78)', border: '1px solid rgba(255,255,255,0.07)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
                                        <PlayerAvatar name={entry.name} showAvatars={showAvatars} size={30} />
                                        <div style={{ minWidth: 0 }}>
                                            <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#fff' }}>{entry.name}</div>
                                            <div style={{ fontSize: '11.5px', color: 'var(--hp-primary)' }}>OP Level {entry.level}</div>
                                        </div>
                                    </div>
                                    <button type={'button'} className={'hp-btn-danger'} style={{ padding: '6px 9px' }} onClick={() => removeOpEntry(entry)}>
                                        <TrashOutlineIcon size={13} />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {/* BANNED PLAYERS */}
            {subTab === 'banned' && (
                <div className={'hp-card'} style={{ padding: '18px', display: 'grid', gap: '14px' }}>
                    <form onSubmit={addBanEntry} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <input
                            type={'text'}
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder={'Username to ban...'}
                            style={{ flex: '1 1 180px', height: '40px', padding: '0 12px', fontSize: '13.5px' }}
                        />
                        <input
                            type={'text'}
                            value={newBanReason}
                            onChange={(e) => setNewBanReason(e.target.value)}
                            placeholder={'Ban reason...'}
                            style={{ flex: '2 1 240px', height: '40px', padding: '0 12px', fontSize: '13.5px' }}
                        />
                        <button type={'submit'} className={'hp-btn-danger'}>Ban Player</button>
                    </form>
                    <div style={{ display: 'grid', gap: '8px' }}>
                        {banned.length === 0 ? (
                            <div style={{ color: '#a1a1aa', fontSize: '13.5px' }}>No banned players.</div>
                        ) : (
                            banned.map((entry) => (
                                <div key={`${entry.uuid}-${entry.name}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '11px 14px', borderRadius: '10px', background: 'rgba(12,10,9,0.78)', border: '1px solid rgba(255,255,255,0.07)', flexWrap: 'wrap' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <PlayerAvatar name={entry.name} showAvatars={showAvatars} size={32} />
                                        <div>
                                            <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#fff' }}>{entry.name}</div>
                                            <div style={{ fontSize: '12px', color: '#a1a1aa' }}>{entry.reason || 'No reason'} • {entry.expires}</div>
                                        </div>
                                    </div>
                                    <button type={'button'} className={'hp-btn-dark'} onClick={() => pardonPlayer(entry)}>Unban</button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {/* BANNED IPS */}
            {subTab === 'banned-ips' && (
                <div className={'hp-card'} style={{ padding: '18px', display: 'grid', gap: '14px' }}>
                    <form onSubmit={addBanIpEntry} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <input
                            type={'text'}
                            value={newBanIp}
                            onChange={(e) => setNewBanIp(e.target.value)}
                            placeholder={'IP address (e.g. 1.2.3.4)'}
                            style={{ flex: '1 1 180px', height: '40px', padding: '0 12px', fontSize: '13.5px', fontFamily: 'monospace' }}
                        />
                        <input
                            type={'text'}
                            value={newBanReason}
                            onChange={(e) => setNewBanReason(e.target.value)}
                            placeholder={'Ban reason...'}
                            style={{ flex: '2 1 240px', height: '40px', padding: '0 12px', fontSize: '13.5px' }}
                        />
                        <button type={'submit'} className={'hp-btn-danger'}>Ban IP</button>
                    </form>
                    <div style={{ display: 'grid', gap: '8px' }}>
                        {bannedIps.length === 0 ? (
                            <div style={{ color: '#a1a1aa', fontSize: '13.5px' }}>No banned IP addresses.</div>
                        ) : (
                            bannedIps.map((entry) => (
                                <div key={entry.ip} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '11px 14px', borderRadius: '10px', background: 'rgba(12,10,9,0.78)', border: '1px solid rgba(255,255,255,0.07)', flexWrap: 'wrap' }}>
                                    <div>
                                        <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#fff', fontFamily: 'monospace' }}>{entry.ip}</div>
                                        <div style={{ fontSize: '12px', color: '#a1a1aa' }}>{entry.reason || 'No reason'} • {entry.expires}</div>
                                    </div>
                                    <button type={'button'} className={'hp-btn-dark'} onClick={() => pardonIp(entry)}>Unban IP</button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {/* INVENTORY & NBT INSPECTOR */}
            {subTab === 'data' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px' }}>
                    <div className={'hp-card'} style={{ padding: '18px', display: 'grid', gap: '10px', alignContent: 'start' }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>
                            Saved Player Files (/{worldName}/playerdata)
                        </div>
                        <div style={{ display: 'grid', gap: '7px', maxHeight: '420px', overflowY: 'auto' }}>
                            {datUuids.length === 0 ? (
                                <div style={{ color: '#a1a1aa', fontSize: '13px', padding: '12px 0' }}>
                                    No `.dat` files found in <code>/{worldName}/playerdata</code>.
                                </div>
                            ) : (
                                datUuids.map((id) => {
                                    const label = nameByUuid.get(id.toLowerCase()) || id.slice(0, 13) + '...';
                                    const active = nbtUuid.toLowerCase() === id.toLowerCase();
                                    return (
                                        <button
                                            key={id}
                                            type={'button'}
                                            onClick={() => inspectPlayerData(id)}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '10px',
                                                padding: '9px 12px',
                                                borderRadius: '10px',
                                                border: active ? '1px solid rgba(var(--hp-primary-rgb),0.75)' : '1px solid rgba(255,255,255,0.07)',
                                                background: active ? 'rgba(var(--hp-primary-rgb),0.14)' : 'rgba(12,10,9,0.75)',
                                                cursor: 'pointer',
                                                textAlign: 'left',
                                            }}
                                        >
                                            <PlayerAvatar name={label} showAvatars={showAvatars} size={30} />
                                            <div style={{ minWidth: 0 }}>
                                                <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</div>
                                                <div style={{ fontSize: '10.5px', color: '#71717a', fontFamily: 'monospace' }}>{id}</div>
                                            </div>
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    <div className={'hp-card'} style={{ padding: '18px', display: 'grid', gap: '14px', alignContent: 'start' }}>
                        {nbtLoading ? (
                            <div style={{ color: '#a1a1aa', padding: '24px', textAlign: 'center' }}>Reading &amp; decompressing playerdata NBT...</div>
                        ) : nbtError ? (
                            <div style={{ color: '#fca5a5', fontSize: '13px', padding: '12px', borderRadius: '9px', background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.4)' }}>
                                {nbtError}
                            </div>
                        ) : !nbtData ? (
                            <div style={{ color: '#a1a1aa', fontSize: '13.5px', padding: '24px', textAlign: 'center' }}>
                                Pick a player `.dat` file on the left to inspect health, hunger, gamemode, XP, coordinates, and inventory.
                            </div>
                        ) : (
                            <>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                                    <div style={{ fontSize: '16px', fontWeight: 700, color: '#fff' }}>
                                        {nameByUuid.get(nbtUuid.toLowerCase()) || nbtUuid.slice(0, 8)}
                                    </div>
                                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                        <span className={'hp-chip'}>{nbtData.gameModeLabel}</span>
                                        <span className={'hp-chip'}>{nbtData.dimension}</span>
                                        <span className={'hp-chip'}>XP Lv {nbtData.xpLevel}</span>
                                    </div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px' }}>
                                    <div style={{ padding: '10px 12px', borderRadius: '10px', background: 'rgba(12,10,9,0.8)', border: '1px solid rgba(255,255,255,0.06)' }}>
                                        <div style={{ fontSize: '11.5px', color: '#a1a1aa', marginBottom: '4px' }}>Health</div>
                                        <div style={{ fontSize: '15px', fontWeight: 700, color: '#f87171' }}>{nbtData.health} / 20</div>
                                        <div className={'hp-bar-track'} style={{ marginTop: '5px' }}>
                                            <div className={'hp-bar-fill hp-bar-fill--danger'} style={{ width: `${Math.min(100, (nbtData.health / 20) * 100)}%` }} />
                                        </div>
                                    </div>
                                    <div style={{ padding: '10px 12px', borderRadius: '10px', background: 'rgba(12,10,9,0.8)', border: '1px solid rgba(255,255,255,0.06)' }}>
                                        <div style={{ fontSize: '11.5px', color: '#a1a1aa', marginBottom: '4px' }}>Hunger</div>
                                        <div style={{ fontSize: '15px', fontWeight: 700, color: '#fbbf24' }}>{nbtData.foodLevel} / 20</div>
                                        <div className={'hp-bar-track'} style={{ marginTop: '5px' }}>
                                            <div className={'hp-bar-fill hp-bar-fill--warn'} style={{ width: `${Math.min(100, (nbtData.foodLevel / 20) * 100)}%` }} />
                                        </div>
                                    </div>
                                </div>

                                {nbtData.pos && (
                                    <div style={{ fontSize: '12.5px', color: '#e4e4e7', padding: '8px 12px', borderRadius: '8px', background: 'rgba(12,10,9,0.72)', border: '1px solid rgba(255,255,255,0.06)', fontFamily: 'monospace' }}>
                                        Position: X {nbtData.pos[0]} &nbsp; Y {nbtData.pos[1]} &nbsp; Z {nbtData.pos[2]}
                                    </div>
                                )}

                                <div>
                                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#a1a1aa', marginBottom: '7px', textTransform: 'uppercase' }}>
                                        Inventory ({nbtData.inventory.length} slots)
                                    </div>
                                    {nbtData.inventory.length === 0 ? (
                                        <div style={{ fontSize: '12.5px', color: '#71717a' }}>Inventory is empty.</div>
                                    ) : (
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '7px' }}>
                                            {nbtData.inventory.map((it) => (
                                                <div key={`${it.slot}-${it.id}`} style={{ padding: '8px 10px', borderRadius: '8px', background: 'rgba(12,10,9,0.82)', border: '1px solid rgba(255,255,255,0.07)' }}>
                                                    <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                        {it.customName || prettifyItemId(it.id)}
                                                    </div>
                                                    <div style={{ fontSize: '11px', color: '#a1a1aa' }}>
                                                        Slot {it.slot} • x{it.count}{it.enchantCount > 0 ? ` • ${it.enchantCount} ench` : ''}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {(nbtData.armor.length > 0 || nbtData.offhand) && (
                                    <div>
                                        <div style={{ fontSize: '12px', fontWeight: 700, color: '#a1a1aa', marginBottom: '7px', textTransform: 'uppercase' }}>
                                            Armor &amp; Offhand
                                        </div>
                                        <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
                                            {nbtData.armor.map((it) => (
                                                <span key={it.slot} className={'hp-chip'}>
                                                    {it.customName || prettifyItemId(it.id)}
                                                </span>
                                            ))}
                                            {nbtData.offhand && (
                                                <span className={'hp-chip'}>
                                                    Offhand: {prettifyItemId(nbtData.offhand.id)} x{nbtData.offhand.count}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {nbtData.enderItems.length > 0 && (
                                    <div>
                                        <div style={{ fontSize: '12px', fontWeight: 700, color: '#a1a1aa', marginBottom: '7px', textTransform: 'uppercase' }}>
                                            Ender Chest ({nbtData.enderItems.length})
                                        </div>
                                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                            {nbtData.enderItems.map((it) => (
                                                <span key={`${it.slot}-${it.id}`} className={'hp-chip'}>
                                                    {prettifyItemId(it.id)} x{it.count}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
