import React, { memo, useEffect, useRef, useState } from 'react';
import {
    CpuOutlineIcon,
    GlobeOutlineIcon,
    HardDriveOutlineIcon,
    MemoryOutlineIcon,
    PinOutlineIcon,
    PlayOutlineIcon,
    RotateCwOutlineIcon,
    ServerStackIcon,
    XCircleOutlineIcon,
} from '@/components/elements/HyperIcons';
import { Link } from 'react-router-dom';
import { Server } from '@/api/server/getServer';
import { ServerStats } from '@/api/server/getServerResourceUsage';
import { enqueueServerStats } from '@/lib/statsQueue';
import http from '@/api/http';
import { ip, mbToBytes } from '@/lib/formatters';
import { DashboardViewMode, useHyperPrefs } from '@/lib/thundercloud';
import { getServerBadgeLabel, getServerBannerUrl, getServerIconUrl } from '@/lib/serverArtwork';

/** Formats bytes cleanly in GB matching Hyper V1 dashboard cards (e.g. "0.13 GB", "1GB", "0 GB"). */
function formatGb(bytes: number, compact = false): string {
    if (!bytes || bytes <= 0) return compact ? '0GB' : '0 GB';
    const gb = bytes / (1024 * 1024 * 1024);
    const num = gb >= 1 && Math.abs(gb - Math.round(gb)) < 0.01 ? String(Math.round(gb)) : gb.toFixed(2).replace(/\.?0+$/, '');
    return compact ? `${num}GB` : `${num} GB`;
}

type Timer = ReturnType<typeof setInterval>;

interface ServerRowProps {
    server: Server;
    viewMode?: DashboardViewMode;
    pinned?: boolean;
    onTogglePin?: (uuid: string) => void;
    onStatsLoaded?: (uuid: string, online: boolean) => void;
    className?: string;
}

function barClass(ratio: number): string {
    if (ratio >= 0.9) return 'hp-bar-fill hp-bar-fill--danger';
    if (ratio >= 0.75) return 'hp-bar-fill hp-bar-fill--warn';
    return 'hp-bar-fill';
}

function ServerRowComponent({
    server,
    viewMode = 'grid',
    pinned = false,
    onTogglePin,
    onStatsLoaded,
    className,
}: ServerRowProps) {
    const cardRef = useRef<HTMLDivElement | null>(null);
    const interval = useRef<Timer | null>(null);
    const [isSuspended, setIsSuspended] = useState(server.status === 'suspended');
    const [stats, setStats] = useState<ServerStats | null>(null);
    const [powerBusy, setPowerBusy] = useState(false);
    const [flipped, setFlipped] = useState(false);
    const [prefs] = useHyperPrefs();
    const flipEnabled = prefs.addons.flipCards;

    const getStats = () =>
        enqueueServerStats(server.uuid)
            .then((data) => {
                setStats(data);
                onStatsLoaded?.(server.uuid, data.status === 'running');
            })
            .catch(() => {
                onStatsLoaded?.(server.uuid, false);
            });

    useEffect(() => {
        setIsSuspended(stats?.isSuspended || server.status === 'suspended');
    }, [stats?.isSuspended, server.status]);

    useEffect(() => {
        if (isSuspended || server.isNodeUnderMaintenance) {
            onStatsLoaded?.(server.uuid, false);
            return;
        }
        let cancelled = false;
        let started = false;

        const startPolling = () => {
            if (cancelled || started) return;
            started = true;
            getStats().then(() => {
                if (!cancelled) {
                    interval.current = setInterval(() => {
                        if (!document.hidden) getStats();
                    }, 30000);
                }
            });
        };

        const el = cardRef.current;
        if (typeof IntersectionObserver !== 'undefined' && el) {
            const io = new IntersectionObserver(
                (entries) => {
                    if (entries.some((e) => e.isIntersecting)) {
                        io.disconnect();
                        startPolling();
                    }
                },
                { rootMargin: '220px' }
            );
            io.observe(el);
            const fallbackTimer = setTimeout(startPolling, 650);
            return () => {
                cancelled = true;
                clearTimeout(fallbackTimer);
                io.disconnect();
                if (interval.current) clearInterval(interval.current);
            };
        }

        startPolling();
        return () => {
            cancelled = true;
            if (interval.current) clearInterval(interval.current);
        };
    }, [isSuspended, server.isNodeUnderMaintenance, server.uuid]);

    const status = stats?.status;
    const isOnline = status === 'running';
    const isOffline = !status || status === 'offline';

    const sendPower = (e: React.MouseEvent, signal: 'start' | 'stop' | 'restart' | 'kill') => {
        e.preventDefault();
        e.stopPropagation();
        if (powerBusy || isSuspended || server.isNodeUnderMaintenance) return;
        const resolved = signal === 'restart' && isOffline ? 'start' : signal;
        setPowerBusy(true);
        http.post(`/api/client/servers/${server.id}/power`, { signal: resolved })
            .then(() => {
                setTimeout(() => getStats(), 350);
                setTimeout(() => getStats(), 1800);
            })
            .catch(() => undefined)
            .finally(() => {
                setTimeout(() => setPowerBusy(false), 500);
            });
    };

    const alloc = server.allocations.find((a) => a.isDefault);
    const address = alloc ? `${alloc.alias || ip(alloc.ip)}:${alloc.port}` : 'n/a';
    const bannerUrl = getServerBannerUrl(server);
    const iconUrl = getServerIconUrl(server);
    const badgeLabel = getServerBadgeLabel(server);

    const cpuVal = stats?.cpuUsagePercent ?? 0;
    const cpuMax = server.limits.cpu || 100;
    const cpuRatio = Math.min(1, Math.max(0, cpuVal / cpuMax));

    const memVal = stats?.memoryUsageInBytes ?? 0;
    const memLimitBytes = server.limits.memory ? mbToBytes(server.limits.memory) : 0;
    const memRatio = memLimitBytes > 0 ? Math.min(1, Math.max(0, memVal / memLimitBytes)) : 0;

    const diskVal = stats?.diskUsageInBytes ?? 0;
    const diskLimitBytes = server.limits.disk ? mbToBytes(server.limits.disk) : 0;
    const diskRatio = diskLimitBytes > 0 ? Math.min(1, Math.max(0, diskVal / diskLimitBytes)) : 0;

    const statusLabel = isSuspended
        ? 'SUSPENDED'
        : server.isNodeUnderMaintenance
        ? 'MAINTENANCE'
        : server.isTransferring
        ? 'TRANSFERRING'
        : server.status === 'installing'
        ? 'INSTALLING'
        : server.status === 'restoring_backup'
        ? 'RESTORING'
        : isOnline
        ? 'ONLINE'
        : status && status !== 'offline'
        ? status.toUpperCase()
        : 'OFFLINE';

    const dotClass = isOnline
        ? 'hp-dot-online'
        : isOffline || isSuspended
        ? 'hp-dot-offline'
        : 'hp-dot-warn';

    const renderResourceBars = (compact = false) => (
        <div style={{ display: 'grid', gap: compact ? '6px' : '9px', flex: 1 }}>
            <div>
                <div style={{ fontSize: '12.5px', color: 'var(--hp-text-foreground)', marginBottom: '3px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <CpuOutlineIcon size={12} style={{ color: 'var(--hp-primary)' }} />
                    <span style={{ fontWeight: 600 }}>CPU :</span> {cpuVal.toFixed(2)}%
                </div>
                <div className={'hp-bar-track'}>
                    <div className={barClass(cpuRatio)} style={{ width: `${Math.max(cpuRatio * 100, cpuVal > 0 ? 3 : 0)}%` }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--hp-text-muted)', marginTop: '2px' }}>
                    <span>0%</span>
                    <span>{server.limits.cpu ? `${server.limits.cpu}%` : '∞'}</span>
                </div>
            </div>

            <div>
                <div style={{ fontSize: '12.5px', color: 'var(--hp-text-foreground)', marginBottom: '3px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <MemoryOutlineIcon size={12} style={{ color: 'var(--hp-primary)' }} />
                    <span style={{ fontWeight: 600 }}>RAM :</span> {formatGb(memVal)}
                </div>
                <div className={'hp-bar-track'}>
                    <div className={barClass(memRatio)} style={{ width: `${Math.max(memRatio * 100, memVal > 0 ? 3 : 0)}%` }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--hp-text-muted)', marginTop: '2px' }}>
                    <span>0GB</span>
                    <span>{server.limits.memory ? formatGb(memLimitBytes, true) : '∞'}</span>
                </div>
            </div>

            <div>
                <div style={{ fontSize: '12.5px', color: 'var(--hp-text-foreground)', marginBottom: '3px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <HardDriveOutlineIcon size={12} style={{ color: 'var(--hp-primary)' }} />
                    <span style={{ fontWeight: 600 }}>DISK :</span> {formatGb(diskVal)}
                </div>
                <div className={'hp-bar-track'}>
                    <div className={barClass(diskRatio)} style={{ width: `${Math.max(diskRatio * 100, diskVal > 0 ? 3 : 0)}%` }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--hp-text-muted)', marginTop: '2px' }}>
                    <span>0GB</span>
                    <span>{server.limits.disk ? formatGb(diskLimitBytes, true) : '∞'}</span>
                </div>
            </div>
        </div>
    );

    const renderActionButtons = () => (
        <div style={{ display: 'grid', gap: '7px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '7px' }}>
                {isOffline ? (
                    <button
                        type={'button'}
                        className={'hp-btn-white'}
                        style={{ padding: '6px 10px', fontSize: '11.5px', borderRadius: '6px', gap: '5px' }}
                        disabled={powerBusy || isSuspended || server.isNodeUnderMaintenance}
                        onClick={(e) => sendPower(e, 'start')}
                    >
                        <PlayOutlineIcon size={11} />
                        START
                    </button>
                ) : (
                    <button
                        type={'button'}
                        className={'hp-btn-white'}
                        style={{ padding: '6px 10px', fontSize: '11.5px', borderRadius: '6px', gap: '5px' }}
                        disabled={powerBusy || isSuspended || server.isNodeUnderMaintenance}
                        onClick={(e) => sendPower(e, status === 'stopping' ? 'kill' : 'stop')}
                    >
                        <XCircleOutlineIcon size={12} />
                        {status === 'stopping' ? 'KILL' : 'STOP'}
                    </button>
                )}
                <button
                    type={'button'}
                    className={'hp-btn-white'}
                    style={{ padding: '6px 10px', fontSize: '11.5px', borderRadius: '6px', gap: '5px' }}
                    disabled={powerBusy || status === 'stopping' || isSuspended || server.isNodeUnderMaintenance}
                    onClick={(e) => sendPower(e, 'restart')}
                >
                    <RotateCwOutlineIcon size={11} />
                    RESTART
                </button>
            </div>
            <Link
                to={`/server/${server.id}`}
                onClick={(e) => e.stopPropagation()}
                className={'hp-btn-primary'}
                style={{ width: '100%', padding: '7.5px 12px', fontSize: '12.5px', letterSpacing: '0.03em', borderRadius: '6px' }}
            >
                MANAGE SERVER
            </Link>
        </div>
    );

    const ipChip = (
        <div
            className={'hp-mask'}
            style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 10px',
                borderRadius: '7px',
                backgroundColor: 'var(--tc-bg-nested)',
                border: '1px solid var(--hp-border)',
                fontSize: '12px',
                color: 'var(--hp-text-foreground)',
                overflow: 'hidden',
            }}
        >
            <GlobeOutlineIcon size={12} style={{ color: 'var(--hp-primary)' }} />
            <span style={{ fontWeight: 600, color: 'var(--hp-text-primary)', flexShrink: 0 }}>IP Address :</span>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{address}</span>
        </div>
    );

    const pinButton = onTogglePin && (
        <button
            type={'button'}
            title={pinned ? 'Unpin server' : 'Pin server'}
            onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onTogglePin(server.uuid);
            }}
            style={{
                width: '24px',
                height: '24px',
                borderRadius: '6px',
                border: 'none',
                background: pinned ? 'rgba(var(--hp-primary-rgb), 0.16)' : 'transparent',
                color: pinned ? 'var(--hp-primary)' : 'rgba(var(--hp-primary-rgb), 0.62)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
                transition: 'background-color 120ms ease, color 120ms ease',
            }}
        >
            <PinOutlineIcon size={13} />
        </button>
    );

    // 1) Horizontal List Row View (matches video 00:17.0 / a_021.jpg exactly!)
    if (viewMode === 'list') {
        return (
            <div
                ref={cardRef}
                className={`hp-card-accent hp-server-list ${className || ''}`}
                style={{
                    padding: '14px 16px',
                    display: 'grid',
                    gridTemplateColumns: 'minmax(260px, 1.35fr) minmax(190px, 1fr) minmax(220px, 1fr)',
                    gap: '18px',
                    alignItems: 'center',
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                    <Link
                        to={`/server/${server.id}`}
                        style={{
                            position: 'relative',
                            width: '86px',
                            height: '86px',
                            borderRadius: '10px',
                            overflow: 'hidden',
                            flexShrink: 0,
                            border: '1px solid rgba(var(--hp-primary-rgb), 0.35)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            textDecoration: 'none',
                        }}
                    >
                        <div className={'hp-card-art'} />
                        {iconUrl ? (
                            <img
                                src={iconUrl}
                                alt={server.name}
                                style={{
                                    position: 'absolute',
                                    inset: 0,
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    zIndex: 1,
                                }}
                            />
                        ) : (
                            <ServerStackIcon size={28} style={{ position: 'relative', zIndex: 1, color: 'var(--hp-primary)' }} />
                        )}
                    </Link>
                    <div style={{ minWidth: 0, flex: 1, display: 'grid', gap: '5px' }}>
                        <Link
                            to={`/server/${server.id}`}
                            style={{ fontSize: '19px', fontWeight: 700, color: 'var(--hp-text-primary)', textDecoration: 'none', lineHeight: 1.2 }}
                        >
                            {server.name}
                        </Link>
                        {server.description && (
                            <div
                                style={{
                                    fontSize: '12.5px',
                                    color: 'var(--hp-text-muted)',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                {server.description}
                            </div>
                        )}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <span className={'hp-chip'} style={{ textTransform: 'uppercase', fontSize: '11px' }}>
                                {badgeLabel}
                            </span>
                            {pinButton}
                        </div>
                        {ipChip}
                    </div>
                </div>

                {/* Middle: CPU & RAM stacked */}
                <div style={{ display: 'grid', gap: '10px' }}>
                    <div>
                        <div style={{ fontSize: '12.5px', color: 'var(--hp-text-foreground)', marginBottom: '3px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <CpuOutlineIcon size={12} style={{ color: 'var(--hp-primary)' }} />
                            <span style={{ fontWeight: 600 }}>CPU :</span> {cpuVal.toFixed(2)}%
                        </div>
                        <div className={'hp-bar-track'}>
                            <div className={barClass(cpuRatio)} style={{ width: `${Math.max(cpuRatio * 100, cpuVal > 0 ? 3 : 0)}%` }} />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--hp-text-muted)', marginTop: '2px' }}>
                            <span>0%</span>
                            <span>{server.limits.cpu ? `${server.limits.cpu}%` : '∞'}</span>
                        </div>
                    </div>

                    <div>
                        <div style={{ fontSize: '12.5px', color: 'var(--hp-text-foreground)', marginBottom: '3px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <MemoryOutlineIcon size={12} style={{ color: 'var(--hp-primary)' }} />
                            <span style={{ fontWeight: 600 }}>RAM :</span> {formatGb(memVal)}
                        </div>
                        <div className={'hp-bar-track'}>
                            <div className={barClass(memRatio)} style={{ width: `${Math.max(memRatio * 100, memVal > 0 ? 3 : 0)}%` }} />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--hp-text-muted)', marginTop: '2px' }}>
                            <span>0GB</span>
                            <span>{server.limits.memory ? formatGb(memLimitBytes, true) : '∞'}</span>
                        </div>
                    </div>
                </div>

                {/* Right: DISK + status pill + buttons */}
                <div style={{ display: 'grid', gap: '8px' }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '3px' }}>
                            <span style={{ fontSize: '12.5px', color: 'var(--hp-text-foreground)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                <HardDriveOutlineIcon size={12} style={{ color: 'var(--hp-primary)' }} />
                                <span style={{ fontWeight: 600 }}>DISK :</span> {formatGb(diskVal)}
                            </span>
                            <span className={'hp-status-pill'}>
                                <span className={dotClass} />
                                {statusLabel}
                            </span>
                        </div>
                        <div className={'hp-bar-track'}>
                            <div className={barClass(diskRatio)} style={{ width: `${Math.max(diskRatio * 100, diskVal > 0 ? 3 : 0)}%` }} />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--hp-text-muted)', marginTop: '2px' }}>
                            <span>0GB</span>
                            <span>{server.limits.disk ? formatGb(diskLimitBytes, true) : '∞'}</span>
                        </div>
                    </div>
                    {renderActionButtons()}
                </div>
            </div>
        );
    }

    // 2) Wide Banner Card View (matches video 00:16.0 exactly!)
    if (viewMode === 'wide') {
        return (
            <div
                className={`hp-card-accent hp-server-wide ${className || ''}`}
                style={{
                    padding: '14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                    height: '100%',
                }}
            >
                <Link
                    to={`/server/${server.id}`}
                    style={{
                        position: 'relative',
                        borderRadius: '8px',
                        padding: '24px 16px',
                        textDecoration: 'none',
                        overflow: 'hidden',
                        border: '1px solid rgba(var(--hp-primary-rgb), 0.30)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textAlign: 'center',
                        minHeight: '112px',
                    }}
                >
                    <div className={'hp-card-art'} />
                    {bannerUrl && (
                        <>
                            <img
                                src={bannerUrl}
                                alt={''}
                                loading={'lazy'}
                                decoding={'async'}
                                style={{
                                    position: 'absolute',
                                    inset: 0,
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    zIndex: 0,
                                }}
                            />
                            <div
                                style={{
                                    position: 'absolute',
                                    inset: 0,
                                    background:
                                        'linear-gradient(180deg, rgba(12,10,9,0.52) 0%, rgba(12,10,9,0.34) 45%, rgba(12,10,9,0.72) 100%)',
                                    zIndex: 1,
                                }}
                            />
                        </>
                    )}
                    <span
                        className={'hp-chip'}
                        style={{
                            position: 'absolute',
                            top: '9px',
                            left: '9px',
                            zIndex: 2,
                            textTransform: 'uppercase',
                            fontSize: '9.5px',
                            backgroundColor: 'rgba(12, 10, 9, 0.78)',
                            borderColor: 'rgba(255, 255, 255, 0.14)',
                        }}
                    >
                        {badgeLabel}
                    </span>
                    <span
                        className={'hp-status-pill'}
                        style={{ position: 'absolute', top: '9px', right: '9px', zIndex: 2 }}
                    >
                        <span className={dotClass} />
                        {statusLabel}
                    </span>
                    <div style={{ position: 'relative', zIndex: 2, fontSize: '23px', fontWeight: 700, color: '#ffffff', lineHeight: 1.2 }}>
                        {server.name}
                    </div>
                    {server.description && (
                        <div
                            style={{
                                position: 'relative',
                                zIndex: 2,
                                fontSize: '13px',
                                color: '#e4e4e7',
                                marginTop: '5px',
                                padding: '2px 10px',
                                borderRadius: '6px',
                                background: 'rgba(0, 0, 0, 0.48)',
                                maxWidth: '90%',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                            }}
                        >
                            {server.description}
                        </div>
                    )}
                </Link>

                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                        gap: '14px',
                        alignItems: 'end',
                    }}
                >
                    {renderResourceBars()}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', justifyContent: 'flex-end' }}>
                        {ipChip}
                        {renderActionButtons()}
                    </div>
                </div>
            </div>
        );
    }

    // 3) Default Vertical 3D Spinning Flip Card View (matches video 00:07.5 - 00:15.5 EXACTLY!)
    return (
        <div
            ref={cardRef}
            className={`hp-flip-card ${!flipEnabled ? 'hp-flip-disabled' : ''} ${flipped ? 'is-flipped' : ''} ${className || ''}`}
            onClick={() => {
                // Touch/mobile fallback: tap flips card cleanly when 3D flip is enabled
                if (flipEnabled && typeof window !== 'undefined' && window.innerWidth < 1024) {
                    setFlipped((v) => !v);
                }
            }}
        >
            <div className={'hp-flip-inner'}>
                {/* FRONT FACE: Full-bleed Minecraft/server artwork + badges + title */}
                <div className={'hp-flip-front'}>
                    <div className={'hp-card-art'} />
                    {bannerUrl && (
                        <>
                            <img
                                src={bannerUrl}
                                alt={''}
                                loading={'lazy'}
                                decoding={'async'}
                                style={{
                                    position: 'absolute',
                                    inset: 0,
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    zIndex: 0,
                                }}
                            />
                            <div
                                style={{
                                    position: 'absolute',
                                    inset: 0,
                                    background:
                                        'linear-gradient(180deg, rgba(12,10,9,0.52) 0%, rgba(12,10,9,0.28) 46%, rgba(12,10,9,0.78) 100%)',
                                    zIndex: 1,
                                }}
                            />
                        </>
                    )}

                    <span
                        className={'hp-chip'}
                        style={{
                            position: 'absolute',
                            top: '12px',
                            left: '12px',
                            zIndex: 2,
                            textTransform: 'uppercase',
                            fontSize: '9.5px',
                            backgroundColor: 'rgba(12, 10, 9, 0.78)',
                            borderColor: 'rgba(255, 255, 255, 0.14)',
                        }}
                    >
                        {badgeLabel}
                    </span>

                    <div
                        style={{
                            position: 'absolute',
                            top: '12px',
                            right: '12px',
                            zIndex: 2,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                        }}
                    >
                        <span className={'hp-status-pill'}>
                            <span className={dotClass} />
                            {statusLabel}
                        </span>
                    </div>

                    <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        {!bannerUrl && (
                            <div
                                style={{
                                    width: '58px',
                                    height: '58px',
                                    borderRadius: '14px',
                                    marginBottom: '14px',
                                    background: 'rgba(var(--hp-primary-rgb), 0.18)',
                                    border: '1px solid rgba(var(--hp-primary-rgb), 0.42)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: 'var(--hp-primary)',
                                    boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                                }}
                            >
                                <ServerStackIcon size={24} />
                            </div>
                        )}
                        <div
                            style={{
                                fontSize: '24px',
                                fontWeight: 700,
                                color: '#ffffff',
                                lineHeight: 1.2,
                                textShadow: '0 2px 14px rgba(0,0,0,0.85)',
                            }}
                        >
                            {server.name}
                        </div>
                        {server.description && (
                            <div
                                style={{
                                    marginTop: '7px',
                                    padding: '3px 10px',
                                    borderRadius: '6px',
                                    backgroundColor: 'rgba(0, 0, 0, 0.50)',
                                    border: '1px solid rgba(255,255,255,0.08)',
                                    fontSize: '13px',
                                    color: '#e4e4e7',
                                    maxWidth: '240px',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                {server.description}
                            </div>
                        )}
                    </div>
                </div>

                {/* BACK FACE: Exact Hyper V1 layout — name left, pin centered top, status right */}
                <div className={'hp-flip-back'}>
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr auto 1fr',
                            alignItems: 'center',
                            gap: '8px',
                        }}
                    >
                        <div
                            style={{
                                fontSize: '17.5px',
                                fontWeight: 700,
                                color: 'var(--hp-text-primary)',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                            }}
                        >
                            {server.name}
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'center' }}>{pinButton}</div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <span className={'hp-status-pill'}>
                                <span className={dotClass} />
                                {statusLabel}
                            </span>
                        </div>
                    </div>

                    {ipChip}
                    {renderResourceBars()}
                    {renderActionButtons()}
                </div>
            </div>
        </div>
    );
}

export default memo(
    ServerRowComponent,
    (a, b) =>
        a.server.uuid === b.server.uuid &&
        a.server.status === b.server.status &&
        a.server.name === b.server.name &&
        a.server.isNodeUnderMaintenance === b.server.isNodeUnderMaintenance &&
        a.viewMode === b.viewMode &&
        a.pinned === b.pinned &&
        a.className === b.className
);
