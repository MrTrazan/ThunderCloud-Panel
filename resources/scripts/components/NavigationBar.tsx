import React, { useState } from 'react';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import {
    EyeOffOutlineIcon,
    EyeOutlineIcon,
    LogOutOutlineIcon,
    MoonOutlineIcon,
    PanelLeftIcon,
    SearchOutlineIcon,
    SettingsOutlineIcon,
    SunOutlineIcon,
} from '@/components/elements/HyperIcons';
import SearchModal from '@/components/dashboard/search/SearchModal';
import useEventListener from '@/plugins/useEventListener';
import Tooltip from '@/components/elements/tooltip/Tooltip';
import SpinnerOverlay from '@/components/elements/SpinnerOverlay';
import http from '@/api/http';
import { useHyperPrefs } from '@/lib/thundercloud';

interface NavigationBarProps {
    onToggleSidebar?: () => void;
}

export default ({ onToggleSidebar }: NavigationBarProps) => {
    const [prefs, updatePrefs] = useHyperPrefs();
    const rootAdmin = useStoreState((state: ApplicationStore) => Boolean(state.user.data?.rootAdmin));
    const [searchVisible, setSearchVisible] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    useEventListener('keydown', (e: KeyboardEvent) => {
        const tag = ((e.target as HTMLElement)?.tagName || '').toLowerCase();
        if (['input', 'textarea', 'select'].indexOf(tag) < 0) {
            if (prefs.addons.serverSearch && !searchVisible && (e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === 'k' || e.key === '/')) {
                e.preventDefault();
                setSearchVisible(true);
            }
        }
    });

    const onLogout = () => {
        setLoggingOut(true);
        http.post('/auth/logout').finally(() => {
            // @ts-expect-error valid browser navigation
            window.location = '/auth/login';
        });
    };

    return (
        <>
            {loggingOut && <SpinnerOverlay visible fixed />}
            {searchVisible && <SearchModal appear visible={searchVisible} onDismissed={() => setSearchVisible(false)} />}

            <header className={'hp-topbar'}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Tooltip placement={'bottom'} content={'Toggle Sidebar'}>
                        <button
                            type={'button'}
                            className={'hp-topbar-toggle-btn'}
                            onClick={() => {
                                if (onToggleSidebar) {
                                    onToggleSidebar();
                                } else {
                                    updatePrefs({ sidebarCollapsed: !prefs.sidebarCollapsed });
                                }
                            }}
                            aria-label={'Toggle Sidebar'}
                        >
                            <PanelLeftIcon size={16} />
                        </button>
                    </Tooltip>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    {prefs.addons.serverSearch && (
                        <Tooltip placement={'bottom'} content={'Search (Ctrl+K)'}>
                            <button
                                type={'button'}
                                className={'hp-topbar-icon-btn'}
                                onClick={() => setSearchVisible(true)}
                                aria-label={'Search servers'}
                            >
                                <SearchOutlineIcon size={15} />
                            </button>
                        </Tooltip>
                    )}

                    {prefs.addons.catalog?.['light-and-dark-mode'] !== false && (!prefs.enforceTheme || rootAdmin) && (
                        <Tooltip
                            placement={'bottom'}
                            content={prefs.colorMode === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
                        >
                            <button
                                type={'button'}
                                className={`hp-topbar-icon-btn ${prefs.colorMode === 'light' ? 'is-active' : ''}`}
                                onClick={() => updatePrefs({ colorMode: prefs.colorMode === 'light' ? 'dark' : 'light' })}
                                aria-label={'Toggle Dark or Light Mode'}
                            >
                                {prefs.colorMode === 'light' ? <MoonOutlineIcon size={15} /> : <SunOutlineIcon size={15} />}
                            </button>
                        </Tooltip>
                    )}

                    {prefs.addons.privacyModeAddon && (
                        <Tooltip placement={'bottom'} content={prefs.privacyMode ? 'Disable Privacy Mode' : 'Privacy Mode'}>
                            <button
                                type={'button'}
                                className={`hp-topbar-icon-btn ${prefs.privacyMode ? 'is-active' : ''}`}
                                onClick={() => updatePrefs({ privacyMode: !prefs.privacyMode })}
                                aria-label={'Toggle privacy mode'}
                            >
                                {prefs.privacyMode ? <EyeOffOutlineIcon size={15} /> : <EyeOutlineIcon size={15} />}
                            </button>
                        </Tooltip>
                    )}

                    {rootAdmin && (
                        <Tooltip placement={'bottom'} content={'Admin Panel'}>
                            <a
                                href={'/admin'}
                                rel={'noreferrer'}
                                className={'hp-topbar-icon-btn'}
                                aria-label={'Admin Panel'}
                            >
                                <SettingsOutlineIcon size={15} />
                            </a>
                        </Tooltip>
                    )}

                    <Tooltip placement={'bottom'} content={'Sign Out'}>
                        <button
                            type={'button'}
                            className={'hp-topbar-icon-btn hp-topbar-icon-btn--danger'}
                            onClick={onLogout}
                            aria-label={'Sign Out'}
                        >
                            <LogOutOutlineIcon size={15} />
                        </button>
                    </Tooltip>
                </div>
            </header>
        </>
    );
};
