import React, { useEffect, useRef, useState } from 'react';
import { faMemory, faMicrochip, faNetworkWired } from '@fortawesome/free-solid-svg-icons';
import { ServerContext } from '@/state/server';
import { SocketEvent } from '@/components/server/events';
import useWebsocketEvent from '@/plugins/useWebsocketEvent';
import { Line } from 'react-chartjs-2';
import { useChart, useChartTickLabel } from '@/components/server/console/chart';
import { bytesToString } from '@/lib/formatters';
import { CloudDownloadIcon, CloudUploadIcon } from '@heroicons/react/solid';
import ChartBlock from '@/components/server/console/ChartBlock';
import Tooltip from '@/components/elements/tooltip/Tooltip';

const NET_IN_COLOR = '#38bdf8';
const NET_IN_FILL = 'rgba(56, 189, 248, 0.22)';
const NET_OUT_COLOR = '#facc15';
const NET_OUT_FILL = 'rgba(250, 204, 21, 0.20)';

export default () => {
    const status = ServerContext.useStoreState((state) => state.status.value);
    const limits = ServerContext.useStoreState((state) => state.server.data!.limits);
    const previous = useRef<Record<'tx' | 'rx', number>>({ tx: -1, rx: -1 });
    const [netSpeed, setNetSpeed] = useState<{ rx: number; tx: number }>({ rx: 0, tx: 0 });

    const cpu = useChartTickLabel('CPU', limits.cpu, '%', 2);
    const memory = useChartTickLabel('Memory', limits.memory, 'MiB');
    const network = useChart('Network', {
        sets: 2,
        options: {
            plugins: {
                tooltip: {
                    callbacks: {
                        label(ctx) {
                            const val = typeof ctx.parsed.y === 'number' ? ctx.parsed.y : 0;
                            return ` ${ctx.dataset.label}: ${bytesToString(val)}/s`;
                        },
                    },
                },
            },
            scales: {
                y: {
                    ticks: {
                        callback(value) {
                            return bytesToString(typeof value === 'string' ? parseInt(value, 10) : value);
                        },
                    },
                },
            },
        },
        callback(opts, index) {
            return {
                ...opts,
                label: index === 0 ? 'In' : 'Out',
                borderColor: index === 0 ? NET_IN_COLOR : NET_OUT_COLOR,
                backgroundColor: index === 0 ? NET_IN_FILL : NET_OUT_FILL,
                pointHoverBackgroundColor: index === 0 ? NET_IN_COLOR : NET_OUT_COLOR,
                pointHoverRadius: 3.5,
            };
        },
    });

    useEffect(() => {
        if (status === 'offline') {
            cpu.clear();
            memory.clear();
            network.clear();
            setNetSpeed({ rx: 0, tx: 0 });
        }
    }, [status]);

    useWebsocketEvent(SocketEvent.STATS, (data: string) => {
        let values: any = {};
        try {
            values = JSON.parse(data);
        } catch (e) {
            return;
        }
        const rxDelta = previous.current.rx < 0 ? 0 : Math.max(0, values.network.rx_bytes - previous.current.rx);
        const txDelta = previous.current.tx < 0 ? 0 : Math.max(0, values.network.tx_bytes - previous.current.tx);
        cpu.push(values.cpu_absolute);
        memory.push(Math.floor(values.memory_bytes / 1024 / 1024));
        // Index 0 = Network In (rx_bytes, blue), Index 1 = Network Out (tx_bytes, yellow)
        network.push([rxDelta, txDelta]);
        setNetSpeed({ rx: rxDelta, tx: txDelta });

        previous.current = { tx: values.network.tx_bytes, rx: values.network.rx_bytes };
    });

    return (
        <>
            <ChartBlock title={'CPU Load'} icon={faMicrochip}>
                <Line {...cpu.props} />
            </ChartBlock>
            <ChartBlock title={'Memory'} icon={faMemory}>
                <Line {...memory.props} />
            </ChartBlock>
            <ChartBlock
                title={'Network Activity'}
                icon={faNetworkWired}
                legend={
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <Tooltip arrow content={'Inbound (download)'}>
                            <span
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '5px',
                                    padding: '3.5px 9px',
                                    borderRadius: '7px',
                                    background: 'rgba(56, 189, 248, 0.12)',
                                    border: '1px solid rgba(56, 189, 248, 0.42)',
                                    fontSize: '11.5px',
                                    fontWeight: 600,
                                    color: '#bae6fd',
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                <CloudDownloadIcon className={'w-3.5 h-3.5'} style={{ color: NET_IN_COLOR }} />
                                In · {bytesToString(netSpeed.rx)}/s
                            </span>
                        </Tooltip>
                        <Tooltip arrow content={'Outbound (upload)'}>
                            <span
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '5px',
                                    padding: '3.5px 9px',
                                    borderRadius: '7px',
                                    background: 'rgba(250, 204, 21, 0.12)',
                                    border: '1px solid rgba(250, 204, 21, 0.42)',
                                    fontSize: '11.5px',
                                    fontWeight: 600,
                                    color: '#fef08a',
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                <CloudUploadIcon className={'w-3.5 h-3.5'} style={{ color: NET_OUT_COLOR }} />
                                Out · {bytesToString(netSpeed.tx)}/s
                            </span>
                        </Tooltip>
                    </div>
                }
            >
                <Line {...network.props} />
            </ChartBlock>
        </>
    );
};
