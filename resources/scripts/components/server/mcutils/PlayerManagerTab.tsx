import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ServerContext } from '@/state/server';
import { SocketEvent } from '@/components/server/events';
import useWebsocketEvent from '@/plugins/useWebsocketEvent';
import http, { httpErrorToHuman } from '@/api/http';
import { getAddonConfig, useHyperPrefs } from '@/lib/thundercloud';
import {
    PlayOutlineIcon,
    RotateCwOutlineIcon,
    SearchOutlineIcon,
    ShieldOutlineIcon,
    TrashOutlineIcon,
    UserOutlineIcon,
    UsersOutlineIcon,
} from '@/components/elements/HyperIcons';

export interface PlayerRecord {
    uuid: string;
    name: string;
    isOp: boolean;
    opLevel: number;
    isWhitelisted: boolean;
    isBanned: boolean;
    banReason: string;
    hasPlayerData: boolean;
    expiresOn: string;
}

interface BannedIpEntry {
    ip: string;
    reason?: string;
    created?: string;
    source?: string;
}

interface PlayerNbtItem {
    slot: number;
    id: string;
    fullId: string;
    count: number;
    name?: string;
}

interface PlayerNbtDetails {
    uuid: string;
    world: string;
    nbt: {
        health: number;
        foodLevel: number;
        foodSaturation: number;
        xpLevel: number;
        xpProgress: number;
        gameMode: number;
        gameModeName: string;
        dimension: string;
        pos: { x: number; y: number; z: number };
        selectedSlot: number;
        inventory: PlayerNbtItem[];
        enderChest: PlayerNbtItem[];
    } | null;
    nbtError?: string | null;
    stats: {
        playMinutes: number;
        deaths: number;
        mobKills: number;
        playerKills: number;
        jumps: number;
        walkMeters: number;
    } | null;
}

type PlayerSubTab = 'all' | 'online' | 'ops' | 'whitelist' | 'banned' | 'banned-ips';

function formatItemLabel(id: string): string {
    return id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function PlayerAvatar({ name, size = 36 }: { name: string; size?: number }) {
    const [err, setErr] = useState(false);
    const validMc = /^[A-Za-z0-9_]{1,16}$/.test(name);
    if (!validMc || err) {
        return (
            <span
                style={{
                    width: `${size}px`,
                    height: `${size}px`,
                    borderRadius: '8px',
                    backgroundColor: 'rgba(var(--hp-primary-rgb), 0.18)',
                    border: '1px solid rgba(var(--hp-primary-rgb), 0.42)',
                    color: '#fff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: `${Math.round(size * 0.42)}px`,
                    flexShrink: 0,
                }}
            >
                {(name || '?').charAt(0).toUpperCase()}
            </span>
        );
    }

    return (
        <img
            src={`https://mc-heads.net/avatar/${encodeURIComponent(name)}/${size}`}
            alt={name}
            width={size}
            height={size}
            loading={'lazy'}
            decoding={'async'}
            onError={() => setErr(true)}
            style={{
                width: `${size}px`,
                height: `${size}px`,
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.14)',
                flexShrink: 0,
                objectFit: 'cover',
            }}
        />
    );
}

export default function PlayerManagerTab({
    onBanner,
}: {
    onBanner: (b: { kind: 'ok' | 'err'; text: string } | null) => void;
}) {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const status = ServerContext.useStoreState((state) => state.status.value);
    const { connected, instance } = ServerContext.useStoreState((state) => state.socket);
    const [prefs] = useHyperPrefs();
    const pmCfg = getAddonConfig<{ allowInventoryView?: boolean; allowModeration?: boolean; defaultWorld?: string }>(
        prefs,
        'player-manager'
    );
    const allowInventoryView = pmCfg.allowInventoryView !== false;
    const allowModeration = pmCfg.allowModeration !== false;

    const isRunning = status === 'running';

    const [loading, setLoading] = useState(false);
    const [world, setWorld] = useState(pmCfg.defaultWorld || 'world');
    const [players, setPlayers] = useState<PlayerRecord[]>([]);
    const [bannedIps, setBannedIps] = useState<BannedIpEntry[]>([]);
    const [onlineNames, setOnlineNames] = useState<string[]>([]);
    const [maxOnline, setMaxOnline] = useState<number | null>(null);
    const [subTab, setSubTab] = useState<PlayerSubTab>('all');
    const [search, setSearch] = useState('');

    const [selectedKey, setSelectedKey] = useState<string>('');
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [details, setDetails] = useState<PlayerNbtDetails | null>(null);
    const [actionBusy, setActionBusy] = useState(false);

    // Quick forms
    const [quickTarget, setQuickTarget] = useState('');
    const [quickReason, setQuickReason] = useState('');
    const [giveItem, setGiveItem] = useState('minecraft:diamond');
    const [giveCount, setGiveCount] = useState(1);
    const [tpCoords, setTpCoords] = useState({ x: '0', y: '80', z: '0' });
    const [actionReason, setActionReason] = useState('');

    const fetchOverview = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await http.get(`/api/client/servers/${uuid}/players`, {
                params: pmCfg.defaultWorld ? { world: pmCfg.defaultWorld } : undefined,
            });
            setWorld(data.world || 'world');
            setPlayers(Array.isArray(data.players) ? data.players : []);
            setBannedIps(Array.isArray(data.bannedIps) ? data.bannedIps : []);
        } catch (err) {
            onBanner({ kind: 'err', text: `Failed to load players: ${httpErrorToHuman(err)}` });
        } finally {
            setLoading(false);
        }
    }, [uuid, pmCfg.defaultWorld]);

    const requestOnlineList = useCallback(() => {
        if (connected && instance && isRunning) {
            instance.send('send command', 'list');
        }
    }, [connected, instance, isRunning]);

    useEffect(() => {
        fetchOverview();
    }, [fetchOverview]);

    useEffect(() => {
        if (connected && instance && isRunning) {
            requestOnlineList();
        }
    }, [connected, instance, isRunning]);

    useWebsocketEvent(SocketEvent.CONSOLE_OUTPUT, (rawLine: string) => {
        // eslint-disable-next-line no-control-regex
        const line = rawLine.replace(/\u001b\[[0-9;]*m/g, '').trim();
        const listMatch = line.match(/There are (\d+) (?:of a max(?:imum)? of|out of maximum) (\d+) players online:\s*(.*)$/i);
        if (listMatch) {
            setMaxOnline(Number(listMatch[2]) || null);
            const namesRaw = (listMatch[3] || '').trim();
            if (!namesRaw) {
                setOnlineNames([]);
            } else {
                const parsed = namesRaw
                    .split(',')
                    .map((n) => n.trim().replace(/^\[[^\]]+\]\s*/, ''))
                    .filter((n) => /^[A-Za-z0-9_]{1,16}$/.test(n));
                setOnlineNames(Array.from(new Set(parsed)));
            }
            return;
        }
        const joinMatch = line.match(/:\s*([A-Za-z0-9_]{1,16}) joined the game/i);
        if (joinMatch) {
            const p = joinMatch[1];
            setOnlineNames((prev) => (prev.some((x) => x.toLowerCase() === p.toLowerCase()) ? prev : [...prev, p]));
            return;
        }
        const leftMatch = line.match(/:\s*([A-Za-z0-9_]{1,16}) left the game/i);
        if (leftMatch) {
            const p = leftMatch[1].toLowerCase();
            setOnlineNames((prev) => prev.filter((x) => x.toLowerCase() !== p));
        }
    });

    const onlineSet = useMemo(() => new Set(onlineNames.map((n) => n.toLowerCase())), [onlineNames]);

    const mergedPlayers = useMemo(() => {
        const list = [...players];
        for (const onName of onlineNames) {
            if (!list.some((p) => p.name.toLowerCase() === onName.toLowerCase())) {
                list.unshift({
                    uuid: '',
                    name: onName,
                    isOp: false,
                    opLevel: 0,
                    isWhitelisted: false,
                    isBanned: false,
                    banReason: '',
                    hasPlayerData: false,
                    expiresOn: '',
                });
            }
        }
        return list.sort((a, b) => {
            const aOn = onlineSet.has(a.name.toLowerCase()) ? 1 : 0;
            const bOn = onlineSet.has(b.name.toLowerCase()) ? 1 : 0;
            if (aOn !== bOn) return bOn - aOn;
            if (a.isOp !== b.isOp) return Number(b.isOp) - Number(a.isOp);
            return a.name.localeCompare(b.name);
        });
    }, [players, onlineNames, onlineSet]);

    const filteredPlayers = useMemo(() => {
        const q = search.trim().toLowerCase();
        return mergedPlayers.filter((p) => {
            if (subTab === 'online' && !onlineSet.has(p.name.toLowerCase())) return false;
            if (subTab === 'ops' && !p.isOp) return false;
            if (subTab === 'whitelist' && !p.isWhitelisted) return false;
            if (subTab === 'banned' && !p.isBanned) return false;
            if (!q) return true;
            return p.name.toLowerCase().includes(q) || p.uuid.toLowerCase().includes(q);
        });
    }, [mergedPlayers, subTab, search, onlineSet]);

    const selectedPlayer = useMemo(
        () =>
            mergedPlayers.find((p) => (p.uuid ? p.uuid === selectedKey : `name:${p.name}` === selectedKey)) ||
            filteredPlayers[0] ||
            null,
        [mergedPlayers, filteredPlayers, selectedKey]
    );

    const loadPlayerNbt = useCallback(
        async (playerUuid: string) => {
            if (!allowInventoryView || !playerUuid) {
                setDetails(null);
                return;
            }
            setDetailsLoading(true);
            try {
                const { data } = await http.get(`/api/client/servers/${uuid}/players/${playerUuid}/nbt`, {
                    params: { world },
                });
                setDetails(data);
                if (data?.nbt?.pos) {
                    setTpCoords({
                        x: String(Math.round(data.nbt.pos.x)),
                        y: String(Math.round(data.nbt.pos.y)),
                        z: String(Math.round(data.nbt.pos.z)),
                    });
                }
            } catch {
                setDetails(null);
            } finally {
                setDetailsLoading(false);
            }
        },
        [uuid, world, allowInventoryView]
    );

    useEffect(() => {
        if (selectedPlayer?.uuid) {
            loadPlayerNbt(selectedPlayer.uuid);
        } else {
            setDetails(null);
        }
    }, [selectedPlayer?.uuid, loadPlayerNbt]);

    const runCommand = async (command: string, okText: string) => {
        if (!isRunning) {
            onBanner({ kind: 'err', text: 'Server must be online to run live player commands.' });
            return;
        }
        setActionBusy(true);
        onBanner(null);
        try {
            if (connected && instance) {
                instance.send('send command', command);
            } else {
                await http.post(`/api/client/servers/${uuid}/command`, { command });
            }
            onBanner({ kind: 'ok', text: okText });
        } catch (err) {
            onBanner({ kind: 'err', text: httpErrorToHuman(err) });
        } finally {
            setActionBusy(false);
        }
    };

    const updateList = async (
        list: 'whitelist' | 'ops' | 'banned-players' | 'banned-ips',
        action: 'add' | 'remove',
        target: string,
        reason?: string,
        playerUuid?: string
    ) => {
        const clean = target.trim();
        if (!clean) return;
        setActionBusy(true);
        onBanner(null);
        try {
            await http.post(`/api/client/servers/${uuid}/players/lists`, {
                list,
                action,
                target: clean,
                reason: reason?.trim() || undefined,
                uuid: playerUuid || undefined,
            });
            onBanner({ kind: 'ok', text: `Updated ${list}.json (${action}: ${clean}).` });
            await fetchOverview();
        } catch (err) {
            onBanner({ kind: 'err', text: httpErrorToHuman(err) });
        } finally {
            setActionBusy(false);
        }
    };

    const nbt = details?.nbt;
    const nbtInventory = nbt && Array.isArray(nbt.inventory) ? nbt.inventory : [];
    const nbtEnderChest = nbt && Array.isArray(nbt.enderChest) ? nbt.enderChest : [];
    const nbtGameModeName =
        typeof nbt?.gameModeName === 'string' && nbt.gameModeName.trim()
            ? nbt.gameModeName
            : ['Survival', 'Creative', 'Adventure', 'Spectator'][Number(nbt?.gameMode ?? 0)] || 'Survival';
    const nbtPos = nbt?.pos && typeof nbt.pos === 'object' ? nbt.pos : null;
    const isSelOnline = selectedPlayer ? onlineSet.has(selectedPlayer.name.toLowerCase()) : false;

    return (
        <div style={{ display: 'grid', gap: '16px' }}>
            {/* Top Toolbar & Stats */}
            <div className={'hp-card'} style={{ padding: '16px 18px', display: 'grid', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <span className={'hp-icon-box hp-icon-box--sm'}>
                            <UsersOutlineIcon size={16} />
                        </span>
                        <div>
                            <div style={{ fontSize: '16px', fontWeight: 700, color: '#fff' }}>
                                Minecraft Player Manager
                                <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--hp-primary)', marginLeft: '10px' }}>
                                    {onlineNames.length}
                                    {maxOnline ? ` / ${maxOnline}` : ''} Online &middot; {mergedPlayers.length} Known
                                </span>
                            </div>
                            <div style={{ fontSize: '12px', color: '#a1a1aa' }}>
                                World: <code>{world}</code> &middot; Manage OPs, Whitelist, Bans, Gamemode, Health, Food &amp; Inventory
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                            type={'button'}
                            className={'hp-btn-dark'}
                            disabled={!isRunning || !connected}
                            onClick={requestOnlineList}
                            title={'Run list command to refresh online players'}
                        >
                            <PlayOutlineIcon size={13} />
                            Scan Online (list)
                        </button>
                        <button type={'button'} className={'hp-btn-primary'} disabled={loading} onClick={fetchOverview}>
                            <RotateCwOutlineIcon size={13} />
                            {loading ? 'Loading...' : 'Refresh Data'}
                        </button>
                    </div>
                </div>

                {/* Filter Sub-Tabs & Search */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {(
                            [
                                ['all', `All (${mergedPlayers.length})`],
                                ['online', `Online (${onlineNames.length})`],
                                ['ops', `OPs (${mergedPlayers.filter((p) => p.isOp).length})`],
                                ['whitelist', `Whitelist (${mergedPlayers.filter((p) => p.isWhitelisted).length})`],
                                ['banned', `Banned (${mergedPlayers.filter((p) => p.isBanned).length})`],
                                ['banned-ips', `IP Bans (${bannedIps.length})`],
                            ] as [PlayerSubTab, string][]
                        ).map(([id, label]) => (
                            <button
                                key={id}
                                type={'button'}
                                onClick={() => setSubTab(id)}
                                className={subTab === id ? 'hp-btn-primary' : 'hp-btn-dark'}
                                style={{ padding: '6px 12px', fontSize: '12.5px' }}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    <div style={{ position: 'relative', width: 'min(260px, 100%)' }}>
                        <SearchOutlineIcon
                            size={14}
                            style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#71717a' }}
                        />
                        <input
                            type={'text'}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={'Search username or UUID...'}
                            style={{ width: '100%', height: '36px', padding: '0 12px 0 32px', fontSize: '13px' }}
                        />
                    </div>
                </div>

                {/* Quick Add to List Bar */}
                {allowModeration && (subTab === 'ops' || subTab === 'whitelist' || subTab === 'banned' || subTab === 'banned-ips') && (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            const targetList =
                                subTab === 'banned' ? 'banned-players' : (subTab as 'ops' | 'whitelist' | 'banned-ips');
                            updateList(targetList, 'add', quickTarget, quickReason).then(() => {
                                setQuickTarget('');
                                setQuickReason('');
                            });
                        }}
                        style={{
                            display: 'flex',
                            gap: '8px',
                            flexWrap: 'wrap',
                            padding: '10px 12px',
                            borderRadius: '10px',
                            backgroundColor: 'rgba(12,10,9,0.72)',
                            border: '1px solid rgba(255,255,255,0.07)',
                        }}
                    >
                        <input
                            type={'text'}
                            required
                            value={quickTarget}
                            onChange={(e) => setQuickTarget(e.target.value)}
                            placeholder={subTab === 'banned-ips' ? 'Enter IP address (e.g. 1.2.3.4)' : 'Enter Minecraft username...'}
                            style={{ height: '36px', padding: '0 12px', fontSize: '13px', flex: '1 1 200px' }}
                        />
                        {(subTab === 'banned' || subTab === 'banned-ips') && (
                            <input
                                type={'text'}
                                value={quickReason}
                                onChange={(e) => setQuickReason(e.target.value)}
                                placeholder={'Reason (optional)'}
                                style={{ height: '36px', padding: '0 12px', fontSize: '13px', flex: '1 1 180px' }}
                            />
                        )}
                        <button type={'submit'} className={'hp-btn-primary'} disabled={actionBusy} style={{ height: '36px', padding: '0 16px' }}>
                            Add to {subTab === 'ops' ? 'OPs' : subTab === 'banned-ips' ? 'IP Bans' : subTab}
                        </button>
                    </form>
                )}
            </div>

            {subTab === 'banned-ips' ? (
                <div className={'hp-card'} style={{ padding: '18px' }}>
                    {bannedIps.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '24px', color: '#a1a1aa', fontSize: '13.5px' }}>No banned IP addresses.</div>
                    ) : (
                        <div style={{ display: 'grid', gap: '8px' }}>
                            {bannedIps.map((row) => (
                                <div
                                    key={row.ip}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: '12px',
                                        padding: '10px 14px',
                                        borderRadius: '10px',
                                        backgroundColor: 'rgba(12,10,9,0.78)',
                                        border: '1px solid rgba(255,255,255,0.07)',
                                    }}
                                >
                                    <div>
                                        <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff', fontFamily: 'monospace' }}>{row.ip}</div>
                                        <div style={{ fontSize: '12px', color: '#a1a1aa' }}>{row.reason || 'Banned IP'}</div>
                                    </div>
                                    {allowModeration && (
                                        <button
                                            type={'button'}
                                            className={'hp-btn-dark'}
                                            disabled={actionBusy}
                                            onClick={() => updateList('banned-ips', 'remove', row.ip)}
                                        >
                                            Pardon IP
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 340px) minmax(0, 1fr)', gap: '16px', alignItems: 'start' }}>
                    {/* Left: Player Directory */}
                    <div className={'hp-card'} style={{ padding: '14px', display: 'grid', gap: '8px', maxHeight: '640px', overflowY: 'auto' }}>
                        {filteredPlayers.length === 0 ? (
                            <div style={{ padding: '24px 12px', textAlign: 'center', color: '#a1a1aa', fontSize: '13px' }}>
                                {loading ? 'Scanning server players...' : 'No players matched yet.'}
                            </div>
                        ) : (
                            filteredPlayers.map((p) => {
                                const rowKey = p.uuid || `name:${p.name}`;
                                const isActive = selectedPlayer && (selectedPlayer.uuid ? selectedPlayer.uuid === p.uuid : selectedPlayer.name === p.name);
                                const isOn = onlineSet.has(p.name.toLowerCase());
                                return (
                                    <button
                                        key={rowKey}
                                        type={'button'}
                                        onClick={() => setSelectedKey(rowKey)}
                                        style={{
                                            width: '100%',
                                            textAlign: 'left',
                                            padding: '10px 12px',
                                            borderRadius: '10px',
                                            border: isActive ? '1px solid rgba(var(--hp-primary-rgb), 0.72)' : '1px solid rgba(255,255,255,0.06)',
                                            backgroundColor: isActive ? 'rgba(var(--hp-primary-rgb), 0.14)' : 'rgba(12,10,9,0.72)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '10px',
                                            cursor: 'pointer',
                                        }}
                                    >
                                        <PlayerAvatar name={p.name} size={36} />
                                        <div style={{ minWidth: 0, flex: 1 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                                <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                    {p.name}
                                                </span>
                                                {isOn && <span className={'hp-dot-online'} title={'Online now'} />}
                                                {p.isOp && (
                                                    <span className={'hp-chip'} style={{ fontSize: '9.5px', padding: '1px 6px' }}>
                                                        OP {p.opLevel || 4}
                                                    </span>
                                                )}
                                                {p.isBanned && (
                                                    <span className={'hp-chip'} style={{ fontSize: '9.5px', padding: '1px 6px', borderColor: 'rgba(239,68,68,0.5)', color: '#fca5a5' }}>
                                                        BANNED
                                                    </span>
                                                )}
                                            </div>
                                            <div style={{ fontSize: '11px', color: '#71717a', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {p.uuid || (isOn ? 'Online session' : 'Offline record')}
                                            </div>
                                        </div>
                                    </button>
                                );
                            })
                        )}
                    </div>

                    {/* Right: Selected Player Inspector & Actions */}
                    <div className={'hp-card'} style={{ padding: '20px', display: 'grid', gap: '16px', minWidth: 0 }}>
                        {!selectedPlayer ? (
                            <div style={{ padding: '40px 20px', textAlign: 'center', color: '#a1a1aa' }}>
                                <UserOutlineIcon size={28} style={{ color: 'var(--hp-primary)', marginBottom: '10px' }} />
                                <div style={{ fontSize: '15px', fontWeight: 600, color: '#fff' }}>Select a player to inspect inventory &amp; controls</div>
                                <div style={{ fontSize: '13px', marginTop: '4px' }}>Join a server once or add players to whitelist/OPs to inspect their data here.</div>
                            </div>
                        ) : (
                            <>
                                {/* Header */}
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '14px', flexWrap: 'wrap' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                                        <PlayerAvatar name={selectedPlayer.name} size={54} />
                                        <div style={{ minWidth: 0 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                <h3 style={{ margin: 0, fontSize: '19px', fontWeight: 700, color: '#fff' }}>{selectedPlayer.name}</h3>
                                                <span className={'hp-status-pill'}>
                                                    <span className={isSelOnline ? 'hp-dot-online' : 'hp-dot-offline'} />
                                                    {isSelOnline ? 'ONLINE' : 'OFFLINE'}
                                                </span>
                                                {nbt && <span className={'hp-chip'}>{nbtGameModeName}</span>}
                                            </div>
                                            <div style={{ fontSize: '12px', color: '#a1a1aa', fontFamily: 'monospace', marginTop: '3px', wordBreak: 'break-all' }}>
                                                UUID: {selectedPlayer.uuid || 'Will resolve on action'}
                                            </div>
                                        </div>
                                    </div>

                                    {allowModeration && (
                                        <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
                                            <button
                                                type={'button'}
                                                className={selectedPlayer.isOp ? 'hp-btn-primary' : 'hp-btn-dark'}
                                                disabled={actionBusy}
                                                onClick={() => updateList('ops', selectedPlayer.isOp ? 'remove' : 'add', selectedPlayer.name, undefined, selectedPlayer.uuid)}
                                            >
                                                <ShieldOutlineIcon size={13} />
                                                {selectedPlayer.isOp ? 'De-OP' : 'Make OP'}
                                            </button>
                                            <button
                                                type={'button'}
                                                className={selectedPlayer.isWhitelisted ? 'hp-btn-primary' : 'hp-btn-dark'}
                                                disabled={actionBusy}
                                                onClick={() => updateList('whitelist', selectedPlayer.isWhitelisted ? 'remove' : 'add', selectedPlayer.name, undefined, selectedPlayer.uuid)}
                                            >
                                                {selectedPlayer.isWhitelisted ? 'Unwhitelist' : 'Whitelist'}
                                            </button>
                                            <button
                                                type={'button'}
                                                className={'hp-btn-danger'}
                                                disabled={actionBusy}
                                                onClick={() =>
                                                    updateList(
                                                        'banned-players',
                                                        selectedPlayer.isBanned ? 'remove' : 'add',
                                                        selectedPlayer.name,
                                                        actionReason,
                                                        selectedPlayer.uuid
                                                    )
                                                }
                                            >
                                                {selectedPlayer.isBanned ? 'Unban' : 'Ban'}
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* NBT Player Vitals & Statistics */}
                                {allowInventoryView && (
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '10px' }}>
                                        <div style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: 'rgba(12,10,9,0.78)', border: '1px solid rgba(255,255,255,0.06)' }}>
                                            <div style={{ fontSize: '11.5px', color: '#a1a1aa' }}>Health</div>
                                            <div style={{ fontSize: '16px', fontWeight: 700, color: '#f87171', marginTop: '2px' }}>
                                                {detailsLoading ? '...' : nbt ? `${nbt.health} / 20` : '—'}
                                            </div>
                                        </div>
                                        <div style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: 'rgba(12,10,9,0.78)', border: '1px solid rgba(255,255,255,0.06)' }}>
                                            <div style={{ fontSize: '11.5px', color: '#a1a1aa' }}>Hunger / Food</div>
                                            <div style={{ fontSize: '16px', fontWeight: 700, color: '#fbbf24', marginTop: '2px' }}>
                                                {detailsLoading ? '...' : nbt ? `${nbt.foodLevel} / 20` : '—'}
                                            </div>
                                        </div>
                                        <div style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: 'rgba(12,10,9,0.78)', border: '1px solid rgba(255,255,255,0.06)' }}>
                                            <div style={{ fontSize: '11.5px', color: '#a1a1aa' }}>XP Level</div>
                                            <div style={{ fontSize: '16px', fontWeight: 700, color: '#4ade80', marginTop: '2px' }}>
                                                {detailsLoading ? '...' : nbt ? `Lv ${nbt.xpLevel}` : '—'}
                                            </div>
                                        </div>
                                        <div style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: 'rgba(12,10,9,0.78)', border: '1px solid rgba(255,255,255,0.06)' }}>
                                            <div style={{ fontSize: '11.5px', color: '#a1a1aa' }}>Position</div>
                                            <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#fff', marginTop: '4px', fontFamily: 'monospace' }}>
                                                {nbtPos ? `${Math.round(Number(nbtPos.x) || 0)}, ${Math.round(Number(nbtPos.y) || 0)}, ${Math.round(Number(nbtPos.z) || 0)}` : '—'}
                                            </div>
                                        </div>
                                        {details?.stats && (
                                            <div style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: 'rgba(12,10,9,0.78)', border: '1px solid rgba(255,255,255,0.06)' }}>
                                                <div style={{ fontSize: '11.5px', color: '#a1a1aa' }}>Playtime / Kills</div>
                                                <div style={{ fontSize: '13px', fontWeight: 700, color: '#fff', marginTop: '3px' }}>
                                                    {details.stats.playMinutes}m &middot; {details.stats.mobKills} mobs &middot; {details.stats.deaths} deaths
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Online Actions: GameMode, Heal, Feed, Kick, Give Item, Teleport */}
                                {allowModeration && (
                                    <div style={{ display: 'grid', gap: '12px', padding: '14px', borderRadius: '11px', backgroundColor: 'rgba(12,10,9,0.72)', border: '1px solid rgba(255,255,255,0.07)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                                            <span style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>Live Controls</span>
                                            <span style={{ fontSize: '11.5px', color: isRunning ? '#4ade80' : '#a1a1aa' }}>
                                                {isRunning ? 'Server Online — executes immediately' : 'Start server to run live commands'}
                                            </span>
                                        </div>

                                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                            {(['survival', 'creative', 'adventure', 'spectator'] as const).map((gm) => (
                                                <button
                                                    key={gm}
                                                    type={'button'}
                                                    className={nbt && nbtGameModeName.toLowerCase() === gm ? 'hp-btn-primary' : 'hp-btn-dark'}
                                                    disabled={!isRunning || actionBusy}
                                                    style={{ padding: '6px 11px', fontSize: '12px' }}
                                                    onClick={() => runCommand(`gamemode ${gm} ${selectedPlayer.name}`, `Set ${selectedPlayer.name} to ${gm}.`)}
                                                >
                                                    {gm.toUpperCase()}
                                                </button>
                                            ))}
                                            <button
                                                type={'button'}
                                                className={'hp-btn-dark'}
                                                disabled={!isRunning || actionBusy}
                                                style={{ padding: '6px 11px', fontSize: '12px' }}
                                                onClick={() => runCommand(`effect give ${selectedPlayer.name} minecraft:instant_health 2 10`, `Healed ${selectedPlayer.name}.`)}
                                            >
                                                Heal
                                            </button>
                                            <button
                                                type={'button'}
                                                className={'hp-btn-dark'}
                                                disabled={!isRunning || actionBusy}
                                                style={{ padding: '6px 11px', fontSize: '12px' }}
                                                onClick={() => runCommand(`effect give ${selectedPlayer.name} minecraft:saturation 5 10`, `Fed ${selectedPlayer.name}.`)}
                                            >
                                                Feed
                                            </button>
                                            <button
                                                type={'button'}
                                                className={'hp-btn-dark'}
                                                disabled={!isRunning || actionBusy}
                                                style={{ padding: '6px 11px', fontSize: '12px', color: '#fca5a5' }}
                                                onClick={() => runCommand(`clear ${selectedPlayer.name}`, `Cleared inventory for ${selectedPlayer.name}.`)}
                                            >
                                                Clear Inventory
                                            </button>
                                            <button
                                                type={'button'}
                                                className={'hp-btn-danger'}
                                                disabled={!isRunning || actionBusy}
                                                style={{ padding: '6px 11px', fontSize: '12px' }}
                                                onClick={() => runCommand(`kill ${selectedPlayer.name}`, `Killed ${selectedPlayer.name}.`)}
                                            >
                                                Kill
                                            </button>
                                        </div>

                                        {/* Give Item + Teleport + Kick */}
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                                            <div style={{ display: 'flex', gap: '6px' }}>
                                                <input
                                                    type={'text'}
                                                    value={giveItem}
                                                    onChange={(e) => setGiveItem(e.target.value)}
                                                    placeholder={'minecraft:diamond'}
                                                    style={{ height: '34px', padding: '0 10px', fontSize: '12.5px', flex: 1, minWidth: 0 }}
                                                />
                                                <input
                                                    type={'number'}
                                                    min={1}
                                                    max={640}
                                                    value={giveCount}
                                                    onChange={(e) => setGiveCount(Math.max(1, Number(e.target.value) || 1))}
                                                    style={{ height: '34px', padding: '0 8px', fontSize: '12.5px', width: '62px' }}
                                                />
                                                <button
                                                    type={'button'}
                                                    className={'hp-btn-primary'}
                                                    disabled={!isRunning || actionBusy || !giveItem.trim()}
                                                    onClick={() =>
                                                        runCommand(
                                                            `give ${selectedPlayer.name} ${giveItem.trim()} ${giveCount}`,
                                                            `Gave ${giveCount}x ${giveItem.trim()} to ${selectedPlayer.name}.`
                                                        )
                                                    }
                                                >
                                                    Give
                                                </button>
                                            </div>

                                            <div style={{ display: 'flex', gap: '6px' }}>
                                                <input
                                                    type={'text'}
                                                    value={actionReason}
                                                    onChange={(e) => setActionReason(e.target.value)}
                                                    placeholder={'Kick / Ban reason...'}
                                                    style={{ height: '34px', padding: '0 10px', fontSize: '12.5px', flex: 1, minWidth: 0 }}
                                                />
                                                <button
                                                    type={'button'}
                                                    className={'hp-btn-dark'}
                                                    disabled={!isRunning || actionBusy}
                                                    onClick={() =>
                                                        runCommand(
                                                            `kick ${selectedPlayer.name}${actionReason.trim() ? ' ' + actionReason.trim() : ''}`,
                                                            `Kicked ${selectedPlayer.name}.`
                                                        )
                                                    }
                                                >
                                                    Kick
                                                </button>
                                            </div>

                                            <div style={{ display: 'flex', gap: '6px' }}>
                                                {(['x', 'y', 'z'] as const).map((axis) => (
                                                    <input
                                                        key={axis}
                                                        type={'number'}
                                                        value={tpCoords[axis]}
                                                        onChange={(e) => setTpCoords((prev) => ({ ...prev, [axis]: e.target.value }))}
                                                        placeholder={axis.toUpperCase()}
                                                        style={{ height: '34px', padding: '0 8px', fontSize: '12.5px', width: '68px' }}
                                                    />
                                                ))}
                                                <button
                                                    type={'button'}
                                                    className={'hp-btn-dark'}
                                                    disabled={!isRunning || actionBusy}
                                                    onClick={() =>
                                                        runCommand(
                                                            `tp ${selectedPlayer.name} ${tpCoords.x || 0} ${tpCoords.y || 80} ${tpCoords.z || 0}`,
                                                            `Teleported ${selectedPlayer.name}.`
                                                        )
                                                    }
                                                >
                                                    TP
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* NBT Inventory Inspector */}
                                {allowInventoryView && (
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                                            <span style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>
                                                Saved Inventory ({nbtInventory.length} items) &amp; Ender Chest ({nbtEnderChest.length})
                                            </span>
                                            {selectedPlayer.uuid && (
                                                <button
                                                    type={'button'}
                                                    className={'hp-btn-dark'}
                                                    style={{ padding: '4px 10px', fontSize: '12px' }}
                                                    disabled={detailsLoading}
                                                    onClick={() => loadPlayerNbt(selectedPlayer.uuid)}
                                                >
                                                    Reload NBT
                                                </button>
                                            )}
                                        </div>

                                        {detailsLoading ? (
                                            <div style={{ padding: '18px', color: '#a1a1aa', fontSize: '13px' }}>Reading world playerdata (.dat)...</div>
                                        ) : !nbt ? (
                                            <div style={{ padding: '16px', borderRadius: '10px', backgroundColor: 'rgba(12,10,9,0.68)', color: '#a1a1aa', fontSize: '13px' }}>
                                                {details?.nbtError || 'Player inventory appears after the player joins and world data saves.'}
                                            </div>
                                        ) : nbtInventory.length === 0 ? (
                                            <div style={{ padding: '16px', borderRadius: '10px', backgroundColor: 'rgba(12,10,9,0.68)', color: '#a1a1aa', fontSize: '13px' }}>
                                                Inventory is currently empty.
                                            </div>
                                        ) : (
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: '8px' }}>
                                                {nbtInventory.map((it, idx) => (
                                                    <div
                                                        key={`${it.slot}-${it.id}-${idx}`}
                                                        style={{
                                                            padding: '9px 11px',
                                                            borderRadius: '9px',
                                                            backgroundColor: 'rgba(12,10,9,0.82)',
                                                            border: '1px solid rgba(255,255,255,0.07)',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'space-between',
                                                            gap: '8px',
                                                        }}
                                                    >
                                                        <div style={{ minWidth: 0 }}>
                                                            <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                {it.name || formatItemLabel(it.id)}
                                                            </div>
                                                            <div style={{ fontSize: '11px', color: '#a1a1aa' }}>
                                                                Slot {it.slot === -106 ? 'Offhand' : it.slot >= 100 ? `Armor ${it.slot - 100}` : it.slot} &middot; x{it.count}
                                                            </div>
                                                        </div>
                                                        {allowModeration && isRunning && (
                                                            <button
                                                                type={'button'}
                                                                className={'hp-btn-dark'}
                                                                style={{ padding: '4px 7px' }}
                                                                title={`Remove ${it.fullId}`}
                                                                onClick={() => runCommand(`clear ${selectedPlayer.name} ${it.fullId} ${it.count}`, `Removed ${it.count}x ${it.id} from ${selectedPlayer.name}.`)}
                                                            >
                                                                <TrashOutlineIcon size={12} />
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {nbt && nbtEnderChest.length > 0 && (
                                            <div style={{ marginTop: '12px' }}>
                                                <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#d4d4d8', marginBottom: '7px' }}>
                                                    Ender Chest ({nbtEnderChest.length})
                                                </div>
                                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: '8px' }}>
                                                    {nbtEnderChest.map((it, idx) => (
                                                        <div
                                                            key={`ec-${it.slot}-${it.id}-${idx}`}
                                                            style={{
                                                                padding: '8px 11px',
                                                                borderRadius: '9px',
                                                                backgroundColor: 'rgba(12,10,9,0.72)',
                                                                border: '1px solid rgba(168,85,247,0.22)',
                                                            }}
                                                        >
                                                            <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                {it.name || formatItemLabel(it.id)}
                                                            </div>
                                                            <div style={{ fontSize: '11px', color: '#a1a1aa' }}>
                                                                Slot {it.slot} &middot; x{it.count}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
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
