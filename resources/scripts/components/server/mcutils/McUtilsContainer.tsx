import React, { useCallback, useEffect, useState } from 'react';
import { useHistory, useParams } from 'react-router-dom';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import PageHeader from '@/components/elements/PageHeader';
import ServerHeaderBar from '@/components/server/ServerHeaderBar';
import {
    DownloadOutlineIcon,
    LayersIcon,
    SearchOutlineIcon,
    SettingsOutlineIcon,
    TrashOutlineIcon,
} from '@/components/elements/HyperIcons';
import PlayerManagerTab from '@/components/server/mcutils/PlayerManagerTab';
import { ServerContext } from '@/state/server';
import { getAddonConfig, useHyperPrefs } from '@/lib/thundercloud';
import http, { httpErrorToHuman } from '@/api/http';
import getFileContents from '@/api/server/files/getFileContents';
import saveFileContents from '@/api/server/files/saveFileContents';
import loadDirectory, { FileObject } from '@/api/server/files/loadDirectory';
import renameFiles from '@/api/server/files/renameFiles';
import deleteFiles from '@/api/server/files/deleteFiles';

type TabId = 'players' | 'properties' | 'plugins' | 'mods' | 'versions' | 'url';

interface PropEntry {
    key: string;
    value: string;
    comment?: string;
}

interface ModrinthHit {
    project_id: string;
    slug: string;
    title: string;
    description: string;
    author: string;
    icon_url?: string;
    downloads: number;
}

interface ModrinthVersion {
    id: string;
    name: string;
    version_number: string;
    game_versions: string[];
    loaders: string[];
    files: { url: string; filename: string; primary?: boolean; size?: number }[];
}

interface McJarsBuildEntry {
    version: string;
    type: string;
    java?: number;
    jarUrl?: string;
    buildName?: string;
    created?: string;
}

const SELECT_OPTIONS: Record<string, string[]> = {
    gamemode: ['survival', 'creative', 'adventure', 'spectator'],
    difficulty: ['peaceful', 'easy', 'normal', 'hard'],
    'level-type': ['minecraft:normal', 'minecraft:flat', 'minecraft:large_biomes', 'minecraft:amplified'],
};

const FRIENDLY_LABELS: Record<string, string> = {
    motd: 'Server MOTD',
    'max-players': 'Max Players',
    'server-port': 'Server Port',
    'online-mode': 'Online Mode (Mojang Auth)',
    'white-list': 'Whitelist Enabled',
    'enforce-whitelist': 'Enforce Whitelist',
    pvp: 'PvP Combat',
    difficulty: 'Difficulty',
    gamemode: 'Default Gamemode',
    'force-gamemode': 'Force Gamemode',
    hardcore: 'Hardcore Mode',
    'allow-flight': 'Allow Flight',
    'allow-nether': 'Allow Nether',
    'view-distance': 'View Distance (chunks)',
    'simulation-distance': 'Simulation Distance',
    'spawn-protection': 'Spawn Protection Radius',
    'level-name': 'World Name',
    'level-seed': 'World Seed',
    'level-type': 'World Type',
    'enable-command-block': 'Command Blocks',
    'enable-rcon': 'Enable RCON',
    'spawn-monsters': 'Spawn Monsters',
    'spawn-animals': 'Spawn Animals',
    'spawn-npcs': 'Spawn Villagers',
    'generate-structures': 'Generate Structures',
};

const MC_TYPES = ['PAPER', 'PURPUR', 'FABRIC', 'FORGE', 'NEOFORGE', 'VANILLA', 'VELOCITY', 'SPIGOT'] as const;

function parseProperties(raw: string): PropEntry[] {
    const lines = raw.split(/\r?\n/);
    const entries: PropEntry[] = [];
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) {
            entries.push({ key: '', value: '', comment: line });
            continue;
        }
        const idx = line.indexOf('=');
        if (idx === -1) {
            entries.push({ key: '', value: '', comment: line });
            continue;
        }
        entries.push({
            key: line.slice(0, idx).trim(),
            value: line.slice(idx + 1),
        });
    }
    return entries;
}

function serializeProperties(entries: PropEntry[]): string {
    return entries.map((e) => (e.key ? `${e.key}=${e.value}` : e.comment ?? '')).join('\n');
}

function formatDownloads(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
    return String(n);
}

export default function McUtilsContainer() {
    const [prefs] = useHyperPrefs();
    const pluginCfg = getAddonConfig<{ resultsLimit?: number }>(prefs, 'plugin-manager');
    const modCfg = getAddonConfig<{ defaultLoader?: string; resultsLimit?: number }>(prefs, 'mod-manager');
    const verCfg = getAddonConfig<{ defaultType?: string; allowedTypes?: string }>(prefs, 'version-manager');
    const propsCfg = getAddonConfig<{ lockedKeys?: string }>(prefs, 'properties-editor');
    const urlCfg = getAddonConfig<{ defaultDirectory?: string; allowedExtensions?: string; allowHttp?: boolean }>(
        prefs,
        'upload-from-url'
    );

    const allowedMcTypes =
        typeof verCfg.allowedTypes === 'string' && verCfg.allowedTypes.trim()
            ? verCfg.allowedTypes
                  .split(',')
                  .map((s) => s.trim().toUpperCase())
                  .filter((s): s is (typeof MC_TYPES)[number] => (MC_TYPES as readonly string[]).includes(s))
            : [...MC_TYPES];
    const effectiveMcTypes = allowedMcTypes.length > 0 ? allowedMcTypes : [...MC_TYPES];
    const defaultMcType = effectiveMcTypes.includes((verCfg.defaultType || '').toUpperCase() as (typeof MC_TYPES)[number])
        ? ((verCfg.defaultType || '').toUpperCase() as (typeof MC_TYPES)[number])
        : effectiveMcTypes[0];
    const lockedPropSet = new Set(
        (propsCfg.lockedKeys || '')
            .split(',')
            .map((k) => k.trim().toLowerCase())
            .filter(Boolean)
    );

    const history = useHistory();
    const { tab: routeTab } = useParams<{ tab?: string }>();
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const id = ServerContext.useStoreState((state) => state.server.data!.id);

    const tabs: { id: TabId; label: string; enabled: boolean }[] = [
        { id: 'players', label: 'Player Manager', enabled: prefs.addons.playerManager },
        { id: 'plugins', label: 'Plugin Manager', enabled: prefs.addons.pluginManager },
        { id: 'mods', label: 'Mod Manager', enabled: prefs.addons.modManager },
        { id: 'versions', label: 'Version Manager', enabled: prefs.addons.versionManager },
        { id: 'properties', label: 'Properties Editor', enabled: prefs.addons.propertiesEditor },
        { id: 'url', label: 'Upload from URL', enabled: prefs.addons.uploadFromUrl },
    ];
    const enabledTabs = tabs.filter((t) => t.enabled);
    const matchedRouteTab = enabledTabs.find((t) => t.id === routeTab)?.id;
    const [activeTab, setActiveTab] = useState<TabId>(matchedRouteTab || enabledTabs[0]?.id || 'plugins');
    const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

    useEffect(() => {
        if (matchedRouteTab && matchedRouteTab !== activeTab) {
            setBanner(null);
            setActiveTab(matchedRouteTab);
        }
    }, [matchedRouteTab]);

    useEffect(() => {
        if (enabledTabs.length > 0 && !enabledTabs.some((t) => t.id === activeTab)) {
            setActiveTab(enabledTabs[0].id);
        }
    }, [enabledTabs.map((t) => t.id).join(',')]);

    // Properties Editor state
    const [propsEntries, setPropsEntries] = useState<PropEntry[]>([]);
    const [propsFilter, setPropsFilter] = useState('');
    const [propsLoading, setPropsLoading] = useState(false);
    const [propsSaving, setPropsSaving] = useState(false);

    const loadProps = useCallback(async () => {
        setPropsLoading(true);
        setBanner(null);
        try {
            const raw = await getFileContents(uuid, '/server.properties');
            setPropsEntries(parseProperties(raw));
        } catch (err) {
            setBanner({ kind: 'err', text: `Could not read /server.properties: ${httpErrorToHuman(err)}` });
        } finally {
            setPropsLoading(false);
        }
    }, [uuid]);

    const saveProps = async () => {
        setPropsSaving(true);
        setBanner(null);
        try {
            await saveFileContents(uuid, '/server.properties', serializeProperties(propsEntries));
            setBanner({ kind: 'ok', text: 'Saved /server.properties! Restart your server to apply changes.' });
        } catch (err) {
            setBanner({ kind: 'err', text: `Failed to save /server.properties: ${httpErrorToHuman(err)}` });
        } finally {
            setPropsSaving(false);
        }
    };

    // Plugin / Mod Manager state (Modrinth live API + real Wings files/pull)
    const [mrQuery, setMrQuery] = useState('');
    const [mrLoader, setMrLoader] = useState(
        typeof modCfg.defaultLoader === 'string' && modCfg.defaultLoader ? modCfg.defaultLoader : 'fabric'
    );
    const [mrHits, setMrHits] = useState<ModrinthHit[]>([]);
    const [mrLoading, setMrLoading] = useState(false);
    const [installedFiles, setInstalledFiles] = useState<FileObject[]>([]);
    const [pullingId, setPullingId] = useState('');

    const currentFolder = activeTab === 'plugins' ? '/plugins' : '/mods';

    const loadInstalled = useCallback(async () => {
        if (activeTab !== 'plugins' && activeTab !== 'mods') return;
        try {
            const list = await loadDirectory(uuid, currentFolder);
            setInstalledFiles(list.filter((f) => f.isFile && /\.jar(\.disabled)?$/i.test(f.name)));
        } catch {
            setInstalledFiles([]);
        }
    }, [uuid, activeTab, currentFolder]);

    const searchModrinth = useCallback(
        async (queryOverride?: string) => {
            if (activeTab !== 'plugins' && activeTab !== 'mods') return;
            setMrLoading(true);
            setBanner(null);
            try {
                const q = (queryOverride ?? mrQuery).trim();
                const facets: string[][] = [[`project_type:${activeTab === 'plugins' ? 'plugin' : 'mod'}`]];
                if (activeTab === 'mods' && mrLoader !== 'all') {
                    facets.push([`categories:${mrLoader}`]);
                }
                const limitNum =
                    activeTab === 'plugins'
                        ? Math.max(6, Math.min(30, Number(pluginCfg.resultsLimit) || 12))
                        : Math.max(6, Math.min(30, Number(modCfg.resultsLimit) || 12));
                const url = `https://api.modrinth.com/v2/search?limit=${limitNum}&query=${encodeURIComponent(
                    q
                )}&facets=${encodeURIComponent(JSON.stringify(facets))}`;
                const res = await fetch(url);
                if (!res.ok) throw new Error(`Modrinth HTTP ${res.status}`);
                const data = await res.json();
                setMrHits(Array.isArray(data.hits) ? data.hits : []);
            } catch (err) {
                setBanner({ kind: 'err', text: `Modrinth search failed: ${httpErrorToHuman(err)}` });
            } finally {
                setMrLoading(false);
            }
        },
        [activeTab, mrQuery, mrLoader]
    );

    const installFromModrinth = async (hit: ModrinthHit) => {
        setPullingId(hit.project_id);
        setBanner(null);
        try {
            const params = activeTab === 'mods' && mrLoader !== 'all' ? `?loaders=${encodeURIComponent(JSON.stringify([mrLoader]))}` : '';
            const res = await fetch(`https://api.modrinth.com/v2/project/${encodeURIComponent(hit.slug)}/version${params}`);
            if (!res.ok) throw new Error(`Could not fetch versions (HTTP ${res.status})`);
            const versions: ModrinthVersion[] = await res.json();
            const picked = versions.find((v) => v.files?.length > 0);
            const file = picked?.files.find((f) => f.primary) || picked?.files[0];
            if (!file?.url) throw new Error('No downloadable JAR found for this project.');
            await http.post(`/api/client/servers/${uuid}/files/pull`, {
                url: file.url,
                directory: currentFolder,
                filename: file.filename,
                foreground: true,
            });
            setBanner({ kind: 'ok', text: `Installed ${file.filename} into ${currentFolder}.` });
            loadInstalled();
        } catch (err) {
            setBanner({ kind: 'err', text: `Install failed: ${httpErrorToHuman(err)}` });
        } finally {
            setPullingId('');
        }
    };

    const toggleJarDisabled = async (file: FileObject) => {
        const nextName = file.name.endsWith('.disabled') ? file.name.replace(/\.disabled$/i, '') : `${file.name}.disabled`;
        try {
            await renameFiles(uuid, currentFolder, [{ from: file.name, to: nextName }]);
            setBanner({ kind: 'ok', text: `${nextName.endsWith('.disabled') ? 'Disabled' : 'Enabled'} ${file.name}.` });
            loadInstalled();
        } catch (err) {
            setBanner({ kind: 'err', text: httpErrorToHuman(err) });
        }
    };

    const removeJar = async (file: FileObject) => {
        try {
            await deleteFiles(uuid, currentFolder, [file.name]);
            setBanner({ kind: 'ok', text: `Deleted ${file.name} from ${currentFolder}.` });
            loadInstalled();
        } catch (err) {
            setBanner({ kind: 'err', text: httpErrorToHuman(err) });
        }
    };

    // Version Manager state (mcjars.app v2 live API)
    const [verType, setVerType] = useState<(typeof MC_TYPES)[number]>(defaultMcType);
    const [verRows, setVerRows] = useState<McJarsBuildEntry[]>([]);
    const [verLoading, setVerLoading] = useState(false);

    const loadVersions = useCallback(async () => {
        setVerLoading(true);
        setBanner(null);
        try {
            const res = await fetch(`https://versions.mcjars.app/api/v2/builds/${verType}`);
            if (!res.ok) throw new Error(`MCJars HTTP ${res.status}`);
            const data = await res.json();
            const map = data?.builds || {};
            const list: McJarsBuildEntry[] = Object.keys(map)
                .map((ver) => {
                    const entry = map[ver];
                    return {
                        version: ver,
                        type: entry?.type || 'RELEASE',
                        java: entry?.java,
                        jarUrl: entry?.latest?.jarUrl || '',
                        buildName: entry?.latest?.name || '',
                        created: entry?.created || '',
                    };
                })
                .filter((x) => !!x.jarUrl)
                .reverse()
                .slice(0, 24);
            setVerRows(list);
        } catch (err) {
            setBanner({ kind: 'err', text: `Version fetch failed: ${httpErrorToHuman(err)}` });
        } finally {
            setVerLoading(false);
        }
    }, [verType]);

    const pullServerJar = async (row: McJarsBuildEntry) => {
        if (!row.jarUrl) return;
        setPullingId(`${verType}-${row.version}`);
        setBanner(null);
        try {
            const rootEntries = await loadDirectory(uuid, '/').catch(() => [] as FileObject[]);
            if (rootEntries.some((f) => f.isFile && f.name === 'server.jar')) {
                await deleteFiles(uuid, '/', ['server.jar']).catch(() => undefined);
            }
            await http.post(`/api/client/servers/${uuid}/files/pull`, {
                url: row.jarUrl,
                directory: '/',
                filename: 'server.jar',
                use_header: false,
                foreground: false,
            });
            setBanner({
                kind: 'ok',
                text: `Downloading ${verType} ${row.version} directly as /server.jar — wait a few seconds before starting your server.`,
            });
        } catch (err) {
            setBanner({ kind: 'err', text: `Jar download failed: ${httpErrorToHuman(err)}` });
        } finally {
            setPullingId('');
        }
    };

    // Upload from URL state
    const [directUrl, setDirectUrl] = useState('');
    const [directDir, setDirectDir] = useState(
        typeof urlCfg.defaultDirectory === 'string' && urlCfg.defaultDirectory.trim()
            ? urlCfg.defaultDirectory.trim()
            : '/plugins'
    );
    const [directName, setDirectName] = useState('');
    const [directBusy, setDirectBusy] = useState(false);

    const submitDirectPull = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmedUrl = directUrl.trim();
        if (!trimmedUrl) return;
        if (urlCfg.allowHttp === false && /^http:\/\//i.test(trimmedUrl)) {
            setBanner({ kind: 'err', text: 'Only https:// URLs are allowed by the panel administrator.' });
            return;
        }
        const exts = (urlCfg.allowedExtensions || '')
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);
        if (exts.length > 0) {
            const targetCheck = (directName.trim() || trimmedUrl.split('?')[0]).toLowerCase();
            if (!exts.some((ext) => targetCheck.endsWith(ext))) {
                setBanner({ kind: 'err', text: `Only these file extensions are allowed: ${exts.join(', ')}` });
                return;
            }
        }
        setDirectBusy(true);
        setBanner(null);
        try {
            await http.post(`/api/client/servers/${uuid}/files/pull`, {
                url: trimmedUrl,
                directory: directDir.trim() || '/',
                filename: directName.trim() || undefined,
                foreground: false,
            });
            setBanner({ kind: 'ok', text: `Queued remote file pull into ${directDir.trim() || '/'}. Check File Manager in a moment.` });
            setDirectUrl('');
            setDirectName('');
        } catch (err) {
            setBanner({ kind: 'err', text: httpErrorToHuman(err) });
        } finally {
            setDirectBusy(false);
        }
    };

    useEffect(() => {
        if (activeTab === 'properties' && propsEntries.length === 0) loadProps();
        if (activeTab === 'plugins' || activeTab === 'mods') {
            loadInstalled();
            searchModrinth('');
        }
        if (activeTab === 'versions') loadVersions();
    }, [activeTab, verType, mrLoader]);

    if (!prefs.addons.mcUtilsEnabled || enabledTabs.length === 0) {
        return (
            <ServerContentBlock title={'Mc Utils'}>
                <PageHeader
                    icon={<LayersIcon size={17} />}
                    title={'Minecraft Utilities'}
                    subtitle={'This module is currently disabled in /admin/addons.'}
                />
                <ServerHeaderBar />
                <div className={'hp-card'} style={{ padding: '28px', textAlign: 'center', color: '#a1a1aa', fontSize: '14px' }}>
                    Enable <strong>Mc Utils</strong> and its submodules inside <strong>Admin Panel &rarr; Addon Manager</strong> to use these tools.
                </div>
            </ServerContentBlock>
        );
    }

    const visibleProps = propsEntries
        .map((entry, idx) => ({ entry, idx }))
        .filter(({ entry }) => {
            if (!entry.key) return false;
            const q = propsFilter.trim().toLowerCase();
            if (!q) return true;
            const label = (FRIENDLY_LABELS[entry.key] || '').toLowerCase();
            return entry.key.toLowerCase().includes(q) || label.includes(q) || entry.value.toLowerCase().includes(q);
        });

    return (
        <ServerContentBlock title={'Mc Utils'}>
            <PageHeader
                icon={<LayersIcon size={17} />}
                title={'Minecraft Utilities'}
                subtitle={'Properties Editor, Plugin & Mod Managers, Version Manager, and direct URL pull.'}
            />
            <ServerHeaderBar />

            {/* Tab Strip */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
                {enabledTabs.map((t) => (
                    <button
                        key={t.id}
                        type={'button'}
                        onClick={() => {
                            setBanner(null);
                            setActiveTab(t.id);
                            history.replace(`/server/${id}/mc-utils/${t.id}`);
                        }}
                        className={`${activeTab === t.id ? 'hp-btn-primary' : 'hp-btn-dark'} hp-sorter-btn`}
                        style={{ padding: '9px 16px', fontSize: '13.5px' }}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {banner && (
                <div
                    className={'hp-card'}
                    style={{
                        padding: '12px 16px',
                        marginBottom: '16px',
                        fontSize: '13.5px',
                        borderColor: banner.kind === 'ok' ? 'rgba(34,197,94,0.45)' : 'rgba(239,68,68,0.5)',
                        backgroundColor: banner.kind === 'ok' ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)',
                        color: banner.kind === 'ok' ? '#86efac' : '#fca5a5',
                    }}
                >
                    {banner.text}
                </div>
            )}

            {/* PLAYER MANAGER */}
            {activeTab === 'players' && <PlayerManagerTab onBanner={setBanner} />}

            {/* PROPERTIES EDITOR */}
            {activeTab === 'properties' && (
                <div className={'hp-card'} style={{ padding: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 260px' }}>
                            <SettingsOutlineIcon size={17} style={{ color: 'var(--hp-primary)' }} />
                            <input
                                type={'text'}
                                value={propsFilter}
                                onChange={(e) => setPropsFilter(e.target.value)}
                                placeholder={'Filter server.properties keys...'}
                                style={{ height: '40px', padding: '0 12px', fontSize: '13.5px', width: '100%', maxWidth: '340px' }}
                            />
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button type={'button'} className={'hp-btn-dark'} onClick={loadProps} disabled={propsLoading}>
                                {propsLoading ? 'Loading...' : 'Reload'}
                            </button>
                            <button type={'button'} className={'hp-btn-primary'} onClick={saveProps} disabled={propsSaving || propsLoading}>
                                {propsSaving ? 'Saving...' : 'Save server.properties'}
                            </button>
                        </div>
                    </div>

                    {propsLoading ? (
                        <div style={{ padding: '28px', textAlign: 'center', color: '#a1a1aa' }}>Reading /server.properties...</div>
                    ) : visibleProps.length === 0 ? (
                        <div style={{ padding: '28px', textAlign: 'center', color: '#a1a1aa', fontSize: '13.5px' }}>
                            No matching properties loaded. Start the server once to generate <code>server.properties</code>, then click Reload.
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
                            {visibleProps.map(({ entry, idx }) => {
                                const isBool = entry.value === 'true' || entry.value === 'false';
                                const options = SELECT_OPTIONS[entry.key];
                                const isLocked = lockedPropSet.has(entry.key.toLowerCase());
                                return (
                                    <div
                                        key={`${entry.key}-${idx}`}
                                        style={{
                                            padding: '12px 14px',
                                            borderRadius: '10px',
                                            backgroundColor: 'rgba(12,10,9,0.75)',
                                            border: '1px solid rgba(255,255,255,0.07)',
                                            opacity: isLocked ? 0.72 : 1,
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '7px',
                                        }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                                            <div>
                                                <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#fff', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                    <span>{FRIENDLY_LABELS[entry.key] || entry.key}</span>
                                                    {isLocked && (
                                                        <span className={'hp-chip'} style={{ fontSize: '10px', padding: '1px 6px' }}>
                                                            LOCKED
                                                        </span>
                                                    )}
                                                </div>
                                                <div style={{ fontSize: '11px', color: '#71717a', fontFamily: 'monospace' }}>{entry.key}</div>
                                            </div>
                                            {isBool && (
                                                <button
                                                    type={'button'}
                                                    className={'hp-switch'}
                                                    disabled={isLocked}
                                                    data-checked={entry.value === 'true' ? 'true' : 'false'}
                                                    onClick={() =>
                                                        !isLocked &&
                                                        setPropsEntries((prev) =>
                                                            prev.map((p, i) =>
                                                                i === idx ? { ...p, value: p.value === 'true' ? 'false' : 'true' } : p
                                                            )
                                                        )
                                                    }
                                                >
                                                    <span className={'hp-switch-thumb'} />
                                                </button>
                                            )}
                                        </div>
                                        {!isBool &&
                                            (options ? (
                                                <select
                                                    value={entry.value}
                                                    disabled={isLocked}
                                                    onChange={(e) =>
                                                        setPropsEntries((prev) =>
                                                            prev.map((p, i) => (i === idx ? { ...p, value: e.target.value } : p))
                                                        )
                                                    }
                                                    style={{ height: '36px', padding: '0 10px', fontSize: '13px' }}
                                                >
                                                    {options.map((opt) => (
                                                        <option key={opt} value={opt}>
                                                            {opt}
                                                        </option>
                                                    ))}
                                                </select>
                                            ) : (
                                                <input
                                                    type={'text'}
                                                    value={entry.value}
                                                    disabled={isLocked}
                                                    onChange={(e) =>
                                                        setPropsEntries((prev) =>
                                                            prev.map((p, i) => (i === idx ? { ...p, value: e.target.value } : p))
                                                        )
                                                    }
                                                    style={{ height: '36px', padding: '0 10px', fontSize: '13px' }}
                                                />
                                            ))}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* PLUGIN / MOD MANAGER */}
            {(activeTab === 'plugins' || activeTab === 'mods') && (
                <div style={{ display: 'grid', gap: '18px' }}>
                    <div className={'hp-card'} style={{ padding: '20px' }}>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                searchModrinth();
                            }}
                            style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '18px' }}
                        >
                            <div style={{ position: 'relative', flex: '1 1 260px' }}>
                                <SearchOutlineIcon
                                    size={15}
                                    style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#71717a' }}
                                />
                                <input
                                    type={'text'}
                                    value={mrQuery}
                                    onChange={(e) => setMrQuery(e.target.value)}
                                    placeholder={`Search Modrinth ${activeTab === 'plugins' ? 'plugins' : 'mods'}...`}
                                    style={{ height: '42px', padding: '0 14px 0 36px', width: '100%', fontSize: '13.5px' }}
                                />
                            </div>
                            {activeTab === 'mods' && (
                                <select
                                    value={mrLoader}
                                    onChange={(e) => setMrLoader(e.target.value)}
                                    style={{ height: '42px', padding: '0 12px', fontSize: '13.5px' }}
                                >
                                    <option value={'fabric'}>Fabric</option>
                                    <option value={'forge'}>Forge</option>
                                    <option value={'neoforge'}>NeoForge</option>
                                    <option value={'quilt'}>Quilt</option>
                                    <option value={'all'}>All Loaders</option>
                                </select>
                            )}
                            <button type={'submit'} className={'hp-btn-primary'} style={{ padding: '0 20px', height: '42px' }}>
                                {mrLoading ? 'Searching...' : 'Search'}
                            </button>
                        </form>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '12px' }}>
                            {mrHits.map((hit) => (
                                <div
                                    key={hit.project_id}
                                    style={{
                                        padding: '14px',
                                        borderRadius: '11px',
                                        backgroundColor: 'rgba(12,10,9,0.78)',
                                        border: '1px solid rgba(255,255,255,0.08)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '10px',
                                    }}
                                >
                                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                        {hit.icon_url ? (
                                            <img
                                                src={hit.icon_url}
                                                alt={hit.title}
                                                style={{ width: '44px', height: '44px', borderRadius: '9px', objectFit: 'cover', flexShrink: 0 }}
                                            />
                                        ) : (
                                            <span className={'hp-icon-box'} style={{ width: '44px', height: '44px' }}>
                                                <LayersIcon size={18} />
                                            </span>
                                        )}
                                        <div style={{ minWidth: 0 }}>
                                            <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                {hit.title}
                                            </div>
                                            <div style={{ fontSize: '12px', color: '#a1a1aa' }}>
                                                by {hit.author} · {formatDownloads(hit.downloads)} downloads
                                            </div>
                                        </div>
                                    </div>
                                    <p style={{ fontSize: '12.5px', color: '#d4d4d8', margin: 0, lineHeight: 1.45, flex: 1 }}>
                                        {hit.description}
                                    </p>
                                    <button
                                        type={'button'}
                                        className={'hp-btn-primary'}
                                        disabled={pullingId === hit.project_id}
                                        onClick={() => installFromModrinth(hit)}
                                        style={{ width: '100%' }}
                                    >
                                        <DownloadOutlineIcon size={14} />
                                        {pullingId === hit.project_id ? 'Installing...' : `Install to ${currentFolder}`}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className={'hp-card'} style={{ padding: '18px 20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <div style={{ fontSize: '15px', fontWeight: 700, color: '#fff' }}>Installed in {currentFolder}</div>
                            <button type={'button'} className={'hp-btn-dark'} onClick={loadInstalled}>
                                Refresh
                            </button>
                        </div>
                        {installedFiles.length === 0 ? (
                            <div style={{ fontSize: '13px', color: '#a1a1aa' }}>No JAR files detected in {currentFolder} yet.</div>
                        ) : (
                            <div style={{ display: 'grid', gap: '8px' }}>
                                {installedFiles.map((f) => {
                                    const disabled = f.name.endsWith('.disabled');
                                    return (
                                        <div
                                            key={f.key}
                                            style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                gap: '10px',
                                                padding: '10px 12px',
                                                borderRadius: '9px',
                                                backgroundColor: 'rgba(12,10,9,0.75)',
                                                border: '1px solid rgba(255,255,255,0.06)',
                                            }}
                                        >
                                            <span style={{ fontSize: '13px', color: disabled ? '#71717a' : '#f4f4f5', wordBreak: 'break-all' }}>
                                                {f.name}
                                            </span>
                                            <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                                                <button type={'button'} className={'hp-btn-dark'} onClick={() => toggleJarDisabled(f)}>
                                                    {disabled ? 'Enable' : 'Disable'}
                                                </button>
                                                <button
                                                    type={'button'}
                                                    className={'hp-btn-danger'}
                                                    style={{ padding: '6px 10px' }}
                                                    onClick={() => removeJar(f)}
                                                    title={'Delete'}
                                                >
                                                    <TrashOutlineIcon size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* VERSION MANAGER (mcjars.app v2) */}
            {activeTab === 'versions' && (
                <div className={'hp-card'} style={{ padding: '20px' }}>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
                        {effectiveMcTypes.map((t) => (
                            <button
                                key={t}
                                type={'button'}
                                onClick={() => setVerType(t)}
                                className={verType === t ? 'hp-btn-primary' : 'hp-btn-dark'}
                                style={{ padding: '7px 14px', fontSize: '12.5px' }}
                            >
                                {t}
                            </button>
                        ))}
                    </div>
                    {verLoading ? (
                        <div style={{ padding: '28px', textAlign: 'center', color: '#a1a1aa' }}>Loading {verType} builds from mcjars.app...</div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px' }}>
                            {verRows.map((row) => (
                                <div
                                    key={row.version}
                                    style={{
                                        padding: '14px',
                                        borderRadius: '11px',
                                        backgroundColor: 'rgba(12,10,9,0.78)',
                                        border: '1px solid rgba(255,255,255,0.08)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '9px',
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ fontSize: '16px', fontWeight: 700, color: '#fff' }}>{row.version}</span>
                                        <span className={'hp-chip'}>{row.java ? `Java ${row.java}` : row.type}</span>
                                    </div>
                                    <div style={{ fontSize: '12px', color: '#a1a1aa' }}>
                                        Build {row.buildName || 'latest'}
                                    </div>
                                    <button
                                        type={'button'}
                                        className={'hp-btn-primary'}
                                        disabled={pullingId === `${verType}-${row.version}`}
                                        onClick={() => pullServerJar(row)}
                                        style={{ width: '100%' }}
                                    >
                                        <DownloadOutlineIcon size={13} />
                                        {pullingId === `${verType}-${row.version}` ? 'Pulling...' : 'Pull JAR'}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* UPLOAD FROM URL */}
            {activeTab === 'url' && (
                <div className={'hp-card'} style={{ padding: '22px', maxWidth: '640px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#fff', margin: '0 0 6px' }}>Upload from URL</h3>
                    <p style={{ fontSize: '13px', color: '#a1a1aa', margin: '0 0 18px' }}>
                        Fetch any direct `.jar`, `.zip`, or config URL straight onto this server node without uploading through your browser.
                    </p>
                    <form onSubmit={submitDirectPull} style={{ display: 'grid', gap: '14px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', color: '#e4e4e7', marginBottom: '6px' }}>Direct File URL</label>
                            <input
                                type={'url'}
                                required
                                value={directUrl}
                                onChange={(e) => setDirectUrl(e.target.value)}
                                placeholder={'https://example.com/plugin.jar'}
                                style={{ width: '100%', height: '42px', padding: '0 13px', fontSize: '13.5px' }}
                            />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', color: '#e4e4e7', marginBottom: '6px' }}>Target Directory</label>
                                <input
                                    type={'text'}
                                    value={directDir}
                                    onChange={(e) => setDirectDir(e.target.value)}
                                    placeholder={'/plugins'}
                                    style={{ width: '100%', height: '42px', padding: '0 13px', fontSize: '13.5px' }}
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', color: '#e4e4e7', marginBottom: '6px' }}>Filename (Optional)</label>
                                <input
                                    type={'text'}
                                    value={directName}
                                    onChange={(e) => setDirectName(e.target.value)}
                                    placeholder={'server.jar'}
                                    style={{ width: '100%', height: '42px', padding: '0 13px', fontSize: '13.5px' }}
                                />
                            </div>
                        </div>
                        <button type={'submit'} className={'hp-btn-primary'} disabled={directBusy} style={{ height: '42px', width: 'fit-content', padding: '0 22px' }}>
                            <DownloadOutlineIcon size={15} />
                            {directBusy ? 'Pulling...' : 'Pull File to Server'}
                        </button>
                    </form>
                </div>
            )}
        </ServerContentBlock>
    );
}
