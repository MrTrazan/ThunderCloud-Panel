import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, RouteComponentProps } from 'react-router-dom';
import { EyeOffOutlineIcon, EyeOutlineIcon, LogInOutlineIcon } from '@/components/elements/HyperIcons';
import login from '@/api/auth/login';
import LoginFormContainer from '@/components/auth/LoginFormContainer';
import { useStoreState } from 'easy-peasy';
import { ErrorMessage, Field as FormikField, Formik, FormikHelpers } from 'formik';
import { object, string } from 'yup';
import Reaptcha from 'reaptcha';
import useFlash from '@/plugins/useFlash';
import { getAddonConfig, useHyperPrefs } from '@/lib/thundercloud';
import TurnstileWidget from '@/components/auth/TurnstileWidget';

interface Values {
    username: string;
    password: string;
}

const LoginContainer = ({ history }: RouteComponentProps) => {
    const ref = useRef<Reaptcha>(null);
    const [token, setToken] = useState('');
    const [turnstileToken, setTurnstileToken] = useState('');
    const [turnstileReset, setTurnstileReset] = useState(0);
    const [showPassword, setShowPassword] = useState(false);

    const { addFlash, clearFlashes, clearAndAddHttpError } = useFlash();
    const { enabled: recaptchaEnabled, siteKey } = useStoreState((state) => state.settings.data!.recaptcha);
    const [prefs] = useHyperPrefs();
    const turnstileCfg = getAddonConfig<{ siteKey?: string; theme?: 'dark' | 'light' | 'auto' }>(
        prefs,
        'cloudflare-turnstile'
    );
    const turnstileSiteKey = (turnstileCfg.siteKey || prefs.addons.turnstileSiteKey || '').trim();
    const turnstileActive = Boolean(prefs.addons.turnstileEnabled && turnstileSiteKey);

    useEffect(() => {
        clearFlashes();
    }, []);

    const onSubmit = (values: Values, { setSubmitting }: FormikHelpers<Values>) => {
        clearFlashes();

        if (turnstileActive && !turnstileToken) {
            setSubmitting(false);
            addFlash({ type: 'error', message: 'Please complete the Cloudflare Turnstile verification.' });
            return;
        }

        if (recaptchaEnabled && !token) {
            ref.current!.execute().catch((error) => {
                console.error(error);
                setSubmitting(false);
                clearAndAddHttpError({ error });
            });
            return;
        }

        login({ ...values, recaptchaData: token, turnstileToken })
            .then((response) => {
                if (response.complete) {
                    // @ts-expect-error this is valid
                    window.location = response.intended || '/';
                    return;
                }
                history.replace('/auth/login/checkpoint', { token: response.confirmationToken });
            })
            .catch((error) => {
                console.error(error);
                setToken('');
                setTurnstileToken('');
                setTurnstileReset((k) => k + 1);
                if (ref.current) ref.current.reset();
                setSubmitting(false);
                clearAndAddHttpError({ error });
            });
    };

    return (
        <Formik
            onSubmit={onSubmit}
            initialValues={{ username: '', password: '' }}
            validationSchema={object().shape({
                username: string().required('A username or email must be provided.'),
                password: string().required('Please enter your account password.'),
            })}
        >
            {({ isSubmitting, setSubmitting, submitForm }) => (
                <LoginFormContainer
                    icon={<LogInOutlineIcon size={17} />}
                    title={prefs.loginTitle || 'Login'}
                    subtitle={prefs.loginSubtitle || 'Sign in to your account'}
                    className={'w-full'}
                >
                    <div>
                        <label
                            htmlFor={'username'}
                            style={{
                                display: 'block',
                                fontSize: '12.5px',
                                fontWeight: 600,
                                color: 'var(--hp-text-primary)',
                                marginBottom: '7px',
                            }}
                        >
                            Email
                        </label>
                        <FormikField
                            id={'username'}
                            name={'username'}
                            type={'text'}
                            autoComplete={'username'}
                            disabled={isSubmitting}
                            placeholder={'Username or email'}
                            style={{
                                width: '100%',
                                height: '42px',
                                padding: '0 13px',
                                fontSize: '13px',
                            }}
                        />
                        <ErrorMessage name={'username'}>
                            {(msg) => (
                                <p style={{ fontSize: '11.5px', color: 'var(--hp-primary)', marginTop: '6px' }}>
                                    {msg}
                                </p>
                            )}
                        </ErrorMessage>
                    </div>

                    <div style={{ marginTop: '16px' }}>
                        <label
                            htmlFor={'password'}
                            style={{
                                display: 'block',
                                fontSize: '12.5px',
                                fontWeight: 600,
                                color: 'var(--hp-text-primary)',
                                marginBottom: '7px',
                            }}
                        >
                            Password
                        </label>
                        <div style={{ position: 'relative' }}>
                            <FormikField
                                id={'password'}
                                name={'password'}
                                type={showPassword ? 'text' : 'password'}
                                autoComplete={'current-password'}
                                disabled={isSubmitting}
                                placeholder={'••••••••'}
                                style={{
                                    width: '100%',
                                    height: '42px',
                                    padding: '0 40px 0 13px',
                                    fontSize: '13px',
                                }}
                            />
                            <button
                                type={'button'}
                                onClick={() => setShowPassword((v) => !v)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                style={{
                                    position: 'absolute',
                                    right: '10px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    background: 'transparent',
                                    border: 'none',
                                    cursor: 'pointer',
                                    color: 'var(--hp-primary)',
                                    padding: '4px',
                                }}
                            >
                                {showPassword ? <EyeOffOutlineIcon size={16} /> : <EyeOutlineIcon size={16} />}
                            </button>
                        </div>
                        <ErrorMessage name={'password'}>
                            {(msg) => (
                                <p style={{ fontSize: '11.5px', color: 'var(--hp-primary)', marginTop: '6px' }}>
                                    {msg}
                                </p>
                            )}
                        </ErrorMessage>
                    </div>

                    {recaptchaEnabled &&
                        createPortal(
                            <Reaptcha
                                ref={ref}
                                size={'invisible'}
                                sitekey={siteKey || '_invalid_key'}
                                onVerify={(response) => {
                                    setToken(response);
                                    submitForm();
                                }}
                                onExpire={() => {
                                    setSubmitting(false);
                                    setToken('');
                                }}
                            />,
                            document.body
                        )}

                    {turnstileActive && (
                        <TurnstileWidget
                            siteKey={turnstileSiteKey}
                            theme={turnstileCfg.theme || (prefs.colorMode === 'light' ? 'light' : 'dark')}
                            resetKey={turnstileReset}
                            onVerify={(t) => setTurnstileToken(t)}
                            onExpire={() => setTurnstileToken('')}
                        />
                    )}

                    <div style={{ marginTop: '20px' }}>
                        <button
                            type={'submit'}
                            disabled={isSubmitting}
                            className={'hp-btn-primary'}
                            style={{ width: '100%', height: '42px', fontSize: '13.5px' }}
                        >
                            {isSubmitting ? 'Signing in...' : 'Login'}
                        </button>
                    </div>

                    {prefs.addons.allowUserRegistration && (
                        <>
                            {/* Exact Image 1 OR Divider */}
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px',
                                    margin: '16px 0',
                                }}
                            >
                                <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.08)' }} />
                                <span
                                    style={{
                                        fontSize: '10px',
                                        fontWeight: 600,
                                        letterSpacing: '0.06em',
                                        color: '#a1a1aa',
                                        padding: '2px 8px',
                                        borderRadius: '5px',
                                        background: 'rgba(255,255,255,0.06)',
                                    }}
                                >
                                    OR
                                </span>
                                <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.08)' }} />
                            </div>

                            {/* Exact Image 1 Solid White Register Button */}
                            <Link
                                to={'/auth/register'}
                                className={'hp-btn-white'}
                                style={{ width: '100%', height: '40px', fontSize: '13px' }}
                            >
                                Register
                            </Link>
                        </>
                    )}

                    {/* Exact Image 1 Centered Dark Forget Password? Button */}
                    <div style={{ display: 'flex', justifyContent: 'center', marginTop: '12px' }}>
                        <Link
                            to={'/auth/password'}
                            className={'hp-btn-dark'}
                            style={{ padding: '7px 16px', fontSize: '12px' }}
                        >
                            Forget Password?
                        </Link>
                    </div>
                </LoginFormContainer>
            )}
        </Formik>
    );
};

export default LoginContainer;
