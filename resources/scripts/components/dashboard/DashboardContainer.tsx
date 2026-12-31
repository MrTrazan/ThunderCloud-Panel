import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    BotOutlineIcon,
    ChevronDownIcon,
    LayoutGridIcon,
    ServerStackIcon,
    SortAscIcon,
    SortDescIcon,
    TypeOutlineIcon,
    ViewListIcon,
    ViewVerticalIcon,
    ViewWideIcon,
} from '@/components/elements/HyperIcons';
import { Server } from '@/api/server/getServer';
import getServers from '@/api/getServers';
import ServerRow from '@/components/dashboard/ServerRow';
import Spinner from '@/components/elements/Spinner';
import PageContentBlock from '@/components/elements/PageContentBlock';
import PageHeader from '@/components/elements/PageHeader';
import useFlash from '@/plugins/useFlash';
import { useStoreState } from 'easy-peasy';
import { usePersistedState } from '@/plugins/usePersistedState';
import useSWR from 'swr';
import { PaginatedResult } from '@/api/http';
import Pagination from '@/components/elements/Pagination';
import { Link, useLocation } from 'react-router-dom';
import { DashboardViewMode, useHyperPrefs } from '@/lib/thundercloud';

type StatusFilter = 'all' | 'online' | 'offline';

export default () => {
    const { search } = useLocation();
    const defaultPage = Number(new URLSearchParams(search).get('page') || '1');

    const [prefs, updatePrefs] = useHyperPrefs();
    const [page, setPage] = useState(!isNaN(defaultPage) && defaultPage > 0 ? defaultPage : 1);
    const { clearFlashes, clearAndAddHttpError } = useFlash();
    const uuid = useStoreState((state) => state.user.data!.uuid);
    const rootAdmin = useStoreState((state) => state.user.data!.rootAdmin);
    const [showOnlyAdmin, setShowOnlyAdmin] = usePersistedState(`${uuid}:show_all_servers`, false);
    const [pinnedIds, setPinnedIds] = usePersistedState<string[]>(`${uuid}:pinned_servers`, []);

    const [sorterOpen, setSorterOpen] = useState(true);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [sortByName, setSortByName] = useState(false);
    const [sortAsc, setSortAsc] = useState(true);
    const [statusMap, setStatusMap] = useState<Record<string, boolean>>({});
    const pendingStatusRef = useRef<Record<string, boolean>>({});
    const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const { data: servers, error } = useSWR<PaginatedResult<Server>>(
        ['/api/client/servers', showOnlyAdmin && rootAdmin, page],
        () => getServers({ page, type: showOnlyAdmin && rootAdmin ? 'admin' : undefined }),
        { revalidateOnFocus: false }
    );

    const onStatsLoaded = useCallback((serverUuid: string, online: boolean) => {
        pendingStatusRef.current[serverUuid] = online;
        if (flushTimerRef.current) return;
        flushTimerRef.current = setTimeout(() => {
            flushTimerRef.current = null;
            const batch = pendingStatusRef.current;
            pendingStatusRef.current = {};
            const keys = Object.keys(batch);
            if (!keys.length) return;
            setStatusMap((prev) => {
                let changed = false;
                for (let i = 0; i < keys.length; i++) {
                    if (prev[keys[i]] !== batch[keys[i]]) {
                        changed = true;
                        break;
                    }
                }
                return changed ? { ...prev, ...batch } : prev;
            });
        }, 260);
    }, []);

    useEffect(
        () => () => {
            if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
        },
        []
    );

    const onTogglePin = useCallback(
        (serverUuid: string) => {
            setPinnedIds((prev) => {
                const list = prev || [];
                return list.includes(serverUuid) ? list.filter((id) => id !== serverUuid) : [...list, serverUuid];
            });
        },
        [setPinnedIds]
    );

    useEffect(() => {
        setPage(1);
    }, [showOnlyAdmin]);

    useEffect(() => {
        if (!servers) return;
        if (servers.pagination.currentPage > 1 && !servers.items.length) {
            setPage(1);
        }
    }, [servers?.pagination.currentPage]);

    useEffect(() => {
        window.history.replaceState(null, document.title, `/${page <= 1 ? '' : `?page=${page}`}`);
    }, [page]);

    useEffect(() => {
        if (error) clearAndAddHttpError({ key: 'dashboard', error });
        if (!error) clearFlashes('dashboard');
    }, [error]);

    const counts = useMemo(() => {
        const items = servers?.items || [];
        let online = 0;
        let offline = 0;
        for (const s of items) {
            if (statusMap[s.uuid]) online += 1;
            else offline += 1;
        }
        return { all: items.length, online, offline };
    }, [servers?.items, statusMap]);

    const filterAndSort = (items: Server[]): Server[] => {
        let out = items.filter((s) => {
            if (statusFilter === 'online') return !!statusMap[s.uuid];
            if (statusFilter === 'offline') return !statusMap[s.uuid];
            return true;
        });
        out = [...out];
        if (sortByName) {
            out.sort((a, b) => a.name.localeCompare(b.name) * (sortAsc ? 1 : -1));
        } else if (!sortAsc) {
            out.reverse();
        }
        const pins = pinnedIds || [];
        if (pins.length > 0) {
            out.sort((a, b) => Number(pins.includes(b.uuid)) - Number(pins.includes(a.uuid)));
        }
        return out;
    };

    const viewOptions: { id: DashboardViewMode; Icon: React.ComponentType<{ size?: number }>; title: string }[] = [
        { id: 'grid', Icon: ViewVerticalIcon, title: 'Vertical 3D Flip Card View' },
        { id: 'wide', Icon: ViewWideIcon, title: 'Wide Card View' },
        { id: 'list', Icon: ViewListIcon, title: 'Horizontal List View' },
    ];

    const cfgAllowClient = prefs.addons.configs?.['discord-bot-creator']?.allowClientBotCreation;
    const allowClientBotCreation =
        cfgAllowClient !== false && cfgAllowClient !== 'false' && cfgAllowClient !== 0;
    const canShowBotButton =
        prefs.addons.discordBotCreator !== false &&
        prefs.addons.catalog?.['discord-bot-creator'] !== false &&
        (rootAdmin || allowClientBotCreation);

    return (
        <PageContentBlock title={'Dashboard'} showFlashKey={'dashboard'}>
            <PageHeader
                icon={<ServerStackIcon size={17} />}
                title={'Dashboard'}
                subtitle={'Manage your game servers'}
                right={
                    canShowBotButton ? (
                        <Link
                            to={'/bots/create'}
                            className={'hp-btn-primary'}
                            style={{
                                padding: '9px 14px',
                                borderRadius: '10px',
                                fontSize: '12.5px',
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '7px',
                                textDecoration: 'none',
                            }}
                        >
                            <BotOutlineIcon size={15} />
                            <span>Create Discord Bot</span>
                        </Link>
                    ) : undefined
                }
            />

            {/* Live Admin-Configured Dashboard Notice Banner */}
            {prefs.addons.dashboardNotices && prefs.noticeEnabled && (prefs.noticeTitle || prefs.noticeBody) && (
                <div
                    className={'hp-card'}
                    style={{
                        padding: '14px 18px',
                        marginBottom: '20px',
                        borderColor:
                            prefs.noticeType === 'success'
                                ? 'rgba(34, 197, 94, 0.55)'
                                : prefs.noticeType === 'warning'
                                ? 'rgba(245, 158, 11, 0.55)'
                                : prefs.noticeType === 'danger'
                                ? 'rgba(239, 68, 68, 0.55)'
                                : 'rgba(var(--hp-primary-rgb), 0.52)',
                        backgroundColor:
                            prefs.colorMode === 'light'
                                ? prefs.noticeType === 'success'
                                    ? 'rgba(236, 253, 245, 0.92)'
                                    : prefs.noticeType === 'warning'
                                    ? 'rgba(255, 251, 235, 0.92)'
                                    : prefs.noticeType === 'danger'
                                    ? 'rgba(254, 242, 242, 0.92)'
                                    : 'rgba(255, 255, 255, 0.94)'
                                : prefs.noticeType === 'success'
                                ? 'rgba(34, 197, 94, 0.14)'
                                : prefs.noticeType === 'warning'
                                ? 'rgba(245, 158, 11, 0.14)'
                                : prefs.noticeType === 'danger'
                                ? 'rgba(239, 68, 68, 0.14)'
                                : 'rgba(var(--hp-primary-rgb), 0.14)',
                    }}
                >
                    {prefs.noticeTitle && (
                        <div style={{ fontSize: '15.5px', fontWeight: 700, color: 'var(--hp-text-primary)' }}>{prefs.noticeTitle}</div>
                    )}
                    {prefs.noticeBody && (
                        <div style={{ fontSize: '14px', color: 'var(--hp-text-foreground)', marginTop: '2px', lineHeight: 1.45 }}>
                            {prefs.noticeBody}
                        </div>
                    )}
                </div>
            )}

            {/* Exact Hyper V1 Centered Server Sorter Card */}
            {prefs.addons.serverSorter && (
            <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                style={{ display: 'flex', justifyContent: 'center', marginBottom: '30px' }}
            >
                <div className={'hp-card-accent'} style={{ width: '100%', maxWidth: '650px', padding: '16px 18px' }}>
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                            flexWrap: 'wrap',
                        }}
                    >
                        <button
                            type={'button'}
                            onClick={() => setSorterOpen((v) => !v)}
                            className={'hp-sorter-btn'}
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '8px',
                                background: 'transparent',
                                border: 'none',
                                color: 'var(--hp-text-primary)',
                                fontSize: '16.5px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                padding: 0,
                            }}
                        >
                            <span>Server Sorter</span>
                            <ChevronDownIcon
                                size={14}
                                style={{
                                    color: 'var(--hp-primary)',
                                    transform: sorterOpen ? 'rotate(0deg)' : 'rotate(180deg)',
                                    transition: 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
                                }}
                            />
                        </button>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <button
                                type={'button'}
                                className={'hp-btn-white hp-sorter-btn'}
                                style={{ padding: '5.5px 13px', fontSize: '12.5px', letterSpacing: '0.04em', borderRadius: '7px' }}
                                onClick={() => {
                                    setStatusFilter('all');
                                    setSortByName(false);
                                    setSortAsc(true);
                                }}
                            >
                                CLEAR
                            </button>
                            {rootAdmin && (
                                <button
                                    type={'button'}
                                    className={'hp-btn-primary hp-sorter-btn'}
                                    style={{ padding: '5.5px 14px', fontSize: '13px', borderRadius: '7px' }}
                                    onClick={() => setShowOnlyAdmin((s) => !s)}
                                >
                                    {showOnlyAdmin ? 'Showing Others Servers' : 'Showing Your Servers'}
                                </button>
                            )}
                        </div>
                    </div>

                    <AnimatePresence initial={false}>
                        {sorterOpen && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                                style={{ overflow: 'hidden' }}
                            >
                                <div
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        flexWrap: 'wrap',
                                        marginTop: '13px',
                                    }}
                                >
                                    <button
                                        type={'button'}
                                        className={'hp-btn-dark hp-sorter-btn'}
                                        style={{
                                            padding: '6.5px 12.5px',
                                            fontSize: '13px',
                                            borderColor:
                                                statusFilter === 'all'
                                                    ? 'rgba(var(--hp-primary-rgb), 0.72)'
                                                    : 'rgba(255,255,255,0.1)',
                                            background:
                                                statusFilter === 'all'
                                                    ? 'rgba(var(--hp-primary-rgb), 0.16)'
                                                    : 'rgba(255,255,255,0.05)',
                                            boxShadow:
                                                statusFilter === 'all'
                                                    ? '0 0 14px rgba(var(--hp-primary-rgb), 0.18)'
                                                    : 'none',
                                        }}
                                        onClick={() => setStatusFilter('all')}
                                    >
                                        <LayoutGridIcon size={12} style={{ color: 'var(--hp-primary)' }} />
                                        All Server : {counts.all}
                                    </button>

                                    <button
                                        type={'button'}
                                        className={'hp-btn-dark hp-sorter-btn'}
                                        style={{
                                            padding: '6.5px 12.5px',
                                            fontSize: '13px',
                                            borderColor:
                                                statusFilter === 'online'
                                                    ? 'rgba(34, 197, 94, 0.72)'
                                                    : 'rgba(255,255,255,0.1)',
                                            background:
                                                statusFilter === 'online'
                                                    ? 'rgba(34, 197, 94, 0.14)'
                                                    : 'rgba(255,255,255,0.05)',
                                            boxShadow:
                                                statusFilter === 'online'
                                                    ? '0 0 14px rgba(34, 197, 94, 0.18)'
                                                    : 'none',
                                        }}
                                        onClick={() => setStatusFilter('online')}
                                    >
                                        <span className={'hp-dot-online'} />
                                        Online : {counts.online}
                                    </button>

                                    <button
                                        type={'button'}
                                        className={'hp-btn-dark hp-sorter-btn'}
                                        style={{
                                            padding: '6.5px 12.5px',
                                            fontSize: '13px',
                                            borderColor:
                                                statusFilter === 'offline'
                                                    ? 'rgba(239, 68, 68, 0.72)'
                                                    : 'rgba(255,255,255,0.1)',
                                            background:
                                                statusFilter === 'offline'
                                                    ? 'rgba(239, 68, 68, 0.14)'
                                                    : 'rgba(255,255,255,0.05)',
                                            boxShadow:
                                                statusFilter === 'offline'
                                                    ? '0 0 14px rgba(239, 68, 68, 0.18)'
                                                    : 'none',
                                        }}
                                        onClick={() => setStatusFilter('offline')}
                                    >
                                        <span className={'hp-dot-offline'} />
                                        Offline : {counts.offline}
                                    </button>

                                    <button
                                        type={'button'}
                                        className={'hp-btn-dark hp-sorter-btn'}
                                        style={{
                                            padding: '6.5px 12.5px',
                                            fontSize: '13px',
                                            borderColor: sortByName
                                                ? 'rgba(var(--hp-primary-rgb), 0.72)'
                                                : 'rgba(255,255,255,0.1)',
                                            background: sortByName
                                                ? 'rgba(var(--hp-primary-rgb), 0.16)'
                                                : 'rgba(255,255,255,0.05)',
                                            boxShadow: sortByName
                                                ? '0 0 14px rgba(var(--hp-primary-rgb), 0.18)'
                                                : 'none',
                                        }}
                                        onClick={() => setSortByName((v) => !v)}
                                    >
                                        <TypeOutlineIcon size={12} style={{ color: 'var(--hp-primary)' }} />
                                        By Name
                                    </button>
                                </div>

                                <div
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        marginTop: '12px',
                                        gap: '10px',
                                    }}
                                >
                                    <div
                                        className={'hp-seg-group'}
                                        style={{
                                            display: 'inline-flex',
                                            gap: '4px',
                                            padding: '3px',
                                            borderRadius: '9px',
                                            background: 'var(--tc-bg-nested)',
                                            border: '1px solid var(--hp-border)',
                                        }}
                                    >
                                        {[
                                            { asc: true, title: 'Ascending', Icon: SortAscIcon },
                                            { asc: false, title: 'Descending', Icon: SortDescIcon },
                                        ].map((item) => {
                                            const active = sortAsc === item.asc;
                                            const Icon = item.Icon;
                                            return (
                                                <button
                                                    key={item.title}
                                                    type={'button'}
                                                    onClick={() => setSortAsc(item.asc)}
                                                    title={item.title}
                                                    className={'hp-sorter-btn'}
                                                    style={{
                                                        position: 'relative',
                                                        width: '34px',
                                                        height: '30px',
                                                        borderRadius: '7px',
                                                        border: 'none',
                                                        background: 'transparent',
                                                        color: active ? '#fff' : 'var(--hp-text-muted)',
                                                        cursor: 'pointer',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                    }}
                                                >
                                                    {active && (
                                                        <motion.span
                                                            layoutId={'hp-sorter-dir-pill'}
                                                            transition={{ type: 'spring', stiffness: 430, damping: 32 }}
                                                            style={{
                                                                position: 'absolute',
                                                                inset: 0,
                                                                borderRadius: '7px',
                                                                background: 'var(--hp-primary)',
                                                                boxShadow: '0 4px 14px rgba(var(--hp-primary-rgb), 0.36)',
                                                            }}
                                                        />
                                                    )}
                                                    <span style={{ position: 'relative', zIndex: 1, display: 'inline-flex' }}>
                                                        <Icon size={14} />
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <div
                                        className={'hp-seg-group'}
                                        style={{
                                            display: 'inline-flex',
                                            gap: '4px',
                                            padding: '3px',
                                            borderRadius: '9px',
                                            background: 'var(--tc-bg-nested)',
                                            border: '1px solid var(--hp-border)',
                                        }}
                                    >
                                        {viewOptions.map((opt) => {
                                            const active = prefs.dashboardView === opt.id;
                                            const Icon = opt.Icon;
                                            return (
                                                <button
                                                    key={opt.id}
                                                    type={'button'}
                                                    title={opt.title}
                                                    onClick={() => updatePrefs({ dashboardView: opt.id })}
                                                    className={'hp-sorter-btn'}
                                                    style={{
                                                        position: 'relative',
                                                        width: '34px',
                                                        height: '30px',
                                                        borderRadius: '7px',
                                                        border: 'none',
                                                        background: 'transparent',
                                                        color: active ? '#fff' : 'var(--hp-text-muted)',
                                                        cursor: 'pointer',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                    }}
                                                >
                                                    {active && (
                                                        <motion.span
                                                            layoutId={'hp-sorter-view-pill'}
                                                            transition={{ type: 'spring', stiffness: 430, damping: 32 }}
                                                            style={{
                                                                position: 'absolute',
                                                                inset: 0,
                                                                borderRadius: '7px',
                                                                background: 'var(--hp-primary)',
                                                                boxShadow: '0 4px 14px rgba(var(--hp-primary-rgb), 0.36)',
                                                            }}
                                                        />
                                                    )}
                                                    <span style={{ position: 'relative', zIndex: 1, display: 'inline-flex' }}>
                                                        <Icon size={15} />
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </motion.div>
            )}

            {!servers ? (
                <Spinner centered size={'large'} />
            ) : (
                <Pagination data={servers} onPageSelect={setPage}>
                    {({ items }) => {
                        const visible = filterAndSort(items);
                        if (!visible.length) {
                            return (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.96 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ duration: 0.25 }}
                                    style={{ display: 'flex', justifyContent: 'center' }}
                                >
                                    <div
                                        className={'hp-card'}
                                        style={{
                                            padding: '34px 40px',
                                            textAlign: 'center',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            gap: '10px',
                                        }}
                                    >
                                        <span className={'hp-icon-box'}>
                                            <ServerStackIcon size={17} />
                                        </span>
                                        <div style={{ fontSize: '16.5px', fontWeight: 700, color: 'var(--hp-text-primary)' }}>
                                            No Servers Yet
                                        </div>
                                        <p style={{ fontSize: '13.5px', color: 'var(--hp-text-muted)', margin: 0 }}>
                                            {items.length > 0
                                                ? 'No servers match the active filter.'
                                                : showOnlyAdmin
                                                ? 'There are no other servers to display.'
                                                : 'There are no servers associated with your account.'}
                                        </p>
                                    </div>
                                </motion.div>
                            );
                        }

                        const containerStyle: React.CSSProperties =
                            prefs.dashboardView === 'grid'
                                ? {
                                      display: 'flex',
                                      flexWrap: 'wrap',
                                      justifyContent: 'center',
                                      gap: 'clamp(32px, 6vw, 108px)',
                                      rowGap: '36px',
                                      perspective: '1200px',
                                  }
                                : prefs.dashboardView === 'list'
                                ? {
                                      display: 'grid',
                                      gap: '14px',
                                      maxWidth: '1120px',
                                      margin: '0 auto',
                                  }
                                : {
                                      display: 'grid',
                                      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
                                      gap: '24px',
                                      maxWidth: '1180px',
                                      margin: '0 auto',
                                  };

                        const lightweight = visible.length > 8;
                        return (
                            <motion.div
                                key={prefs.dashboardView}
                                style={containerStyle}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.2 }}
                            >
                                <AnimatePresence>
                                    {visible.map((server, idx) => (
                                        <motion.div
                                            key={server.uuid}
                                            initial={{
                                                opacity: 0,
                                                rotateY: !lightweight && prefs.dashboardView === 'grid' && prefs.addons.flipCards ? -90 : 0,
                                                y: lightweight ? 6 : 16,
                                                scale: lightweight ? 0.98 : 0.94,
                                            }}
                                            animate={{ opacity: 1, rotateY: 0, y: 0, scale: 1 }}
                                            exit={{
                                                opacity: 0,
                                                scale: 0.94,
                                            }}
                                            transition={{
                                                duration: lightweight ? 0.18 : 0.45,
                                                delay: lightweight ? 0 : Math.min(idx * 0.06, 0.28),
                                                ease: [0.22, 1, 0.36, 1],
                                            }}
                                            style={{
                                                width: prefs.dashboardView === 'grid' ? '300px' : '100%',
                                                maxWidth: '100%',
                                            }}
                                        >
                                            <ServerRow
                                                server={server}
                                                viewMode={prefs.dashboardView}
                                                pinned={(pinnedIds || []).includes(server.uuid)}
                                                onTogglePin={onTogglePin}
                                                onStatsLoaded={onStatsLoaded}
                                            />
                                        </motion.div>
                                    ))}
                                </AnimatePresence>
                            </motion.div>
                        );
                    }}
                </Pagination>
            )}
        </PageContentBlock>
    );
};
