import * as React from 'react';
import { LockOutlineIcon, ShieldOutlineIcon, UserOutlineIcon } from '@/components/elements/HyperIcons';
import UpdatePasswordForm from '@/components/dashboard/forms/UpdatePasswordForm';
import UpdateEmailAddressForm from '@/components/dashboard/forms/UpdateEmailAddressForm';
import ConfigureTwoFactorForm from '@/components/dashboard/forms/ConfigureTwoFactorForm';
import PageContentBlock from '@/components/elements/PageContentBlock';
import PageHeader from '@/components/elements/PageHeader';
import FlashMessageRender from '@/components/FlashMessageRender';
import MessageBox from '@/components/MessageBox';
import { useLocation } from 'react-router-dom';
import { useHyperPrefs } from '@/lib/thundercloud';

function AccountCard({
    icon,
    title,
    subtitle,
    flashKey,
    children,
}: {
    icon: any;
    title: string;
    subtitle: string;
    flashKey?: string;
    children: React.ReactNode;
}) {
    return (
        <div className={'hp-card'} style={{ padding: '20px', display: 'grid', gap: '16px', alignContent: 'start' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                <span className={'hp-icon-box hp-icon-box--sm'}>{icon}</span>
                <div>
                    <h2 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--hp-text-primary)', margin: 0, lineHeight: 1.2 }}>
                        {title}
                    </h2>
                    <p style={{ fontSize: '11px', fontWeight: 500, color: 'var(--hp-primary)', margin: '2px 0 0' }}>
                        {subtitle}
                    </p>
                </div>
            </div>
            {flashKey && <FlashMessageRender byKey={flashKey} />}
            {children}
        </div>
    );
}

export default () => {
    const { state } = useLocation<undefined | { twoFactorRedirect?: boolean }>();
    const [prefs] = useHyperPrefs();

    return (
        <PageContentBlock title={'Account Overview'}>
            <PageHeader
                icon={<UserOutlineIcon size={17} />}
                title={'Account Settings'}
                subtitle={'Manage your account information and security settings'}
            />
            {state?.twoFactorRedirect && (
                <MessageBox title={'2-Factor Required'} type={'error'}>
                    Your account must have two-factor authentication enabled in order to continue.
                </MessageBox>
            )}

            <div
                className={'grid grid-cols-1 lg:grid-cols-3 gap-5 items-start'}
                style={{ marginTop: state?.twoFactorRedirect ? '16px' : '0' }}
            >
                <AccountCard
                    icon={<UserOutlineIcon size={15} />}
                    title={'Update Email Address'}
                    subtitle={'Manage your account email address'}
                    flashKey={'account:email'}
                >
                    {prefs.addons.allowEmailChange ? (
                        <UpdateEmailAddressForm />
                    ) : (
                        <p style={{ fontSize: '13px', color: 'var(--hp-text-muted)', margin: 0, lineHeight: 1.5 }}>
                            Email changes are currently disabled by an administrator in Addon Manager.
                        </p>
                    )}
                </AccountCard>

                <AccountCard
                    icon={<LockOutlineIcon size={15} />}
                    title={'Update Password'}
                    subtitle={'Change your account password'}
                    flashKey={'account:password'}
                >
                    <UpdatePasswordForm />
                </AccountCard>

                <AccountCard
                    icon={<ShieldOutlineIcon size={15} />}
                    title={'Two-Factor Authentication'}
                    subtitle={'Add an extra layer of security'}
                >
                    <ConfigureTwoFactorForm />
                </AccountCard>
            </div>
        </PageContentBlock>
    );
};
