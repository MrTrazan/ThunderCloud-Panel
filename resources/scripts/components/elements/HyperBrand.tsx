import React from 'react';
import { LogoMode, useHyperPrefs } from '@/lib/thundercloud';

interface HyperBrandProps {
    displayName: string;
    collapsed?: boolean;
    modeOverride?: LogoMode;
    logoUrlOverride?: string;
}

/**
 * Renders the sidebar/auth brand according to the Logo mode chosen in Admin Theme:
 * - "artwork": Artwork image only (falls back gracefully to wordmark if no image set)
 * - "text": Wordmark text only
 * - "both": Artwork square + wordmark text side by side
 */
export default function HyperBrand({ displayName, collapsed = false, modeOverride, logoUrlOverride }: HyperBrandProps) {
    const [prefs] = useHyperPrefs();
    const mode = modeOverride ?? prefs.logoMode;
    const isLight = prefs.colorMode === 'light';
    const src = (
        logoUrlOverride ??
        (isLight ? (prefs.logoLightUrl || '').trim() || (prefs.logoUrl || '').trim() : (prefs.logoUrl || '').trim() || (prefs.logoLightUrl || '').trim())
    );
    const c1Raw = (prefs.logoColor || '').trim();
    const c2Raw = (prefs.logoColor2 || '').trim();
    const c1 = isLight && !c2Raw && (c1Raw.toLowerCase() === '#ffffff' || c1Raw.toLowerCase() === '#fff') ? '#0f172a' : c1Raw;
    const c2 = c2Raw;

    const textColorStyle: React.CSSProperties | undefined =
        c1 && c2
            ? {
                  backgroundImage: `linear-gradient(90deg, ${c1}, ${c2})`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  color: c1,
              }
            : c1
            ? { color: c1 }
            : { color: 'var(--hp-text-primary)' };

    const artStyleTint: React.CSSProperties = c1
        ? {
              boxShadow: `0 0 14px ${c1}44`,
              border: `1px solid ${c1}66`,
          }
        : {};

    if (collapsed) {
        if (src) {
            return (
                <img
                    src={src}
                    alt={displayName}
                    style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '7px',
                        objectFit: 'cover',
                        display: 'block',
                        ...artStyleTint,
                    }}
                />
            );
        }
        return (
            <span
                style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '7px',
                    background: c1 && c2 ? `linear-gradient(135deg, ${c1}33, ${c2}33)` : c1 ? `${c1}26` : 'rgba(var(--hp-primary-rgb), 0.14)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: c1 || 'var(--hp-primary)',
                    fontWeight: 700,
                    fontSize: '14px',
                }}
            >
                {displayName.charAt(0).toUpperCase()}
            </span>
        );
    }

    if (mode === 'artwork' && src) {
        return (
            <img
                src={src}
                alt={displayName}
                style={{
                    height: '32px',
                    maxWidth: '176px',
                    borderRadius: '6px',
                    objectFit: 'contain',
                    display: 'block',
                    margin: '0 auto',
                    ...artStyleTint,
                }}
            />
        );
    }

    if (mode === 'both' && src) {
        return (
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '9px', minWidth: 0 }}>
                <img
                    src={src}
                    alt={displayName}
                    style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '6px',
                        objectFit: 'cover',
                        flexShrink: 0,
                        display: 'block',
                        ...artStyleTint,
                    }}
                />
                <span className={'hp-wordmark'} style={textColorStyle}>
                    {displayName}
                </span>
            </span>
        );
    }

    return (
        <span className={'hp-wordmark'} style={textColorStyle}>
            {displayName}
        </span>
    );
}
