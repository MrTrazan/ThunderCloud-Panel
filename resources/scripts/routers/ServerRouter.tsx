import TransferListener from '@/components/server/TransferListener';
import React, { useEffect, useState } from 'react';
import { Link, NavLink, Route, Switch, useRouteMatch } from 'react-router-dom';
import { useLocation } from 'react-router';
import { useStoreState } from 'easy-peasy';
import {
    ActivityIcon,
    ArchiveOutlineIcon,
    ArrowLeftOutlineIcon,
    BlocksOutlineIcon,
    CalendarOutlineIcon,
    ChevronDownIcon,
    ChevronRightIcon,
    DatabaseOutlineIcon,
    DownloadOutlineIcon,
    FolderOutlineIcon,
    LayersIcon,
    NetworkOutlineIcon,
    PlugOutlineIcon,
    RocketOutlineIcon,
    SettingsOutlineIcon,
    ShieldOutlineIcon,
    SlidersOutlineIcon,
    TagOutlineIcon,
    TerminalOutlineIcon,
    UsersOutlineIcon,
} from '@/components/elements/HyperIcons';
import { ApplicationStore } from '@/state';
import { ServerContext } from '@/state/server';
import NavigationBar from '@/components/NavigationBar';
import SidebarUserMenu from '@/components/SidebarUserMenu';
import TransitionRouter from '@/TransitionRouter';
import WebsocketHandler from '@/components/server/WebsocketHandler';
import Can from '@/components/elements/Can';
import Spinner from '@/components/elements/Spinner';
import { NotFound, ServerError } from '@/components/elements/ScreenBlock';
import { httpErrorToHuman } from '@/api/http';
import InstallListener from '@/components/server/InstallListener';
import ErrorBoundary from '@/components/elements/ErrorBoundary';
import ConflictStateRenderer from '@/components/server/ConflictStateRenderer';
import PermissionRoute from '@/components/elements/PermissionRoute';
import routes from '@/routers/routes';
import { isDiscordBotServer } from '@/lib/serverArtwork';
import { useHyperPrefs } from '@/lib/thundercloud';
import HyperBrand from '@/components/elements/HyperBrand';

interface NavGroup {
    id: string;
    label: string;
    icon: React.ComponentType<{ size?: number }>;
    paths: string[];
}

const GROUPS: NavGroup[] = [
    {
        id: 'general',
        label: 'General',
        icon: LayersIcon,
        paths: ['/', '/settings', '/activity'],
    },
    {
        id: 'management',
        label: 'Management',
        icon: FolderOutlineIcon,
        paths: ['/files', '/databases', '/backups'],
    },
    {
        id: 'configuration',
        label: 'Configuration',
        icon: SettingsOutlineIcon,
        paths: ['/network', '/schedules', '/users', '/startup'],
    },
];

const MC_UTIL_ITEMS: {
    tab: string;
    label: string;
    icon: React.ComponentType<{ size?: number }>;
    addonKey: 'playerManager' | 'pluginManager' | 'modManager' | 'versionManager' | 'propertiesEditor' | 'uploadFromUrl';
}[] = [
    { tab: 'players', label: 'Players', icon: UsersOutlineIcon, addonKey: 'playerManager' },
    { tab: 'plugins', label: 'Plugins', icon: PlugOutlineIcon, addonKey: 'pluginManager' },
    { tab: 'mods', label: 'Mods', icon: BlocksOutlineIcon, addonKey: 'modManager' },
    { tab: 'versions', label: 'Version', icon: TagOutlineIcon, addonKey: 'versionManager' },
    { tab: 'properties', label: 'Properties', icon: SlidersOutlineIcon, addonKey: 'propertiesEditor' },
    { tab: 'url', label: 'URL Pull', icon: DownloadOutlineIcon, addonKey: 'uploadFromUrl' },
];

const SERVER_ICONS: Record<string, React.ComponentType<{ size?: number }>> = {
    '/': TerminalOutlineIcon,
    '/settings': SettingsOutlineIcon,
    '/activity': ActivityIcon,
    '/files': FolderOutlineIcon,
    '/databases': DatabaseOutlineIcon,
    '/backups': ArchiveOutlineIcon,
    '/network': NetworkOutlineIcon,
    '/schedules': CalendarOutlineIcon,
    '/users': UsersOutlineIcon,
    '/startup': RocketOutlineIcon,
};

export default () => {
    const match = useRouteMatch<{ id: string }>();
    const location = useLocation();
    const [prefs, updatePrefs] = useHyperPrefs();

    const rootAdmin = useStoreState((state: ApplicationStore) => state.user.data!.rootAdmin);
    const rawName = useStoreState((state: ApplicationStore) => state.settings.data?.name);
    const displayName = !rawName || rawName.toLowerCase() === 'pterodactyl' ? 'ThunderCloud' : rawName;

    const [error, setError] = useState('');
    const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
        general: true,
        management: true,
        mcUtils: true,
        configuration: true,
    });
    const [mobileOpen, setMobileOpen] = useState(false);

    const id = ServerContext.useStoreState((state) => state.server.data?.id);
    const uuid = ServerContext.useStoreState((state) => state.server.data?.uuid);
    const serverData = ServerContext.useStoreState((state) => state.server.data);
    const isDiscordBot = Boolean(serverData && isDiscordBotServer(serverData));
    const inConflictState = ServerContext.useStoreState((state) => state.server.inConflictState);
    const serverId = ServerContext.useStoreState((state) => state.server.data?.internalId);
    const getServer = ServerContext.useStoreActions((actions) => actions.server.getServer);
    const clearServerState = ServerContext.useStoreActions((actions) => actions.clearServerState);

    const to = (value: string, url = false) => {
        if (value === '/') {
            return url ? match.url : match.path;
        }
        return `${(url ? match.url : match.path).replace(/\/*$/, '')}/${value.replace(/^\/+/, '')}`;
    };

    useEffect(
        () => () => {
            clearServerState();
        },
        []
    );

    useEffect(() => {
        setError('');
        getServer(match.params.id).catch((err) => {
            console.error(err);
            setError(httpErrorToHuman(err));
        });
        return () => {
            clearServerState();
        };
    }, [match.params.id]);

    useEffect(() => {
        setMobileOpen(false);
    }, [location.pathname]);

    const collapsed = prefs.sidebarCollapsed && !mobileOpen;

    const handleToggleSidebar = () => {
        if (window.innerWidth < 1024) {
            setMobileOpen((v) => !v);
        } else {
            updatePrefs({ sidebarCollapsed: !prefs.sidebarCollapsed });
        }
    };

    const routeMap = new Map(routes.server.filter((r) => !!r.name).map((r) => [r.path, r]));

    const isGroupActive = (group: NavGroup) =>
        group.paths.some((p) => {
            const target = to(p, true);
            return p === '/' ? location.pathname === target : location.pathname.startsWith(target);
        });

    const serverBody =
        !uuid || !id ? (
            error ? (
                <ServerError message={error} />
            ) : (
                <Spinner size={'large'} centered />
            )
        ) : (
            <>
                <InstallListener />
                <TransferListener />
                <WebsocketHandler />
                {inConflictState && (!rootAdmin || (rootAdmin && !location.pathname.endsWith(`/server/${id}`))) ? (
                    <ConflictStateRenderer />
                ) : (
                    <ErrorBoundary>
                        <TransitionRouter>
                            <Switch location={location}>
                                {routes.server.map(({ path, permission, component: Component }) => (
                                    <PermissionRoute key={path} permission={permission} path={to(path)} exact>
                                        <Spinner.Suspense>
                                            <Component />
                                        </Spinner.Suspense>
                                    </PermissionRoute>
                                ))}
                                <Route path={'*'} component={NotFound} />
                            </Switch>
                        </TransitionRouter>
                    </ErrorBoundary>
                )}
            </>
        );

    return (
        <React.Fragment key={'server-router'}>
            <div className={'hp-shell'}>
                {mobileOpen && (
                    <div className={'hp-mobile-backdrop lg:hidden'} onClick={() => setMobileOpen(false)} />
                )}

                <aside
                    className={`hp-sidebar ${collapsed ? 'hp-sidebar--collapsed' : ''} ${
                        mobileOpen ? 'hp-sidebar--mobile-open' : 'hidden lg:flex'
                    }`}
                >
                    <Link to={'/'} className={'hp-sidebar-brand'} onClick={() => setMobileOpen(false)}>
                        <HyperBrand displayName={displayName} collapsed={collapsed} />
                    </Link>

                    <nav className={'hp-sidebar-nav'}>
                        {GROUPS.map((group) => {
                            const active = isGroupActive(group);
                            const open = openGroups[group.id];
                            const GroupIcon = group.icon;
                            const groupBlock = (
                                <React.Fragment key={group.id}>
                                    <button
                                        type={'button'}
                                        className={`hp-nav-group-btn ${active ? 'is-active' : ''}`}
                                        onClick={() =>
                                            collapsed
                                                ? updatePrefs({ sidebarCollapsed: false })
                                                : setOpenGroups((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
                                        }
                                        title={group.label}
                                    >
                                        <GroupIcon size={16} />
                                        {!collapsed && (
                                            <>
                                                <span style={{ flex: 1 }}>{group.label}</span>
                                                {open ? (
                                                    <ChevronDownIcon size={14} style={{ opacity: 0.78 }} />
                                                ) : (
                                                    <ChevronRightIcon size={14} style={{ opacity: 0.78 }} />
                                                )}
                                            </>
                                        )}
                                    </button>

                                    {!collapsed && open && uuid && id && (
                                        <div className={'hp-nav-sublist'}>
                                            {group.paths.map((p) => {
                                                const route = routeMap.get(p);
                                                if (!route) return null;
                                                const label =
                                                    route.path === '/files'
                                                        ? 'File Manager'
                                                        : route.path === '/activity'
                                                        ? 'Activity Log'
                                                        : route.name;
                                                const SubIcon = SERVER_ICONS[route.path] || SettingsOutlineIcon;
                                                const el = (
                                                    <NavLink
                                                        key={route.path}
                                                        to={to(route.path, true)}
                                                        exact={route.exact}
                                                        className={'hp-nav-subitem'}
                                                        onClick={() => setMobileOpen(false)}
                                                    >
                                                        <SubIcon size={15} />
                                                        <span>{label}</span>
                                                    </NavLink>
                                                );
                                                return route.permission ? (
                                                    <Can key={route.path} action={route.permission} matchAny>
                                                        {el}
                                                    </Can>
                                                ) : (
                                                    el
                                                );
                                            })}
                                        </div>
                                    )}
                                </React.Fragment>
                            );

                            if (group.id === 'general') {
                                return (
                                    <React.Fragment key={group.id}>
                                        {groupBlock}
                                        {/* 2nd slot: Collapsible MC UTILS dropdown group (hidden on Discord bot servers) */}
                                        {!isDiscordBot &&
                                            prefs.addons.mcUtilsEnabled &&
                                            MC_UTIL_ITEMS.some((it) => prefs.addons[it.addonKey]) && (
                                                <Can action={'file.*'} matchAny>
                                                    <>
                                                        <button
                                                            type={'button'}
                                                            className={`hp-nav-group-btn ${
                                                                location.pathname.startsWith(to('/mc-utils', true))
                                                                    ? 'is-active'
                                                                    : ''
                                                            }`}
                                                            onClick={() =>
                                                                collapsed
                                                                    ? updatePrefs({ sidebarCollapsed: false })
                                                                    : setOpenGroups((prev) => ({
                                                                          ...prev,
                                                                          mcUtils: !prev.mcUtils,
                                                                      }))
                                                            }
                                                            title={'Mc Utils'}
                                                        >
                                                            <LayersIcon size={16} />
                                                            {!collapsed && (
                                                                <>
                                                                    <span style={{ flex: 1 }}>Mc Utils</span>
                                                                    {openGroups.mcUtils ? (
                                                                        <ChevronDownIcon
                                                                            size={14}
                                                                            style={{ opacity: 0.78 }}
                                                                        />
                                                                    ) : (
                                                                        <ChevronRightIcon
                                                                            size={14}
                                                                            style={{ opacity: 0.78 }}
                                                                        />
                                                                    )}
                                                                </>
                                                            )}
                                                        </button>

                                                        {!collapsed && openGroups.mcUtils && uuid && id && (
                                                            <div className={'hp-nav-sublist'}>
                                                                {MC_UTIL_ITEMS.filter(
                                                                    (it) => prefs.addons[it.addonKey]
                                                                ).map((it) => {
                                                                    const ItemIcon = it.icon;
                                                                    return (
                                                                        <NavLink
                                                                            key={it.tab}
                                                                            to={to(`/mc-utils/${it.tab}`, true)}
                                                                            className={'hp-nav-subitem'}
                                                                            onClick={() => setMobileOpen(false)}
                                                                        >
                                                                            <ItemIcon size={15} />
                                                                            <span>{it.label}</span>
                                                                        </NavLink>
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                    </>
                                                </Can>
                                            )}
                                    </React.Fragment>
                                );
                            }

                            return groupBlock;
                        })}

                        <div
                            style={{
                                borderTop: '1px solid rgba(255,255,255,0.06)',
                                marginTop: '8px',
                                paddingTop: '8px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '2px',
                            }}
                        >
                            {rootAdmin && serverId && (
                                // eslint-disable-next-line react/jsx-no-target-blank
                                <a
                                    href={`/admin/servers/view/${serverId}`}
                                    target={'_blank'}
                                    className={'hp-nav-item'}
                                    title={'Admin'}
                                >
                                    <ShieldOutlineIcon size={15} />
                                    {!collapsed && <span>Admin</span>}
                                </a>
                            )}
                            <NavLink
                                to={'/'}
                                exact
                                className={'hp-nav-item'}
                                title={'All Servers'}
                                onClick={() => setMobileOpen(false)}
                            >
                                <ArrowLeftOutlineIcon size={15} />
                                {!collapsed && <span>All Servers</span>}
                            </NavLink>
                        </div>
                    </nav>

                    <SidebarUserMenu collapsed={collapsed} />
                </aside>

                <div className={'hp-main'}>
                    <NavigationBar onToggleSidebar={handleToggleSidebar} />
                    <div style={{ flex: 1 }}>{serverBody}</div>
                </div>
            </div>
        </React.Fragment>
    );
};
