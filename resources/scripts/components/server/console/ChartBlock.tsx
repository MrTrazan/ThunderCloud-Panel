import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';

interface ChartBlockProps {
    title: string;
    subtitle?: string;
    icon?: IconProp;
    legend?: React.ReactNode;
    children: React.ReactNode;
}

export default ({ title, subtitle, icon, legend, children }: ChartBlockProps) => (
    <div className={'hp-card'} style={{ padding: '14px 16px 10px', minWidth: 0 }}>
        <div
            style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px 10px',
                flexWrap: 'wrap',
                marginBottom: '10px',
            }}
        >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: '1 1 auto' }}>
                {icon && (
                    <span className={'hp-icon-box hp-icon-box--sm'}>
                        <FontAwesomeIcon icon={icon} />
                    </span>
                )}
                <div style={{ minWidth: 0 }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--hp-text-primary)', margin: 0, lineHeight: 1.2 }}>
                        {title}
                    </h3>
                    {subtitle && (
                        <p style={{ fontSize: '13px', fontWeight: 500, color: 'var(--hp-primary)', margin: '2px 0 0' }}>
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>
            {legend && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0, flexWrap: 'wrap' }}>
                    {legend}
                </div>
            )}
        </div>
        <div>{children}</div>
    </div>
);
