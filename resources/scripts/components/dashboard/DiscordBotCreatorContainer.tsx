import React, { useEffect, useMemo, useState } from 'react';
import { Link, useHistory } from 'react-router-dom';
import http from '@/api/http';
import PageContentBlock from '@/components/elements/PageContentBlock';
import PageHeader from '@/components/elements/PageHeader';
import FlashMessageRender from '@/components/FlashMessageRender';
import Spinner from '@/components/elements/Spinner';
import { BotOutlineIcon, PlusOutlineIcon } from '@/components/elements/HyperIcons';
import { BOT_BANNER_URL } from '@/lib/serverArtwork';
import useFlash from '@/plugins/useFlash';

interface BotEggVariable {
    name: string;
    description: string;
    env_variable: string;
    default_value: string;
    user_viewable: boolean;
    user_editable: boolean;
    rules: string;
    required: boolean;
}

interface BotEgg {
    id: number;
    nest_id: number;
    nest_name: string;
    name: string;
    description: string;
    startup: string;
    docker_images: Record<string, string>;
    variables: BotEggVariable[];
}

interface BotNode {
    id: number;
    name: string;
    location: string;
    fqdn: string;
    public: boolean;
}

interface BotCatalogResponse {
    enabled: boolean;
    can_create: boolean;
    allow_client_creation: boolean;
    is_admin: boolean;
    current_bot_count: number;
    limits: {
        default_memory: number;
        default_disk: number;
        default_cpu: number;
        max_memory: number;
        max_disk: number;
        max_cpu: number;
        max_bots_per_user: number;
        auto_start: boolean;
    };
    eggs: BotEgg[];
    nodes: BotNode[];
}

const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '10px',
    border: '1px solid var(--hp-border)',
    background: 'var(--tc-bg-nested, rgba(255,255,255,0.04))',
    color: 'var(--hp-text-primary)',
    fontSize: '13.5px',
    outline: 'none',
};

const labelStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    fontSize: '12px',
    fontWeight: 700,
    color: 'var(--hp-text-foreground)',
    marginBottom: '6px',
};

function runtimeTag(egg: BotEgg): string {
    const raw = `${egg.name} ${egg.description}`.toLowerCase();
    if (raw.includes('python') || raw.includes('.py')) return 'PYTHON';
    if (raw.includes('node') || raw.includes('.js') || raw.includes('ts')) return 'NODE.JS';
    return 'DISCORD BOT';
}

export default () => {
    const history = useHistory();
    const { clearFlashes, clearAndAddHttpError } = useFlash();

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [catalog, setCatalog] = useState<BotCatalogResponse | null>(null);

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [selectedEggId, setSelectedEggId] = useState<number>(0);
    const [selectedNodeId, setSelectedNodeId] = useState<number>(0);
    const [dockerImage, setDockerImage] = useState('');
    const [memory, setMemory] = useState(512);
    const [disk, setDisk] = useState(2048);
    const [cpu, setCpu] = useState(100);
    const [startOnCompletion, setStartOnCompletion] = useState(true);
    const [envValues, setEnvValues] = useState<Record<string, string>>({});

    useEffect(() => {
        let mounted = true;
        clearFlashes('discord-bots');
        http.get('/api/client/discord-bots')
            .then((res) => {
                if (!mounted) return;
                const attrs = res.data?.attributes as BotCatalogResponse | undefined;
                if (!attrs) return;
                setCatalog(attrs);
                setMemory(attrs.limits.default_memory || 512);
                setDisk(attrs.limits.default_disk || 2048);
                setCpu(attrs.limits.default_cpu || 100);
                setStartOnCompletion(Boolean(attrs.limits.auto_start));

                if (attrs.eggs.length > 0) {
                    const firstEgg = attrs.eggs[0];
                    setSelectedEggId(firstEgg.id);
                    const imgs = Object.values(firstEgg.docker_images || {});
                    setDockerImage(imgs[0] || '');
                    const initialEnv: Record<string, string> = {};
                    firstEgg.variables.forEach((v) => {
                        initialEnv[v.env_variable] = v.default_value || '';
                    });
                    setEnvValues(initialEnv);
                }
                if (attrs.nodes.length > 0) {
                    setSelectedNodeId(attrs.nodes[0].id);
                }
            })
            .catch((err) => {
                if (mounted) clearAndAddHttpError({ key: 'discord-bots', error: err });
            })
            .finally(() => {
                if (mounted) setLoading(false);
            });

        return () => {
            mounted = false;
        };
    }, []);

    const selectedEgg = useMemo(
        () => catalog?.eggs.find((e) => e.id === selectedEggId) || catalog?.eggs[0] || null,
        [catalog, selectedEggId]
    );

    const handleSelectEgg = (egg: BotEgg) => {
        setSelectedEggId(egg.id);
        const imgs = Object.values(egg.docker_images || {});
        setDockerImage(imgs[0] || '');
        const nextEnv: Record<string, string> = {};
        egg.variables.forEach((v) => {
            nextEnv[v.env_variable] = envValues[v.env_variable] ?? v.default_value ?? '';
        });
        setEnvValues(nextEnv);
    };

    const dockerEntries = useMemo(() => {
        if (!selectedEgg?.docker_images) return [];
        return Object.entries(selectedEgg.docker_images);
    }, [selectedEgg]);

    const applyPreset = (presetMem: number, presetDisk: number, presetCpu: number) => {
        if (!catalog) return;
        setMemory(Math.min(presetMem, catalog.limits.max_memory));
        setDisk(Math.min(presetDisk, catalog.limits.max_disk));
        setCpu(Math.min(presetCpu, catalog.limits.max_cpu));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedEgg || !selectedNodeId || submitting) return;
        clearFlashes('discord-bots');
        setSubmitting(true);

        http.post('/api/client/discord-bots', {
            name: name.trim(),
            description: description.trim(),
            egg_id: selectedEgg.id,
            node_id: selectedNodeId,
            docker_image: dockerImage || undefined,
            memory: Number(memory),
            disk: Number(disk),
            cpu: Number(cpu),
            start_on_completion: startOnCompletion,
            environment: envValues,
        })
            .then((res) => {
                const identifier = res.data?.attributes?.id;
                if (identifier) {
                    history.push(`/server/${identifier}`);
                } else {
                    history.push('/');
                }
            })
            .catch((err) => {
                clearAndAddHttpError({ key: 'discord-bots', error: err });
                setSubmitting(false);
            });
    };

    return (
        <PageContentBlock title={'Create Discord Bot'} showFlashKey={'discord-bots'}>
            <PageHeader
                icon={<BotOutlineIcon size={17} />}
                title={'Create Discord Bot'}
                subtitle={'Deploy Python, Node.js, or custom Discord bot eggs with auto port allocation'}
                right={
                    <Link
                        to={'/'}
                        className={'hp-btn-dark'}
                        style={{ padding: '8px 14px', borderRadius: '10px', fontSize: '12.5px', textDecoration: 'none' }}
                    >
                        Back to Dashboard
                    </Link>
                }
            />

            <FlashMessageRender byKey={'discord-bots'} />

            {loading ? (
                <div className={'hp-card'} style={{ padding: '48px 20px', textAlign: 'center' }}>
                    <Spinner size={'large'} centered />
                </div>
            ) : !catalog ? (
                <div className={'hp-card'} style={{ padding: '24px' }}>
                    <p style={{ margin: 0, color: 'var(--hp-text-muted)', fontSize: '13.5px' }}>
                        Unable to load Discord Bot runtime catalog. Please refresh and try again.
                    </p>
                </div>
            ) : !catalog.can_create ? (
                <div className={'hp-card'} style={{ padding: '26px', maxWidth: '640px' }}>
                    <h2 style={{ margin: '0 0 8px', fontSize: '17px', fontWeight: 700, color: 'var(--hp-text-primary)' }}>
                        Discord Bot Creation Unavailable
                    </h2>
                    <p style={{ margin: '0 0 16px', color: 'var(--hp-text-muted)', fontSize: '13.5px', lineHeight: 1.55 }}>
                        {!catalog.enabled
                            ? 'The Discord Bot Creator addon is currently disabled by the panel administrator.'
                            : 'Client-side Discord bot creation is currently restricted to administrators in Addon Manager.'}
                    </p>
                    {catalog.is_admin && (
                        <a
                            href={'/admin/addons'}
                            className={'hp-btn-primary'}
                            style={{ padding: '9px 14px', borderRadius: '10px', fontSize: '13px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                        >
                            Open Addon Manager
                        </a>
                    )}
                </div>
            ) : catalog.eggs.length === 0 ? (
                <div className={'hp-card'} style={{ padding: '26px', maxWidth: '680px' }}>
                    <h2 style={{ margin: '0 0 8px', fontSize: '17px', fontWeight: 700, color: 'var(--hp-text-primary)' }}>
                        No Discord Bot Eggs Found
                    </h2>
                    <p style={{ margin: '0 0 14px', color: 'var(--hp-text-muted)', fontSize: '13.5px', lineHeight: 1.55 }}>
                        No Eggs matched your configured bot keywords. Make sure your Discord Bot Nest (for example{' '}
                        <code>Discord Bot Egg</code>) contains Python or Node.js eggs, or add your custom egg keywords in Admin Addon Manager.
                    </p>
                    {catalog.is_admin && (
                        <a
                            href={'/admin/nests'}
                            className={'hp-btn-primary'}
                            style={{ padding: '9px 14px', borderRadius: '10px', fontSize: '13px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                        >
                            Manage Nests & Eggs
                        </a>
                    )}
                </div>
            ) : catalog.nodes.length === 0 ? (
                <div className={'hp-card'} style={{ padding: '26px', maxWidth: '640px' }}>
                    <h2 style={{ margin: '0 0 8px', fontSize: '17px', fontWeight: 700, color: 'var(--hp-text-primary)' }}>
                        No Public Nodes Available
                    </h2>
                    <p style={{ margin: 0, color: 'var(--hp-text-muted)', fontSize: '13.5px', lineHeight: 1.55 }}>
                        No active deployment nodes are available right now. Check node status or public node settings in Admin Panel.
                    </p>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className={'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'}>
                    <div className={'lg:col-span-7 flex flex-col gap-5'}>
                        <div className={'hp-card'} style={{ padding: '20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', gap: '8px', flexWrap: 'wrap' }}>
                                <h2 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: 'var(--hp-text-primary)' }}>
                                    1. Choose Bot Runtime Egg
                                </h2>
                                <span style={{ fontSize: '12px', color: 'var(--hp-text-muted)' }}>
                                    {catalog.eggs.length} runtime{catalog.eggs.length === 1 ? '' : 's'} detected
                                </span>
                            </div>

                            <div className={'grid grid-cols-1 sm:grid-cols-2 gap-3'}>
                                {catalog.eggs.map((egg) => {
                                    const active = selectedEgg?.id === egg.id;
                                    return (
                                        <button
                                            key={egg.id}
                                            type={'button'}
                                            onClick={() => handleSelectEgg(egg)}
                                            className={'hp-card'}
                                            style={{
                                                textAlign: 'left',
                                                padding: '14px',
                                                cursor: 'pointer',
                                                borderRadius: '12px',
                                                borderColor: active ? 'var(--hp-primary)' : 'var(--hp-border)',
                                                boxShadow: active ? '0 0 0 1px var(--hp-primary)' : undefined,
                                                transition: 'border-color 140ms ease, transform 140ms ease',
                                            }}
                                        >
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
                                                <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--hp-text-primary)' }}>
                                                    {egg.name}
                                                </span>
                                                <span className={'hp-chip'} style={{ fontSize: '10.5px', padding: '2px 8px' }}>
                                                    {runtimeTag(egg)}
                                                </span>
                                            </div>
                                            <div style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--hp-primary)', marginBottom: '4px' }}>
                                                {egg.nest_name} · Egg #{egg.id}
                                            </div>
                                            {egg.description && (
                                                <p
                                                    style={{
                                                        margin: 0,
                                                        fontSize: '12px',
                                                        lineHeight: 1.45,
                                                        color: 'var(--hp-text-muted)',
                                                        display: '-webkit-box',
                                                        WebkitLineClamp: 2,
                                                        WebkitBoxOrient: 'vertical',
                                                        overflow: 'hidden',
                                                    }}
                                                >
                                                    {egg.description}
                                                </p>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className={'hp-card'} style={{ padding: '20px', display: 'grid', gap: '14px' }}>
                            <h2 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: 'var(--hp-text-primary)' }}>
                                2. Bot Identity & Deployment
                            </h2>

                            <div>
                                <label htmlFor={'bot-name'} style={labelStyle}>
                                    <span>Bot Name *</span>
                                </label>
                                <input
                                    id={'bot-name'}
                                    type={'text'}
                                    required
                                    minLength={2}
                                    maxLength={191}
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder={'e.g. Moderation Bot, Music Bot'}
                                    style={inputStyle}
                                />
                            </div>

                            <div>
                                <label htmlFor={'bot-desc'} style={labelStyle}>
                                    <span>Description</span>
                                    <span style={{ fontWeight: 500, color: 'var(--hp-text-muted)' }}>Optional</span>
                                </label>
                                <input
                                    id={'bot-desc'}
                                    type={'text'}
                                    maxLength={500}
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder={'Discord guild utility & slash command worker'}
                                    style={inputStyle}
                                />
                            </div>

                            <div className={'grid grid-cols-1 sm:grid-cols-2 gap-3'}>
                                <div>
                                    <label htmlFor={'bot-node'} style={labelStyle}>
                                        <span>Target Node *</span>
                                    </label>
                                    <select
                                        id={'bot-node'}
                                        value={selectedNodeId}
                                        onChange={(e) => setSelectedNodeId(Number(e.target.value))}
                                        style={inputStyle}
                                    >
                                        {catalog.nodes.map((node) => (
                                            <option key={node.id} value={node.id}>
                                                {node.name}
                                                {node.location ? ` (${node.location})` : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label htmlFor={'bot-image'} style={labelStyle}>
                                        <span>Docker Runtime Image</span>
                                    </label>
                                    <select
                                        id={'bot-image'}
                                        value={dockerImage}
                                        onChange={(e) => setDockerImage(e.target.value)}
                                        style={inputStyle}
                                    >
                                        {dockerEntries.length === 0 ? (
                                            <option value={'ghcr.io/pterodactyl/yolks:nodejs_20'}>
                                                Node.js 20 Default
                                            </option>
                                        ) : (
                                            dockerEntries.map(([label, img]) => (
                                                <option key={img} value={img}>
                                                    {label || img}
                                                </option>
                                            ))
                                        )}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {selectedEgg && selectedEgg.variables.length > 0 && (
                            <div className={'hp-card'} style={{ padding: '20px', display: 'grid', gap: '14px' }}>
                                <div>
                                    <h2 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: 'var(--hp-text-primary)' }}>
                                        3. Startup Environment Variables
                                    </h2>
                                    <p style={{ margin: '4px 0 0', fontSize: '12.5px', color: 'var(--hp-text-muted)' }}>
                                        Configure git repo, main startup file (<code>app.py</code>, <code>index.js</code>), or package options before first boot.
                                    </p>
                                </div>

                                <div className={'grid grid-cols-1 sm:grid-cols-2 gap-3'}>
                                    {selectedEgg.variables.map((variable) => {
                                        const isSecret = /token|secret|password|api_key/i.test(variable.env_variable);
                                        const val = envValues[variable.env_variable] ?? '';
                                        return (
                                            <div key={variable.env_variable}>
                                                <label htmlFor={`env-${variable.env_variable}`} style={labelStyle}>
                                                    <span>{variable.name}</span>
                                                    <span style={{ fontSize: '11px', fontFamily: 'monospace', color: 'var(--hp-text-muted)' }}>
                                                        {variable.env_variable}
                                                        {variable.required ? ' *' : ''}
                                                    </span>
                                                </label>
                                                <input
                                                    id={`env-${variable.env_variable}`}
                                                    type={isSecret ? 'password' : 'text'}
                                                    disabled={!variable.user_editable && !catalog.is_admin}
                                                    required={variable.required}
                                                    value={val}
                                                    onChange={(e) =>
                                                        setEnvValues((prev) => ({
                                                            ...prev,
                                                            [variable.env_variable]: e.target.value,
                                                        }))
                                                    }
                                                    placeholder={variable.default_value || variable.env_variable}
                                                    style={inputStyle}
                                                />
                                                {variable.description && (
                                                    <p style={{ margin: '4px 0 0', fontSize: '11.5px', color: 'var(--hp-text-muted)', lineHeight: 1.4 }}>
                                                        {variable.description}
                                                    </p>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className={'lg:col-span-5 flex flex-col gap-5'}>
                        <div className={'hp-card'} style={{ overflow: 'hidden' }}>
                            <div
                                style={{
                                    position: 'relative',
                                    height: '150px',
                                    backgroundImage: `linear-gradient(180deg, rgba(12,14,22,0.18) 0%, rgba(12,14,22,0.88) 100%), url('${BOT_BANNER_URL}')`,
                                    backgroundSize: 'cover',
                                    backgroundPosition: 'center',
                                    padding: '16px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                                    <span className={'hp-chip'} style={{ background: 'rgba(12,10,9,0.78)', color: '#fff' }}>
                                        {selectedEgg ? runtimeTag(selectedEgg) : 'DISCORD BOT'}
                                    </span>
                                    <span className={'hp-status-pill'} style={{ background: 'rgba(12,10,9,0.78)', color: '#4ade80' }}>
                                        AUTO-PORT READY
                                    </span>
                                </div>
                                <div>
                                    <div style={{ fontSize: '18px', fontWeight: 800, color: '#ffffff' }}>
                                        {name.trim() || 'Untitled Discord Bot'}
                                    </div>
                                    <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.78)' }}>
                                        {selectedEgg ? `${selectedEgg.nest_name} · ${selectedEgg.name}` : 'Select runtime'}
                                    </div>
                                </div>
                            </div>

                            <div style={{ padding: '18px', display: 'grid', gap: '12px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                                    <h3 style={{ margin: 0, fontSize: '14.5px', fontWeight: 700, color: 'var(--hp-text-primary)' }}>
                                        Resources & Allocation
                                    </h3>
                                    {catalog.limits.max_bots_per_user > 0 && (
                                        <span style={{ fontSize: '12px', color: 'var(--hp-text-muted)' }}>
                                            Bots: {catalog.current_bot_count} / {catalog.limits.max_bots_per_user}
                                        </span>
                                    )}
                                </div>

                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                    {[
                                        { label: 'Micro (256MB)', m: 256, d: 1024, c: 50 },
                                        { label: 'Standard (512MB)', m: 512, d: 2048, c: 100 },
                                        { label: 'Heavy (1GB)', m: 1024, d: 4096, c: 150 },
                                        { label: 'High (2GB)', m: 2048, d: 8192, c: 200 },
                                    ]
                                        .filter((p) => p.m <= catalog.limits.max_memory && p.d <= catalog.limits.max_disk)
                                        .map((preset) => (
                                            <button
                                                key={preset.label}
                                                type={'button'}
                                                className={'hp-btn-dark'}
                                                onClick={() => applyPreset(preset.m, preset.d, preset.c)}
                                                style={{ fontSize: '11.5px', padding: '5px 9px', borderRadius: '8px' }}
                                            >
                                                {preset.label}
                                            </button>
                                        ))}
                                </div>

                                <div className={'grid grid-cols-3 gap-3'}>
                                    <div>
                                        <label htmlFor={'bot-memory'} style={labelStyle}>
                                            <span>RAM (MB)</span>
                                        </label>
                                        <input
                                            id={'bot-memory'}
                                            type={'number'}
                                            min={64}
                                            max={catalog.limits.max_memory}
                                            value={memory}
                                            onChange={(e) => setMemory(Number(e.target.value))}
                                            style={inputStyle}
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor={'bot-disk'} style={labelStyle}>
                                            <span>Disk (MB)</span>
                                        </label>
                                        <input
                                            id={'bot-disk'}
                                            type={'number'}
                                            min={256}
                                            max={catalog.limits.max_disk}
                                            value={disk}
                                            onChange={(e) => setDisk(Number(e.target.value))}
                                            style={inputStyle}
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor={'bot-cpu'} style={labelStyle}>
                                            <span>CPU (%)</span>
                                        </label>
                                        <input
                                            id={'bot-cpu'}
                                            type={'number'}
                                            min={10}
                                            max={catalog.limits.max_cpu}
                                            value={cpu}
                                            onChange={(e) => setCpu(Number(e.target.value))}
                                            style={inputStyle}
                                        />
                                    </div>
                                </div>

                                <label
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '9px',
                                        fontSize: '13px',
                                        color: 'var(--hp-text-foreground)',
                                        cursor: 'pointer',
                                        paddingTop: '4px',
                                    }}
                                >
                                    <input
                                        type={'checkbox'}
                                        checked={startOnCompletion}
                                        onChange={(e) => setStartOnCompletion(e.target.checked)}
                                    />
                                    <span>Start Discord bot automatically after installation</span>
                                </label>

                                <button
                                    type={'submit'}
                                    disabled={submitting || !name.trim() || !selectedEgg || !selectedNodeId}
                                    className={'hp-btn-primary'}
                                    style={{
                                        width: '100%',
                                        padding: '11px 16px',
                                        borderRadius: '11px',
                                        fontSize: '13.5px',
                                        fontWeight: 700,
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '8px',
                                        marginTop: '4px',
                                    }}
                                >
                                    <PlusOutlineIcon size={16} />
                                    <span>{submitting ? 'Deploying Discord Bot...' : 'Create & Deploy Discord Bot'}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </form>
            )}
        </PageContentBlock>
    );
};
