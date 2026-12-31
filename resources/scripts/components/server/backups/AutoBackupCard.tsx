import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { ServerContext } from '@/state/server';
import getServerSchedules, { Schedule } from '@/api/server/schedules/getServerSchedules';
import createOrUpdateSchedule from '@/api/server/schedules/createOrUpdateSchedule';
import createOrUpdateScheduleTask from '@/api/server/schedules/createOrUpdateScheduleTask';
import deleteSchedule from '@/api/server/schedules/deleteSchedule';
import triggerScheduleExecution from '@/api/server/schedules/triggerScheduleExecution';
import useFlash from '@/plugins/useFlash';
import { usePermissions } from '@/plugins/usePermissions';
import { ClockOutlineIcon, PlayOutlineIcon, SaveOutlineIcon, TrashOutlineIcon } from '@/components/elements/HyperIcons';

const AUTO_BACKUP_NAME = 'Auto Backup';

type PresetKey = 'hourly' | 'every6' | 'every12' | 'daily' | 'weekly' | 'custom';

interface CronSpec {
    minute: string;
    hour: string;
    dayOfMonth: string;
    month: string;
    dayOfWeek: string;
}

const PRESETS: { key: Exclude<PresetKey, 'custom'>; label: string; desc: string; cron: CronSpec }[] = [
    {
        key: 'hourly',
        label: 'Hourly',
        desc: 'Top of every hour',
        cron: { minute: '0', hour: '*', dayOfMonth: '*', month: '*', dayOfWeek: '*' },
    },
    {
        key: 'every6',
        label: 'Every 6h',
        desc: '4 times per day',
        cron: { minute: '0', hour: '*/6', dayOfMonth: '*', month: '*', dayOfWeek: '*' },
    },
    {
        key: 'every12',
        label: 'Every 12h',
        desc: 'Twice per day',
        cron: { minute: '0', hour: '*/12', dayOfMonth: '*', month: '*', dayOfWeek: '*' },
    },
    {
        key: 'daily',
        label: 'Daily',
        desc: 'Every day at 03:00',
        cron: { minute: '0', hour: '3', dayOfMonth: '*', month: '*', dayOfWeek: '*' },
    },
    {
        key: 'weekly',
        label: 'Weekly',
        desc: 'Sundays at 03:00',
        cron: { minute: '0', hour: '3', dayOfMonth: '*', month: '*', dayOfWeek: '0' },
    },
];

function matchPreset(cron: CronSpec): PresetKey {
    const found = PRESETS.find(
        (p) =>
            p.cron.minute === cron.minute &&
            p.cron.hour === cron.hour &&
            p.cron.dayOfMonth === cron.dayOfMonth &&
            p.cron.month === cron.month &&
            p.cron.dayOfWeek === cron.dayOfWeek
    );
    return found ? found.key : 'custom';
}

function formatDate(d: Date | null): string {
    if (!d || isNaN(d.getTime())) return 'Never';
    try {
        return format(d, 'MMM do, yyyy HH:mm');
    } catch {
        return 'Never';
    }
}

export default function AutoBackupCard({ onTriggered }: { onTriggered?: () => void }) {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const backupLimit = ServerContext.useStoreState((state) => state.server.data!.featureLimits.backups);
    const [canCreateSchedule] = usePermissions(['schedule.create']);
    const [canUpdateSchedule] = usePermissions(['schedule.update']);
    const [canDeleteSchedule] = usePermissions(['schedule.delete']);
    const [canReadSchedule] = usePermissions(['schedule.read']);
    const { clearFlashes, clearAndAddHttpError, addFlash } = useFlash();

    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [schedule, setSchedule] = useState<Schedule | null>(null);
    const [preset, setPreset] = useState<PresetKey>('daily');
    const [cron, setCron] = useState<CronSpec>({ ...PRESETS[3].cron });
    const [isActive, setIsActive] = useState(false);
    const [onlyWhenOnline, setOnlyWhenOnline] = useState(true);
    const [ignoredFiles, setIgnoredFiles] = useState('');

    const loadSchedule = useCallback(async () => {
        if (!canReadSchedule || backupLimit === 0) {
            setLoading(false);
            return;
        }
        try {
            const list = await getServerSchedules(uuid);
            const found =
                list.find((s) => s.name.trim().toLowerCase() === AUTO_BACKUP_NAME.toLowerCase()) || null;
            setSchedule(found);
            if (found) {
                setCron({ ...found.cron });
                setPreset(matchPreset(found.cron));
                setIsActive(Boolean(found.isActive));
                setOnlyWhenOnline(Boolean(found.onlyWhenOnline));
                const backupTask = found.tasks.find((t) => t.action === 'backup');
                setIgnoredFiles(backupTask?.payload || '');
            } else {
                setIsActive(false);
                setOnlyWhenOnline(true);
                setPreset('daily');
                setCron({ ...PRESETS[3].cron });
                setIgnoredFiles('');
            }
        } catch (error) {
            clearAndAddHttpError({ key: 'backups', error });
        } finally {
            setLoading(false);
        }
    }, [uuid, canReadSchedule, backupLimit]);

    useEffect(() => {
        loadSchedule();
    }, [loadSchedule]);

    const statusMeta = useMemo(() => {
        if (backupLimit === 0) return { label: 'UNAVAILABLE', dot: 'hp-dot-offline' };
        if (schedule?.isActive) return { label: 'ACTIVE', dot: 'hp-dot-online' };
        if (schedule && !schedule.isActive) return { label: 'PAUSED', dot: 'hp-dot-warn' };
        return { label: 'OFF', dot: 'hp-dot-offline' };
    }, [backupLimit, schedule]);

    const canEdit = schedule ? canUpdateSchedule : canCreateSchedule;

    const handleSelectPreset = (key: PresetKey) => {
        setPreset(key);
        if (key !== 'custom') {
            const found = PRESETS.find((p) => p.key === key);
            if (found) setCron({ ...found.cron });
        }
    };

    const persistAutoBackup = async (nextActive: boolean, successMessage: string) => {
        if (busy || backupLimit === 0 || !canEdit) return;
        setBusy(true);
        clearFlashes('backups');
        try {
            const saved = await createOrUpdateSchedule(uuid, {
                id: schedule?.id,
                name: AUTO_BACKUP_NAME,
                cron,
                isActive: nextActive,
                onlyWhenOnline,
            });
            const existingTask = schedule?.tasks.find((t) => t.action === 'backup');
            await createOrUpdateScheduleTask(uuid, saved.id, existingTask?.id, {
                action: 'backup',
                payload: ignoredFiles.trim(),
                timeOffset: 0,
                continueOnFailure: false,
            });
            await loadSchedule();
            addFlash({ key: 'backups', type: 'success', message: successMessage });
        } catch (error) {
            clearAndAddHttpError({ key: 'backups', error });
        } finally {
            setBusy(false);
        }
    };

    const handleToggle = () => {
        if (!canEdit || busy || backupLimit === 0) return;
        const next = !isActive;
        setIsActive(next);
        persistAutoBackup(next, next ? 'Auto Backup enabled.' : 'Auto Backup paused.');
    };

    const handleRunNow = async () => {
        if (!schedule || busy || !canUpdateSchedule) return;
        setBusy(true);
        clearFlashes('backups');
        try {
            await triggerScheduleExecution(uuid, schedule.id);
            addFlash({ key: 'backups', type: 'success', message: 'Auto Backup started now.' });
            setTimeout(() => {
                onTriggered?.();
                loadSchedule();
            }, 1200);
        } catch (error) {
            clearAndAddHttpError({ key: 'backups', error });
        } finally {
            setBusy(false);
        }
    };

    const handleDelete = async () => {
        if (!schedule || busy || !canDeleteSchedule) return;
        setBusy(true);
        clearFlashes('backups');
        try {
            await deleteSchedule(uuid, schedule.id);
            setSchedule(null);
            setIsActive(false);
            addFlash({ key: 'backups', type: 'success', message: 'Auto Backup schedule removed.' });
        } catch (error) {
            clearAndAddHttpError({ key: 'backups', error });
        } finally {
            setBusy(false);
        }
    };

    if (!canReadSchedule || backupLimit === 0) {
        return null;
    }

    return (
        <div
            className={schedule?.isActive ? 'hp-card-accent' : 'hp-card'}
            style={{ padding: '18px 20px', marginBottom: '18px' }}
        >
            {/* Header Row */}
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                    marginBottom: '14px',
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    <span className={'hp-icon-box'}>
                        <ClockOutlineIcon size={17} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '9px', flexWrap: 'wrap' }}>
                            <h2 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--hp-text-primary)', margin: 0 }}>
                                Auto Backup
                            </h2>
                            <span className={'hp-status-pill'}>
                                <span className={statusMeta.dot} />
                                {statusMeta.label}
                            </span>
                        </div>
                        <p style={{ fontSize: '13px', color: 'var(--hp-text-muted)', margin: '2px 0 0' }}>
                            Automatically creates backups on a schedule using Pterodactyl&apos;s backup runner.
                        </p>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '13px', color: isActive ? 'var(--hp-text-primary)' : 'var(--hp-text-muted)', fontWeight: 500 }}>
                        {isActive ? 'Enabled' : 'Disabled'}
                    </span>
                    <button
                        type={'button'}
                        role={'switch'}
                        aria-checked={isActive}
                        aria-label={'Toggle Auto Backup'}
                        className={'hp-switch'}
                        data-checked={isActive ? 'true' : 'false'}
                        disabled={busy || loading || !canEdit}
                        onClick={handleToggle}
                    >
                        <span className={'hp-switch-thumb'} />
                    </button>
                </div>
            </div>

            {loading ? (
                <p style={{ fontSize: '13.5px', color: '#a1a1aa', margin: 0 }}>Loading Auto Backup schedule...</p>
            ) : (
                <>
                    {/* Frequency Presets */}
                    <div style={{ marginBottom: '14px' }}>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--hp-text-foreground)', marginBottom: '8px' }}>
                            Backup Frequency
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                            {PRESETS.map((item) => {
                                const selected = preset === item.key;
                                return (
                                    <button
                                        key={item.key}
                                        type={'button'}
                                        disabled={!canEdit || busy}
                                        className={'hp-btn-dark hp-sorter-btn'}
                                        onClick={() => handleSelectPreset(item.key)}
                                        title={item.desc}
                                        style={{
                                            padding: '7px 13px',
                                            fontSize: '13px',
                                            borderColor: selected
                                                ? 'rgba(var(--hp-primary-rgb), 0.78)'
                                                : 'var(--hp-border)',
                                            backgroundColor: selected
                                                ? 'rgba(var(--hp-primary-rgb), 0.16)'
                                                : 'var(--tc-bg-nested)',
                                            color: selected ? 'var(--hp-primary)' : 'var(--hp-text-foreground)',
                                        }}
                                    >
                                        {item.label}
                                    </button>
                                );
                            })}
                            <button
                                type={'button'}
                                disabled={!canEdit || busy}
                                className={'hp-btn-dark hp-sorter-btn'}
                                onClick={() => handleSelectPreset('custom')}
                                style={{
                                    padding: '7px 13px',
                                    fontSize: '13px',
                                    borderColor:
                                        preset === 'custom'
                                            ? 'rgba(var(--hp-primary-rgb), 0.78)'
                                            : 'var(--hp-border)',
                                    backgroundColor:
                                        preset === 'custom'
                                            ? 'rgba(var(--hp-primary-rgb), 0.16)'
                                            : 'var(--tc-bg-nested)',
                                    color: preset === 'custom' ? 'var(--hp-primary)' : 'var(--hp-text-foreground)',
                                }}
                            >
                                Custom Cron
                            </button>
                        </div>
                    </div>

                    {preset === 'custom' && (
                        <div
                            style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(90px, 1fr))',
                                gap: '9px',
                                marginBottom: '14px',
                            }}
                        >
                            {(
                                [
                                    ['minute', 'Minute'],
                                    ['hour', 'Hour'],
                                    ['dayOfMonth', 'Day'],
                                    ['month', 'Month'],
                                    ['dayOfWeek', 'Weekday'],
                                ] as [keyof CronSpec, string][]
                            ).map(([field, label]) => (
                                <label
                                    key={field}
                                    style={{ display: 'grid', gap: '4px', fontSize: '12px', color: '#a1a1aa', minWidth: 0 }}
                                >
                                    <span>{label}</span>
                                    <input
                                        type={'text'}
                                        value={cron[field]}
                                        disabled={!canEdit || busy}
                                        onChange={(e) => setCron((prev) => ({ ...prev, [field]: e.target.value }))}
                                        style={{
                                            width: '100%',
                                            minWidth: 0,
                                            boxSizing: 'border-box',
                                            padding: '7px 10px',
                                            fontFamily: 'monospace',
                                            fontSize: '13.5px',
                                        }}
                                    />
                                </label>
                            ))}
                        </div>
                    )}

                    {/* Options & Ignored Files */}
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                            gap: '14px',
                            marginBottom: '14px',
                        }}
                    >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <label
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '10px',
                                        fontSize: '13.5px',
                                        color: 'var(--hp-text-foreground)',
                                        cursor: canEdit ? 'pointer' : 'default',
                                    }}
                                >
                                <input
                                    type={'checkbox'}
                                    checked={onlyWhenOnline}
                                    disabled={!canEdit || busy}
                                    onChange={(e) => setOnlyWhenOnline(e.target.checked)}
                                    style={{ width: '16px', height: '16px' }}
                                />
                                <span>Only run when server is online</span>
                            </label>

                            <div
                                style={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '8px 18px',
                                    fontSize: '12.5px',
                                    color: 'var(--hp-text-muted)',
                                }}
                            >
                                <span>
                                    <strong style={{ color: 'var(--hp-text-foreground)' }}>Last run:</strong>{' '}
                                    {formatDate(schedule?.lastRunAt || null)}
                                </span>
                                <span>
                                    <strong style={{ color: 'var(--hp-text-foreground)' }}>Next run:</strong>{' '}
                                    {schedule?.isActive ? formatDate(schedule.nextRunAt) : 'Paused'}
                                </span>
                            </div>
                        </div>

                        <label style={{ display: 'grid', gap: '5px', fontSize: '12.5px', color: '#a1a1aa' }}>
                            <span>Ignored files (optional, one per line)</span>
                            <textarea
                                rows={2}
                                value={ignoredFiles}
                                disabled={!canEdit || busy}
                                onChange={(e) => setIgnoredFiles(e.target.value)}
                                placeholder={'logs/*\n*.tmp'}
                                style={{ padding: '8px 11px', fontSize: '13px', resize: 'vertical' }}
                            />
                        </label>
                    </div>

                    {/* Footer Buttons */}
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                            flexWrap: 'wrap',
                            paddingTop: '10px',
                            borderTop: '1px solid rgba(255,255,255,0.06)',
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            {schedule && canUpdateSchedule && (
                                <button
                                    type={'button'}
                                    className={'hp-btn-dark'}
                                    disabled={busy}
                                    onClick={handleRunNow}
                                >
                                    <PlayOutlineIcon size={13} />
                                    Run Now
                                </button>
                            )}
                            {schedule && canDeleteSchedule && (
                                <button
                                    type={'button'}
                                    className={'hp-btn-dark'}
                                    disabled={busy}
                                    onClick={handleDelete}
                                    style={{ color: '#f87171', borderColor: 'rgba(239, 68, 68, 0.35)' }}
                                >
                                    <TrashOutlineIcon size={14} />
                                    Remove
                                </button>
                            )}
                        </div>

                        {canEdit && (
                            <button
                                type={'button'}
                                className={'hp-btn-primary'}
                                disabled={busy}
                                onClick={() => persistAutoBackup(isActive, 'Auto Backup schedule saved.')}
                            >
                                <SaveOutlineIcon size={14} />
                                {busy ? 'Saving...' : 'Save Auto Backup'}
                            </button>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
