import React, { useEffect, useRef } from 'react';

declare global {
    interface Window {
        turnstile?: {
            render: (container: HTMLElement, options: Record<string, unknown>) => string;
            reset: (widgetId: string) => void;
            remove: (widgetId: string) => void;
        };
    }
}

interface TurnstileWidgetProps {
    siteKey: string;
    theme?: 'dark' | 'light' | 'auto';
    resetKey?: number;
    onVerify: (token: string) => void;
    onExpire: () => void;
}

const SCRIPT_ID = 'tc-cf-turnstile-script';

export default function TurnstileWidget({
    siteKey,
    theme = 'auto',
    resetKey = 0,
    onVerify,
    onExpire,
}: TurnstileWidgetProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const widgetIdRef = useRef<string | null>(null);
    const onVerifyRef = useRef(onVerify);
    const onExpireRef = useRef(onExpire);

    onVerifyRef.current = onVerify;
    onExpireRef.current = onExpire;

    useEffect(() => {
        if (!siteKey) return;
        let cancelled = false;

        const renderWidget = () => {
            if (cancelled || !containerRef.current || !window.turnstile) return;
            if (widgetIdRef.current) {
                try {
                    window.turnstile.remove(widgetIdRef.current);
                } catch {
                    // ignore cleanup failures
                }
                widgetIdRef.current = null;
            }
            widgetIdRef.current = window.turnstile.render(containerRef.current, {
                sitekey: siteKey,
                theme,
                callback: (token: string) => onVerifyRef.current(token),
                'expired-callback': () => onExpireRef.current(),
                'error-callback': () => onExpireRef.current(),
            });
        };

        if (window.turnstile) {
            renderWidget();
        } else {
            let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
            if (!script) {
                script = document.createElement('script');
                script.id = SCRIPT_ID;
                script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
                script.async = true;
                script.defer = true;
                document.head.appendChild(script);
            }
            const onLoad = () => renderWidget();
            script.addEventListener('load', onLoad);
            return () => {
                cancelled = true;
                script?.removeEventListener('load', onLoad);
            };
        }

        return () => {
            cancelled = true;
            if (widgetIdRef.current && window.turnstile) {
                try {
                    window.turnstile.remove(widgetIdRef.current);
                } catch {
                    // ignore
                }
                widgetIdRef.current = null;
            }
        };
    }, [siteKey, theme]);

    useEffect(() => {
        if (resetKey > 0 && widgetIdRef.current && window.turnstile) {
            try {
                window.turnstile.reset(widgetIdRef.current);
            } catch {
                // ignore
            }
        }
    }, [resetKey]);

    return (
        <div
            ref={containerRef}
            style={{
                marginTop: '14px',
                display: 'flex',
                justifyContent: 'center',
                minHeight: '65px',
            }}
        />
    );
}
