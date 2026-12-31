import React, { useEffect, useState } from 'react';
import {
    CpuOutlineIcon,
    GlobeOutlineIcon,
    HardDriveOutlineIcon,
    MemoryOutlineIcon,
    PlayOutlineIcon,
    RotateCwOutlineIcon,
    ServerStackIcon,
    XCircleOutlineIcon,
} from '@/components/elements/HyperIcons';
import { ServerContext } from '@/state/server';
import { SocketEvent, SocketRequest } from '@/components/server/events';
import useWebsocketEvent from '@/plugins/useWebsocketEvent';
import { ip, mbToBytes } from '@/lib/formatters';

function formatGb(bytes: number, compact = false): string {
    if (!bytes || bytes <= 0) return compact ? '0GB' : '0 GB';
    const gb = bytes / (1024 * 1024 * 1024);
    const num = gb >= 1 && Math.abs(gb - Math.round(gb)) < 0.01 ? String(Math.round(gb)) : gb.toFixed(2).replace(/\.?0+$/, '');
    return compact ? `${num}GB` : `${num} GB`;
}
import CopyOnClick from '@/components/elements/CopyOnClick';
import Can from '@/components/elements/Can';
import UptimeDuration from '@/components/server/UptimeDuration';
import { getServerBadgeLabel, getServerIconUrl } from '@/lib/serverArtwork';

interface HeaderStats {
    memory: number;
    cpu: number;
    disk: number;
    uptime: number;
}

function barClass(ratio: number): string {
    if (ratio >= 0.9) return 'hp-bar-fill hp-bar-fill--danger';
    if (ratio >= 0.75) return 'hp-bar-fill hp-bar-fill--warn';
    return 'hp-bar-fill';
}

export default function ServerHeaderBar() {
    const server = ServerContext.useStoreState((state) => state.server.data);
    const status = ServerContext.useStoreState((state) => state.status.value);
    const connected = ServerContext.useStoreState((state) => state.socket.connected);
    const instance = ServerContext.useStoreState((state) => state.socket.instance);

    const [stats, setStats] = useState<HeaderStats>({ memory: 0, cpu: 0, disk: 0, uptime: 0 });

    useEffect(() => {
        if (connected && instance) {
            instance.send(SocketRequest.SEND_STATS);
        }
    }, [connected, instance]);

    useWebsocketEvent(SocketEvent.STATS, (data: string) => {
        try {
            const parsed = JSON.parse(data);
            setStats({
                memory: parsed.memory_bytes || 0,
                cpu: parsed.cpu_absolute || 0,
                disk: parsed.disk_bytes || 0,
                uptime: parsed.uptime || 0,
            });
        } catch {
            // ignore malformed websocket payload
        }
    });

    if (!server) return null;

    const alloc = server.allocations.find((a) => a.isDefault);
    const address = alloc ? `${alloc.alias || ip(alloc.ip)}:${alloc.port}` : 'n/a';
    const iconUrl = getServerIconUrl(server);
    const badgeLabel = getServerBadgeLabel(server);

    const cpuMax = server.limits.cpu || 100;
    const cpuRatio = Math.min(1, Math.max(0, stats.cpu / cpuMax));

    const memLimitBytes = server.limits.memory ? mbToBytes(server.limits.memory) : 0;
    const memRatio = memLimitBytes > 0 ? Math.min(1, Math.max(0, stats.memory / memLimitBytes)) : 0;

    const diskLimitBytes = server.limits.disk ? mbToBytes(server.limits.disk) : 0;
    const diskRatio = diskLimitBytes > 0 ? Math.min(1, Math.max(0, stats.disk / diskLimitBytes)) : 0;

    const isOnline = status === 'running';
    const isOffline = !status || status === 'offline';

    const [powerBusy, setPowerBusy] = useState(false);

    useEffect(() => {
        setPowerBusy(false);
    }, [status]);

    const sendState = (action: 'start' | 'stop' | 'restart' | 'kill') => {
        if (!instance || powerBusy) return;
        const resolved = action === 'restart' && isOffline ? 'start' : action;
        setPowerBusy(true);
        instance.send('set state', resolved);
        setTimeout(() => setPowerBusy(false), 900);
    };

    return (
        <div
            className={'hp-card-accent'}
            style={{
                padding: '14px 16px',
                marginBottom: '18px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '16px',
            }}
        >
            {/* Left: Server Icon & Meta */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: '240px', flex: '1 1 260px' }}>
                <div
                    style={{
                        width: '72px',
                        height: '72px',
                        borderRadius: '10px',
                        flexShrink: 0,
                        overflow: 'hidden',
                        position: 'relative',
                        background:
                            'radial-gradient(circle at 30% 25%, rgba(var(--hp-primary-rgb), 0.35), rgba(14, 13, 12, 0.96) 72%)',
                        border: '1px solid rgba(var(--hp-primary-rgb), 0.35)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--hp-primary)',
                        fontSize: '26px',
                    }}
                >
                    {iconUrl ? (
                        <img
                            src={iconUrl}
                            alt={server.name}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                    ) : (
                        <ServerStackIcon size={26} />
                    )}
                </div>
                <div style={{ minWidth: 0 }}>
                    <div
                        style={{
                            fontSize: '21px',
                            fontWeight: 700,
                            color: 'var(--hp-text-primary)',
                            lineHeight: 1.2,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {server.name}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                        <span className={'hp-chip'} style={{ textTransform: 'uppercase' }}>
                            {badgeLabel}
                        </span>
                        <span className={'hp-chip'}>
                            {isOffline ? '0H 0M' : <UptimeDuration uptime={stats.uptime / 1000} />}
                        </span>
                    </div>
                    <div style={{ marginTop: '8px' }}>
                        <CopyOnClick text={address}>
                            <span
                                className={'hp-mask'}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '4px 10px',
                                    borderRadius: '7px',
                                    backgroundColor: 'var(--tc-bg-nested)',
                                    border: '1px solid var(--hp-border)',
                                    fontSize: 'clamp(10.5px, 2.8vw, 13px)',
                                    color: 'var(--hp-text-primary)',
                                    cursor: 'pointer',
                                    whiteSpace: 'nowrap',
                                    maxWidth: '100%',
                                    overflow: 'hidden',
                                }}
                            >
                                <GlobeOutlineIcon size={13} style={{ color: 'var(--hp-primary)', flexShrink: 0 }} />
                                <span style={{ fontWeight: 600, flexShrink: 0 }}>IP Address :</span>
                                <span style={{ color: 'var(--hp-text-foreground)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{address}</span>
                            </span>
                        </CopyOnClick>
                    </div>
                </div>
            </div>

            {/* Middle: Resource Bars */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(155px, 1fr))',
                    gap: '10px 18px',
                    flex: '1.2 1 320px',
                }}
            >
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                        <span style={{ color: 'var(--hp-text-foreground)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                            <CpuOutlineIcon size={13} style={{ color: 'var(--hp-primary)' }} />
                            CPU : {stats.cpu.toFixed(2)}%
                        </span>
                    </div>
                    <div className={'hp-bar-track'}>
                        <div className={barClass(cpuRatio)} style={{ width: `${Math.max(cpuRatio * 100, stats.cpu > 0 ? 3 : 0)}%` }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--hp-text-muted)', marginTop: '3px' }}>
                        <span>0%</span>
                        <span>{server.limits.cpu ? `${server.limits.cpu}%` : '∞'}</span>
                    </div>
                </div>

                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                        <span style={{ color: 'var(--hp-text-foreground)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                            <HardDriveOutlineIcon size={13} style={{ color: 'var(--hp-primary)' }} />
                            DISK : {formatGb(stats.disk)}
                        </span>
                    </div>
                    <div className={'hp-bar-track'}>
                        <div className={barClass(diskRatio)} style={{ width: `${Math.max(diskRatio * 100, stats.disk > 0 ? 3 : 0)}%` }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--hp-text-muted)', marginTop: '3px' }}>
                        <span>0GB</span>
                        <span>{server.limits.disk ? formatGb(diskLimitBytes, true) : '∞'}</span>
                    </div>
                </div>

                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                        <span style={{ color: 'var(--hp-text-foreground)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                            <MemoryOutlineIcon size={13} style={{ color: 'var(--hp-primary)' }} />
                            RAM : {formatGb(stats.memory)}
                        </span>
                    </div>
                    <div className={'hp-bar-track'}>
                        <div className={barClass(memRatio)} style={{ width: `${Math.max(memRatio * 100, stats.memory > 0 ? 3 : 0)}%` }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--hp-text-muted)', marginTop: '3px' }}>
                        <span>0GB</span>
                        <span>{server.limits.memory ? formatGb(memLimitBytes, true) : '∞'}</span>
                    </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'space-between', gap: '6px' }}>
                    <span className={'hp-status-pill'}>
                        <span className={isOnline ? 'hp-dot-online' : isOffline ? 'hp-dot-offline' : 'hp-dot-warn'} />
                        {status ? status.toUpperCase() : 'OFFLINE'}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        {isOffline ? (
                            <Can action={'control.start'}>
                                <button
                                    type={'button'}
                                    className={'hp-btn-primary'}
                                    style={{ padding: '5px 12px', fontSize: '12px', borderRadius: '6px' }}
                                    disabled={!status}
                                    onClick={() => sendState('start')}
                                >
                                    <PlayOutlineIcon size={11} />
                                    START
                                </button>
                            </Can>
                        ) : (
                            <Can action={'control.stop'}>
                                <button
                                    type={'button'}
                                    className={'hp-btn-white'}
                                    style={{ padding: '5px 12px', fontSize: '12px', borderRadius: '6px' }}
                                    onClick={() => sendState(status === 'stopping' ? 'kill' : 'stop')}
                                >
                                    <XCircleOutlineIcon size={11} />
                                    {status === 'stopping' ? 'KILL' : 'STOP'}
                                </button>
                            </Can>
                        )}
                        <Can action={'control.restart'}>
                            <button
                                type={'button'}
                                className={'hp-btn-white'}
                                style={{ padding: '5px 12px', fontSize: '12px', borderRadius: '6px' }}
                                disabled={!status || status === 'stopping' || powerBusy}
                                onClick={() => sendState('restart')}
                            >
                                <RotateCwOutlineIcon size={11} />
                                RESTART
                            </button>
                        </Can>
                    </div>
                </div>
            </div>
        </div>
    );
}
