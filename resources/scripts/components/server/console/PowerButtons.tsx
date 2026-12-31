import React, { useEffect, useState } from 'react';
import { PlayOutlineIcon, RotateCwOutlineIcon, XCircleOutlineIcon } from '@/components/elements/HyperIcons';
import Can from '@/components/elements/Can';
import { ServerContext } from '@/state/server';
import { PowerAction } from '@/components/server/console/ServerConsoleContainer';
import { Dialog } from '@/components/elements/dialog';

interface PowerButtonProps {
    className?: string;
}

export default ({ className }: PowerButtonProps) => {
    const [open, setOpen] = useState(false);
    const [busyAction, setBusyAction] = useState<string | null>(null);
    const status = ServerContext.useStoreState((state) => state.status.value);
    const instance = ServerContext.useStoreState((state) => state.socket.instance);

    const killable = status === 'stopping';
    const onButtonClick = (
        action: PowerAction | 'kill-confirmed',
        e: React.MouseEvent<HTMLButtonElement, MouseEvent>
    ): void => {
        e.preventDefault();
        if (action === 'kill') {
            return setOpen(true);
        }

        if (instance && !busyAction) {
            setOpen(false);
            const resolved =
                action === 'kill-confirmed'
                    ? 'kill'
                    : action === 'restart' && status === 'offline'
                    ? 'start'
                    : action;
            setBusyAction(resolved);
            instance.send('set state', resolved);
            setTimeout(() => setBusyAction(null), 900);
        }
    };

    useEffect(() => {
        if (status === 'offline') {
            setOpen(false);
        }
        setBusyAction(null);
    }, [status]);

    return (
        <div className={className} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <Dialog.Confirm
                open={open}
                hideCloseIcon
                onClose={() => setOpen(false)}
                title={'Forcibly Stop Process'}
                confirm={'Continue'}
                onConfirmed={onButtonClick.bind(this, 'kill-confirmed')}
            >
                Forcibly stopping a server can lead to data corruption.
            </Dialog.Confirm>

            <Can action={'control.start'}>
                <button
                    type={'button'}
                    className={'hp-btn-primary'}
                    style={{ minWidth: '116px', padding: '10px 20px', fontSize: '13.5px', letterSpacing: '0.04em', borderRadius: '6px' }}
                    disabled={!status || status !== 'offline'}
                    onClick={onButtonClick.bind(this, 'start')}
                >
                    <PlayOutlineIcon size={14} />
                    START
                </button>
            </Can>

            <Can action={'control.stop'}>
                <button
                    type={'button'}
                    className={'hp-btn-danger'}
                    style={{ minWidth: '116px', padding: '10px 20px', fontSize: '13.5px', letterSpacing: '0.04em', borderRadius: '6px' }}
                    disabled={!status || status === 'offline'}
                    onClick={onButtonClick.bind(this, killable ? 'kill' : 'stop')}
                >
                    <XCircleOutlineIcon size={14} />
                    {killable ? 'KILL' : 'STOP'}
                </button>
            </Can>

            <Can action={'control.restart'}>
                <button
                    type={'button'}
                    className={'hp-btn-white'}
                    style={{ minWidth: '116px', padding: '10px 20px', fontSize: '13.5px', letterSpacing: '0.04em', borderRadius: '6px' }}
                    disabled={!status || status === 'stopping' || Boolean(busyAction)}
                    onClick={onButtonClick.bind(this, 'restart')}
                >
                    <RotateCwOutlineIcon size={14} />
                    RESTART
                </button>
            </Can>
        </div>
    );
};
