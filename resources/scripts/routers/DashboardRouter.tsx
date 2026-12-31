import React, { useEffect, useState } from 'react';
import { Link, NavLink, Route, Switch } from 'react-router-dom';
import {
    ActivityIcon,
    BookOpenIcon,
    BotOutlineIcon,
    ChevronDownIcon,
    ChevronRightIcon,
    KeyOutlineIcon,
    MegaphoneOutlineIcon,
    ServerStackIcon,
    ShoppingCartOutlineIcon,
    SquareTerminalIcon,
    StatusSquareOutlineIcon,
    TicketOutlineIcon,
    UserOutlineIcon,
    UsersOutlineIcon,
    WalletOutlineIcon,
} from '@/components/elements/HyperIcons';
import HyperBrand from '@/components/elements/HyperBrand';
import { useStoreState } from 'easy-peasy';
import { useLocation } from 'react-router';
import { ApplicationStore } from '@/state';
import NavigationBar from '@/components/NavigationBar';
import SidebarUserMenu from '@/components/SidebarUserMenu';
import DashboardContainer from '@/components/dashboard/DashboardContainer';
import DiscordBotCreatorContainer from '@/components/dashboard/DiscordBotCreatorContainer';
import { NotFound } from '@/components/elements/ScreenBlock';
import TransitionRouter from '@/TransitionRouter';
import Spinner from '@/components/elements/Spinner';
import routes from '@/routers/routes';
import { useHyperPrefs } from '@/lib/thundercloud';

const ACCOUNT_ICONS: Record<string, React.ComponentType<{ size?: number }>> = {
    '/': UserOutlineIcon,
    '/api': KeyOutlineIcon,
    '/ssh': SquareTerminalIcon,
    '/activity': ActivityIcon,
};

const ADMIN_ONLY_PATHS = ['/appearance', '/admin-theme', '/addons'];

export default () => {
    const location = useLocation();
    const [prefs, updatePrefs] = useHyperPrefs();
    const rootAdmin = useStoreState((state: ApplicationStore) => Boolean(state.user.data?.rootAdmin));
    const rawName = useStoreState((state: ApplicationStore) => state.settings.data?.name);
    const displayName = !rawName || rawName.toLowerCase() === 'pterodactyl' ? 'ThunderCloud' : rawName;

    const isAccountRoute = location.pathname.startsWith('/account');

    const [accountOpen, setAccountOpen] = useState(isAccountRoute);
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        if (isAccountRoute) setAccountOpen(true);
    }, [isAccountRoute]);

    useEffect(() => {
        setMobileOpen(false);
    }, [location.pathname]);

    const collapsed = prefs.sidebarCollapsed && !mobileOpen;
    const cfgAllowClient = prefs.addons.configs?.['discord-bot-creator']?.allowClientBotCreation;
    const allowClientBotCreation =
        cfgAllowClient !== false && cfgAllowClient !== 'false' && cfgAllowClient !== 0;
    const showBotCreatorNav =
        prefs.addons.discordBotCreator !== false &&
        prefs.addons.catalog?.['discord-bot-creator'] !== false &&
        (rootAdmin || allowClientBotCreation);

    const handleToggleSidebar = () => {
        if (window.innerWidth < 1024) {
            setMobileOpen((v) => !v);
        } else {
            updatePrefs({ sidebarCollapsed: !prefs.sidebarCollapsed });
        }
    };

    const content = (
        <TransitionRouter>
            <React.Suspense fallback={<Spinner centered />}>
                <Switch location={location}>
                    <Route path={'/'} exact>
                        <DashboardContainer />
                    </Route>
                    <Route path={'/bots/create'} exact>
                        <DiscordBotCreatorContainer />
                    </Route>
                    {routes.account
                        .filter((r) => rootAdmin || !ADMIN_ONLY_PATHS.includes(r.path))
                        .map(({ path, component: Component }) => (
                            <Route key={path} path={`/account/${path}`.replace('//', '/')} exact>
                                <Component />
                            </Route>
                        ))}
                    <Route path={'*'}>
                        <NotFound />
                    </Route>
                </Switch>
            </React.Suspense>
        </TransitionRouter>
    );

    const accountItems = routes.account.filter((r) => !!r.name && !ADMIN_ONLY_PATHS.includes(r.path));

    return (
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
                    <NavLink
                        to={'/'}
                        exact
                        className={'hp-nav-item'}
                        title={'My Servers'}
                        onClick={() => setMobileOpen(false)}
                    >
                        <ServerStackIcon size={15} />
                        {!collapsed && <span>My Servers</span>}
                    </NavLink>

                    {showBotCreatorNav && (
                        <NavLink
                            to={'/bots/create'}
                            exact
                            className={'hp-nav-item'}
                            title={'Create Discord Bot'}
                            onClick={() => setMobileOpen(false)}
                        >
                            <BotOutlineIcon size={15} />
                            {!collapsed && <span>Create Discord Bot</span>}
                        </NavLink>
                    )}

                    {[
                        { label: 'Order Servers', url: prefs.orderServersUrl, Icon: ShoppingCartOutlineIcon },
                        { label: 'Billing & Payments', url: prefs.billingUrl, Icon: WalletOutlineIcon },
                        { label: 'Support Tickets', url: prefs.supportUrl, Icon: TicketOutlineIcon },
                        { label: 'Knowledgebase', url: prefs.knowledgebaseUrl, Icon: BookOpenIcon },
                        { label: 'Announcements', url: prefs.announcementsUrl, Icon: MegaphoneOutlineIcon },
                        { label: 'Server Status', url: prefs.statusUrl, Icon: StatusSquareOutlineIcon },
                        {
                            label: 'Community / Discord',
                            url: prefs.discordUrl?.trim() || 'https://discord.gg/',
                            Icon: UsersOutlineIcon,
                        },
                    ].map(({ label, url, Icon }) => {
                        const trimmed = (url || '').trim();
                        const isExternal = /^https?:\/\//i.test(trimmed);
                        return (
                            <a
                                key={label}
                                href={trimmed || '#'}
                                target={isExternal ? '_blank' : undefined}
                                rel={isExternal ? 'noopener noreferrer' : undefined}
                                className={'hp-nav-item'}
                                title={label}
                                onClick={(e) => {
                                    if (!trimmed) e.preventDefault();
                                    else setMobileOpen(false);
                                }}
                            >
                                <Icon size={15} />
                                {!collapsed && <span>{label}</span>}
                            </a>
                        );
                    })}

                    <div className={'hp-nav-divider'} />

                    {/* Collapsible Account Settings group */}
                    <button
                        type={'button'}
                        className={`hp-nav-group-btn ${isAccountRoute ? 'is-active' : ''}`}
                        onClick={() => (collapsed ? updatePrefs({ sidebarCollapsed: false }) : setAccountOpen((v) => !v))}
                        title={'Account Settings'}
                    >
                        <UserOutlineIcon size={15} />
                        {!collapsed && (
                            <>
                                <span style={{ flex: 1 }}>Account Settings</span>
                                {accountOpen ? (
                                    <ChevronDownIcon size={13} style={{ opacity: 0.75 }} />
                                ) : (
                                    <ChevronRightIcon size={13} style={{ opacity: 0.75 }} />
                                )}
                            </>
                        )}
                    </button>

                    {!collapsed && accountOpen && (
                        <div className={'hp-nav-sublist'}>
                            {accountItems.map(({ path, name, exact = false }) => {
                                const Icon = ACCOUNT_ICONS[path] || UserOutlineIcon;
                                return (
                                    <NavLink
                                        key={path}
                                        to={`/account/${path}`.replace('//', '/')}
                                        exact={exact}
                                        className={'hp-nav-subitem'}
                                        onClick={() => setMobileOpen(false)}
                                    >
                                        <Icon size={14} />
                                        <span>{name}</span>
                                    </NavLink>
                                );
                            })}
                        </div>
                    )}
                </nav>

                <SidebarUserMenu collapsed={collapsed} />
            </aside>

            <div className={'hp-main'}>
                <NavigationBar onToggleSidebar={handleToggleSidebar} />
                <div style={{ flex: 1 }}>{content}</div>
            </div>
        </div>
    );
};
