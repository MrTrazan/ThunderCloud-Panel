import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ITerminalOptions, Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { SearchAddon } from 'xterm-addon-search';
import { SearchBarAddon } from 'xterm-addon-search-bar';
import { WebLinksAddon } from 'xterm-addon-web-links';
import { Unicode11Addon } from 'xterm-addon-unicode11';
import { ScrollDownHelperAddon } from '@/plugins/XtermScrollDownHelperAddon';
import SpinnerOverlay from '@/components/elements/SpinnerOverlay';
import { ServerContext } from '@/state/server';
import { usePermissions } from '@/plugins/usePermissions';
import { theme as th } from 'twin.macro';
import useEventListener from '@/plugins/useEventListener';
import { debounce } from 'debounce';
import { usePersistedState } from '@/plugins/usePersistedState';
import { SocketEvent, SocketRequest } from '@/components/server/events';
import { getAddonConfig, useHyperPrefs } from '@/lib/thundercloud';
import classNames from 'classnames';
import { ChevronDoubleRightIcon } from '@heroicons/react/solid';

import 'xterm/css/xterm.css';
import styles from './style.module.css';

const terminalTheme = {
    background: '#0e0d0c',
    cursor: 'transparent',
    black: '#0e0d0c',
    red: '#ef4444',
    green: '#22c55e',
    yellow: '#eab308',
    blue: '#3b82f6',
    magenta: '#c084fc',
    cyan: '#06b6d4',
    white: '#e4e4e7',
    brightBlack: 'rgba(255, 255, 255, 0.28)',
    brightRed: '#f87171',
    brightGreen: '#4ade80',
    brightYellow: '#facc15',
    brightBlue: '#60a5fa',
    brightMagenta: '#d8b4fe',
    brightCyan: '#22d3ee',
    brightWhite: '#ffffff',
    selection: 'rgba(255, 255, 255, 0.22)',
};

const terminalProps: ITerminalOptions = {
    disableStdin: true,
    cursorStyle: 'underline',
    allowTransparency: true,
    fontSize: 14,
    lineHeight: 1.28,
    fontFamily: th('fontFamily.mono'),
    rows: 24,
    theme: terminalTheme,
};

export default () => {
    const TERMINAL_PRELUDE = '\u001b[1m\u001b[33mcontainer@panel~ \u001b[0m';
    const ref = useRef<HTMLDivElement>(null);
    const terminal = useMemo(() => new Terminal({ ...terminalProps }), []);
    const fitAddon = new FitAddon();
    const searchAddon = new SearchAddon();
    const searchBar = new SearchBarAddon({ searchAddon });
    const webLinksAddon = new WebLinksAddon();
    const unicode11Addon = new Unicode11Addon();
    const scrollDownHelperAddon = new ScrollDownHelperAddon();
    const { connected, instance } = ServerContext.useStoreState((state) => state.socket);
    const [canSendCommands] = usePermissions(['control.console']);
    const serverId = ServerContext.useStoreState((state) => state.server.data!.id);
    const isTransferring = ServerContext.useStoreState((state) => state.server.data!.isTransferring);
    const [history, setHistory] = usePersistedState<string[]>(`${serverId}:command_history`, []);
    const [historyIndex, setHistoryIndex] = useState(-1);
    const [prefs] = useHyperPrefs();
    const filterCfg = getAddonConfig<{ defaultFilters?: string; showBar?: boolean }>(prefs, 'console-filters');
    const replacerCfg = getAddonConfig<{ defaultRules?: string; allowUserRules?: boolean }>(
        prefs,
        'console-text-replacer'
    );
    const historyCfg = getAddonConfig<{ maxHistory?: number }>(prefs, 'command-history');
    const pasteCfg = getAddonConfig<{ buttonLabel?: string; maxLines?: number }>(prefs, 'paste-rs-log-sharing');

    const defaultCopyLabel = (typeof pasteCfg.buttonLabel === 'string' && pasteCfg.buttonLabel.trim()) || 'Copy Log';
    const maxLogLines = Math.max(100, Math.min(2000, Number(pasteCfg.maxLines) || 600));
    const maxHistoryCount = Math.max(5, Math.min(200, Number(historyCfg.maxHistory) || 32));
    const showFilterBar = prefs.addons.consoleFilters && filterCfg.showBar !== false;
    const textReplacerEnabled = prefs.addons.catalog?.['console-text-replacer'] !== false;
    const showReplacerInput = textReplacerEnabled && replacerCfg.allowUserRules !== false;

    const [noiseFilter, setNoiseFilter] = useState('');
    const [replaceRule, setReplaceRule] = usePersistedState<string>(`${serverId}:console_replace`, '');
    const [copyLabel, setCopyLabel] = useState(defaultCopyLabel);
    const noiseFilterRef = useRef('');
    const replaceRuleRef = useRef('');
    const logBufferRef = useRef<string[]>([]);

    useEffect(() => {
        setCopyLabel(defaultCopyLabel);
    }, [defaultCopyLabel]);

    useEffect(() => {
        const fs = Math.max(11, Math.min(20, Number(prefs.consoleFontSize) || 14));
        if (terminal.options.fontSize !== fs) {
            terminal.options.fontSize = fs;
            if (terminal.element) {
                try {
                    fitAddon.fit();
                } catch {
                    // ignore fit before mount
                }
            }
        }
    }, [prefs.consoleFontSize, terminal]);

    useEffect(() => {
        noiseFilterRef.current = prefs.addons.consoleFilters
            ? [filterCfg.defaultFilters || '', noiseFilter].filter(Boolean).join(',')
            : '';
    }, [noiseFilter, filterCfg.defaultFilters, prefs.addons.consoleFilters]);

    useEffect(() => {
        replaceRuleRef.current = textReplacerEnabled
            ? [replacerCfg.defaultRules || '', replaceRule || ''].filter(Boolean).join('\n')
            : '';
    }, [replaceRule, replacerCfg.defaultRules, textReplacerEnabled]);
    const zIndex = `
    .xterm-search-bar__addon {
        z-index: 10;
    }`;

    const handleConsoleOutput = (line: string, prelude = false) => {
        const clean = line.replace(/(?:\r\n|\r|\n)$/im, '');
        // eslint-disable-next-line no-control-regex
        const plain = clean.replace(/\u001b\[[0-9;]*m/g, '');
        logBufferRef.current.push(plain);
        if (logBufferRef.current.length > maxLogLines) {
            logBufferRef.current.splice(0, logBufferRef.current.length - maxLogLines);
        }
        const filters = noiseFilterRef.current
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);
        if (filters.length > 0 && filters.some((f) => plain.toLowerCase().includes(f))) {
            return;
        }
        let outputLine = clean;
        const rules = replaceRuleRef.current
            .split(/\r?\n/)
            .map((r) => r.trim())
            .filter((r) => r.includes('=>'));
        for (const rule of rules) {
            const [rawFrom, ...rest] = rule.split('=>');
            const from = rawFrom.trim();
            const to = rest.join('=>').trim();
            if (from) {
                outputLine = outputLine.split(from).join(to);
            }
        }
        terminal.writeln((prelude ? TERMINAL_PRELUDE : '') + outputLine + '\u001b[0m');
    };

    const handleCopyLogs = async () => {
        try {
            await navigator.clipboard.writeText(logBufferRef.current.join('\n'));
            setCopyLabel('Copied!');
            setTimeout(() => setCopyLabel(defaultCopyLabel), 1800);
        } catch {
            setCopyLabel('Copy failed');
            setTimeout(() => setCopyLabel(defaultCopyLabel), 1800);
        }
    };

    const handleTransferStatus = (status: string) => {
        if (status === 'failure') {
            terminal.writeln(TERMINAL_PRELUDE + 'Transfer has failed.\u001b[0m');
        }
    };

    const handleDaemonErrorOutput = (line: string) =>
        terminal.writeln(TERMINAL_PRELUDE + '\u001b[1m\u001b[41m' + line.replace(/(?:\r\n|\r|\n)$/im, '') + '\u001b[0m');

    const handlePowerChangeEvent = (state: string) =>
        terminal.writeln(TERMINAL_PRELUDE + 'Server marked as ' + state + '...\u001b[0m');

    const handleCommandKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (prefs.addons.commandHistory && e.key === 'ArrowUp') {
            const newIndex = Math.min(historyIndex + 1, history!.length - 1);
            setHistoryIndex(newIndex);
            e.currentTarget.value = history![newIndex] || '';
            e.preventDefault();
        }
        if (prefs.addons.commandHistory && e.key === 'ArrowDown') {
            const newIndex = Math.max(historyIndex - 1, -1);
            setHistoryIndex(newIndex);
            e.currentTarget.value = history![newIndex] || '';
        }
        const command = e.currentTarget.value;
        if (e.key === 'Enter' && command.length > 0) {
            if (prefs.addons.commandHistory) {
                setHistory((prevHistory) => [command, ...prevHistory!].slice(0, maxHistoryCount));
                setHistoryIndex(-1);
            }
            instance && instance.send('send command', command);
            e.currentTarget.value = '';
        }
    };

    useEffect(() => {
        if (connected && ref.current && !terminal.element) {
            terminal.loadAddon(fitAddon);
            terminal.loadAddon(searchAddon);
            terminal.loadAddon(searchBar);
            terminal.loadAddon(webLinksAddon);
            terminal.loadAddon(unicode11Addon);
            terminal.loadAddon(scrollDownHelperAddon);

            terminal.open(ref.current);
            terminal.unicode.activeVersion = '11';
            fitAddon.fit();
            searchBar.addNewStyle(zIndex);

            terminal.attachCustomKeyEventHandler((e: KeyboardEvent) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
                    document.execCommand('copy');
                    return false;
                } else if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
                    e.preventDefault();
                    searchBar.show();
                    return false;
                } else if (e.key === 'Escape') {
                    searchBar.hidden();
                }
                return true;
            });
        }
    }, [terminal, connected]);

    useEventListener(
        'resize',
        debounce(() => {
            if (terminal.element) {
                fitAddon.fit();
            }
        }, 100)
    );

    useEffect(() => {
        const listeners: Record<string, (s: string) => void> = {
            [SocketEvent.STATUS]: handlePowerChangeEvent,
            [SocketEvent.CONSOLE_OUTPUT]: handleConsoleOutput,
            [SocketEvent.INSTALL_OUTPUT]: handleConsoleOutput,
            [SocketEvent.TRANSFER_LOGS]: handleConsoleOutput,
            [SocketEvent.TRANSFER_STATUS]: handleTransferStatus,
            [SocketEvent.DAEMON_MESSAGE]: (line) => handleConsoleOutput(line, true),
            [SocketEvent.DAEMON_ERROR]: handleDaemonErrorOutput,
        };

        if (connected && instance) {
            if (!isTransferring) {
                terminal.clear();
            }
            Object.keys(listeners).forEach((key: string) => {
                instance.addListener(key, listeners[key]);
            });
            instance.send(SocketRequest.SEND_LOGS);
        }

        return () => {
            if (instance) {
                Object.keys(listeners).forEach((key: string) => {
                    instance.removeListener(key, listeners[key]);
                });
            }
        };
    }, [connected, instance]);

    return (
        <div className={classNames(styles.terminal, 'relative')}>
            <SpinnerOverlay visible={!connected} size={'large'} />
            {(showFilterBar || prefs.addons.pasteRsSharing || showReplacerInput) && (
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '8px 12px',
                        backgroundColor: 'rgba(12, 10, 9, 0.92)',
                        borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                        flexWrap: 'wrap',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 280px', flexWrap: 'wrap' }}>
                        {showFilterBar && (
                            <input
                                type={'text'}
                                value={noiseFilter}
                                onChange={(e) => setNoiseFilter(e.target.value)}
                                placeholder={'Console Filter: hide lines containing (comma-separated)...'}
                                aria-label={'Console noise filter'}
                                style={{
                                    height: '36px',
                                    padding: '0 12px',
                                    fontSize: '13.5px',
                                    flex: '1 1 240px',
                                    maxWidth: '420px',
                                }}
                            />
                        )}
                        {showReplacerInput && (
                            <input
                                type={'text'}
                                value={replaceRule || ''}
                                onChange={(e) => setReplaceRule(e.target.value)}
                                placeholder={'Replace: old => new'}
                                aria-label={'Console text replacer'}
                                title={'Swap text in console output using format: old => new'}
                                style={{
                                    height: '36px',
                                    padding: '0 12px',
                                    fontSize: '13.5px',
                                    flex: '0 1 230px',
                                }}
                            />
                        )}
                    </div>
                    {prefs.addons.pasteRsSharing && (
                        <button
                            type={'button'}
                            className={'hp-btn-dark'}
                            onClick={handleCopyLogs}
                            style={{ padding: '6px 14px', fontSize: '12.5px', borderRadius: '6px' }}
                        >
                            {copyLabel}
                        </button>
                    )}
                </div>
            )}
            <div className={classNames(styles.container, styles.overflows_container)}>
                <div className={'h-full'}>
                    <div id={styles.terminal} ref={ref} />
                </div>
            </div>
            {canSendCommands && (
                <div className={classNames('relative', styles.overflows_container)}>
                    <input
                        className={classNames('peer', styles.command_input)}
                        type={'text'}
                        placeholder={'Type a command...'}
                        aria-label={'Console command input.'}
                        disabled={!instance || !connected}
                        onKeyDown={handleCommandKeyDown}
                        autoCorrect={'off'}
                        autoCapitalize={'none'}
                    />
                    <div className={styles.command_icon}>
                        <ChevronDoubleRightIcon className={'w-5 h-5'} />
                    </div>
                </div>
            )}
        </div>
    );
};
