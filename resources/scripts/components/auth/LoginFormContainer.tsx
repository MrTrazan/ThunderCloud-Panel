import React, { forwardRef } from 'react';
import { Form } from 'formik';
import { useStoreState } from 'easy-peasy';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { ApplicationStore } from '@/state';
import FlashMessageRender from '@/components/FlashMessageRender';
import DiscordIcon from '@/components/elements/DiscordIcon';
import HyperBrand from '@/components/elements/HyperBrand';
import { CreditCardIcon, LogInOutlineIcon } from '@/components/elements/HyperIcons';
import { useHyperPrefs } from '@/lib/thundercloud';

type Props = React.DetailedHTMLProps<React.FormHTMLAttributes<HTMLFormElement>, HTMLFormElement> & {
    title?: string;
    subtitle?: string;
    icon?: IconProp | React.ReactNode;
};

export default forwardRef<HTMLFormElement, Props>(({ title, subtitle, icon, ...props }, ref) => {
    const [prefs] = useHyperPrefs();
    const rawName = useStoreState((state: ApplicationStore) => state.settings.data?.name);
    const displayName = !rawName || rawName.toLowerCase() === 'pterodactyl' ? 'ThunderCloud' : rawName;

    const billingHref = prefs.billingUrl?.trim() || '#';
    const discordHref = prefs.discordUrl?.trim() || 'https://discord.gg/';
    const alignJustify =
        prefs.authAlign === 'left' ? 'flex-start' : prefs.authAlign === 'right' ? 'flex-end' : 'center';
    const showDiscord = prefs.authShowDiscord !== false;
    const showBilling = prefs.authShowBilling !== false;

    return (
        <div
            style={{
                minHeight: '100vh',
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                zIndex: 2,
            }}
        >
            {/* Exact Hyper V1 Auth Topbar (Theme switcher restricted to Admin Panel) */}
            <header className={'hp-topbar'} style={{ padding: '0 22px' }}>
                <HyperBrand displayName={displayName} />

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {showBilling && (
                        <a
                            href={billingHref}
                            target={billingHref.startsWith('http') ? '_blank' : undefined}
                            rel={billingHref.startsWith('http') ? 'noopener noreferrer' : undefined}
                            className={'hp-auth-link-icon'}
                            title={'Billing'}
                            aria-label={'Billing'}
                            onClick={(e) => {
                                if (billingHref === '#') e.preventDefault();
                            }}
                        >
                            <CreditCardIcon size={16} strokeWidth={1.6} />
                        </a>
                    )}

                    {showDiscord && (
                        <a
                            href={discordHref}
                            target={'_blank'}
                            rel={'noopener noreferrer'}
                            className={'hp-btn-primary'}
                            style={{ padding: '6.5px 15px', fontSize: '13px', gap: '7px', borderRadius: '6px' }}
                        >
                            <DiscordIcon style={{ fontSize: '14px' }} />
                            <span>Discord</span>
                        </a>
                    )}
                </div>
            </header>

            {/* Centered/Aligned Auth Card over live Aurora + Stars + Dotted Globe */}
            <main
                style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: alignJustify,
                    justifyContent: 'center',
                    padding: '28px clamp(16px, 5vw, 72px)',
                }}
            >
                <div style={{ width: '100%', maxWidth: '416px' }}>
                    <FlashMessageRender className={'mb-3'} />
                    <Form {...props} ref={ref}>
                        <div className={'hp-auth-card'} style={{ padding: '28px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '22px' }}>
                                <span className={'hp-icon-box'}>
                                    {React.isValidElement(icon) ? (
                                        icon
                                    ) : icon ? (
                                        <FontAwesomeIcon icon={icon as IconProp} />
                                    ) : (
                                        <LogInOutlineIcon size={17} />
                                    )}
                                </span>
                                <div>
                                    <h2
                                        style={{
                                            fontSize: '21px',
                                            fontWeight: 700,
                                            color: 'var(--hp-text-primary)',
                                            margin: 0,
                                            lineHeight: 1.2,
                                        }}
                                    >
                                        {title || 'Login'}
                                    </h2>
                                    <p
                                        style={{
                                            fontSize: '13.5px',
                                            fontWeight: 500,
                                            color: 'var(--hp-primary)',
                                            margin: '2px 0 0',
                                        }}
                                    >
                                        {subtitle || 'Sign in to your account'}
                                    </p>
                                </div>
                            </div>
                            <div className={'w-full'}>{props.children}</div>
                        </div>
                    </Form>

                    <div style={{ display: 'flex', justifyContent: 'center', marginTop: '20px' }}>
                        <a
                            rel={'noopener nofollow noreferrer'}
                            href={'https://pterodactyl.io'}
                            target={'_blank'}
                            className={'hp-footer-pill'}
                        >
                            <span style={{ color: 'var(--hp-primary)', fontWeight: 600 }}>
                                {((prefs.copyrightText || '').trim() || displayName)}&reg;
                            </span>
                            <span style={{ color: '#ffffff', fontWeight: 700 }}>{new Date().getFullYear()}</span>
                        </a>
                    </div>
                </div>
            </main>
        </div>
    );
});
