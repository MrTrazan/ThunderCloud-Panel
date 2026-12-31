import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';

interface PageHeaderProps {
    icon: IconProp | React.ReactNode;
    title: string;
    subtitle?: string;
    right?: React.ReactNode;
}

export default function PageHeader({ icon, title, subtitle, right }: PageHeaderProps) {
    return (
        <div className={'hp-page-header'}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                <span className={'hp-icon-box'}>
                    {React.isValidElement(icon) ? icon : <FontAwesomeIcon icon={icon as IconProp} />}
                </span>
                <div style={{ minWidth: 0 }}>
                    <h1 className={'hp-page-title'}>{title}</h1>
                    {subtitle && <p className={'hp-page-subtitle'}>{subtitle}</p>}
                </div>
            </div>
            {right && <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>{right}</div>}
        </div>
    );
}
