import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Redirect, Link } from 'react-router-dom';
import { EyeOffOutlineIcon, EyeOutlineIcon, UserPlusOutlineIcon } from '@/components/elements/HyperIcons';
import { getAddonConfig, useHyperPrefs } from '@/lib/thundercloud';
import { useStoreState } from 'easy-peasy';
import { ErrorMessage, Field as FormikField, Formik, FormikHelpers } from 'formik';
import { object, ref as yupRef, string } from 'yup';
import Reaptcha from 'reaptcha';
import LoginFormContainer from '@/components/auth/LoginFormContainer';
import TurnstileWidget from '@/components/auth/TurnstileWidget';
import register from '@/api/auth/register';
import useFlash from '@/plugins/useFlash';

interface Values {
    firstName: string;
    lastName: string;
    username: string;
    email: string;
    password: string;
    passwordConfirmation: string;
}

const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '12px',
    fontWeight: 600,
    color: 'var(--hp-text-primary)',
    marginBottom: '6px',
};

const inputStyle: React.CSSProperties = {
    width: '100%',
    height: '40px',
    padding: '0 12px',
    fontSize: '13px',
};

export default () => {
    const recaptchaRef = useRef<Reaptcha>(null);
    const [token, setToken] = useState('');
    const [turnstileToken, setTurnstileToken] = useState('');
    const [turnstileReset, setTurnstileReset] = useState(0);
    const [showPass, setShowPass] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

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

    if (!prefs.addons.allowUserRegistration) {
        return <Redirect to={'/auth/login'} />;
    }

    const onSubmit = (values: Values, { setSubmitting }: FormikHelpers<Values>) => {
        clearFlashes();

        if (turnstileActive && !turnstileToken) {
            setSubmitting(false);
            addFlash({ type: 'error', message: 'Please complete the Cloudflare Turnstile verification.' });
            return;
        }

        if (recaptchaEnabled && !token) {
            recaptchaRef.current!.execute().catch((error) => {
                console.error(error);
                setSubmitting(false);
                clearAndAddHttpError({ error });
            });
            return;
        }

        register({ ...values, recaptchaData: token, turnstileToken })
            .then((response) => {
                // @ts-expect-error valid browser navigation
                window.location = response.intended || '/';
            })
            .catch((error) => {
                console.error(error);
                setToken('');
                setTurnstileToken('');
                setTurnstileReset((k) => k + 1);
                if (recaptchaRef.current) recaptchaRef.current.reset();
                setSubmitting(false);
                clearAndAddHttpError({ error });
            });
    };

    return (
        <Formik
            onSubmit={onSubmit}
            initialValues={{
                firstName: '',
                lastName: '',
                username: '',
                email: '',
                password: '',
                passwordConfirmation: '',
            }}
            validationSchema={object().shape({
                firstName: string().required('First name is required.').max(191),
                lastName: string().required('Last name is required.').max(191),
                username: string()
                    .required('Username is required.')
                    .matches(/^[a-zA-Z0-9_-]+$/, 'Only letters, numbers, dashes and underscores are allowed.')
                    .max(191),
                email: string().email('Please enter a valid email address.').required('Email address is required.'),
                password: string()
                    .required('Password is required.')
                    .min(8, 'Password must be at least 8 characters.'),
                passwordConfirmation: string()
                    .required('Please confirm your password.')
                    // @ts-expect-error yup typing
                    .oneOf([yupRef('password'), null], 'Passwords must match.'),
            })}
        >
            {({ isSubmitting, setSubmitting, submitForm }) => (
                <LoginFormContainer
                    icon={<UserPlusOutlineIcon size={17} />}
                    title={'Create Account'}
                    subtitle={'Join our community'}
                    className={'w-full'}
                >
                    {/* Exact Image 2 side-by-side First Name & Last Name */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div>
                            <label htmlFor={'firstName'} style={labelStyle}>
                                First Name
                            </label>
                            <FormikField
                                id={'firstName'}
                                name={'firstName'}
                                type={'text'}
                                autoComplete={'given-name'}
                                disabled={isSubmitting}
                                style={inputStyle}
                            />
                            <ErrorMessage name={'firstName'}>
                                {(msg) => (
                                    <p style={{ fontSize: '11px', color: 'var(--hp-primary)', marginTop: '4px' }}>
                                        {msg}
                                    </p>
                                )}
                            </ErrorMessage>
                        </div>

                        <div>
                            <label htmlFor={'lastName'} style={labelStyle}>
                                Last Name
                            </label>
                            <FormikField
                                id={'lastName'}
                                name={'lastName'}
                                type={'text'}
                                autoComplete={'family-name'}
                                disabled={isSubmitting}
                                style={inputStyle}
                            />
                            <ErrorMessage name={'lastName'}>
                                {(msg) => (
                                    <p style={{ fontSize: '11px', color: 'var(--hp-primary)', marginTop: '4px' }}>
                                        {msg}
                                    </p>
                                )}
                            </ErrorMessage>
                        </div>
                    </div>

                    <div style={{ marginTop: '13px' }}>
                        <label htmlFor={'username'} style={labelStyle}>
                            Username
                        </label>
                        <FormikField
                            id={'username'}
                            name={'username'}
                            type={'text'}
                            autoComplete={'username'}
                            disabled={isSubmitting}
                            style={inputStyle}
                        />
                        <ErrorMessage name={'username'}>
                            {(msg) => (
                                <p style={{ fontSize: '11px', color: 'var(--hp-primary)', marginTop: '4px' }}>
                                    {msg}
                                </p>
                            )}
                        </ErrorMessage>
                    </div>

                    <div style={{ marginTop: '13px' }}>
                        <label htmlFor={'email'} style={labelStyle}>
                            Email Address
                        </label>
                        <FormikField
                            id={'email'}
                            name={'email'}
                            type={'email'}
                            autoComplete={'email'}
                            disabled={isSubmitting}
                            style={inputStyle}
                        />
                        <ErrorMessage name={'email'}>
                            {(msg) => (
                                <p style={{ fontSize: '11px', color: 'var(--hp-primary)', marginTop: '4px' }}>
                                    {msg}
                                </p>
                            )}
                        </ErrorMessage>
                    </div>

                    <div style={{ marginTop: '13px' }}>
                        <label htmlFor={'password'} style={labelStyle}>
                            Password
                        </label>
                        <div style={{ position: 'relative' }}>
                            <FormikField
                                id={'password'}
                                name={'password'}
                                type={showPass ? 'text' : 'password'}
                                autoComplete={'new-password'}
                                disabled={isSubmitting}
                                style={{ ...inputStyle, paddingRight: '40px' }}
                            />
                            <button
                                type={'button'}
                                onClick={() => setShowPass((v) => !v)}
                                aria-label={showPass ? 'Hide password' : 'Show password'}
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
                                {showPass ? <EyeOffOutlineIcon size={16} /> : <EyeOutlineIcon size={16} />}
                            </button>
                        </div>
                        <ErrorMessage name={'password'}>
                            {(msg) => (
                                <p style={{ fontSize: '11px', color: 'var(--hp-primary)', marginTop: '4px' }}>
                                    {msg}
                                </p>
                            )}
                        </ErrorMessage>
                    </div>

                    <div style={{ marginTop: '13px' }}>
                        <label htmlFor={'passwordConfirmation'} style={labelStyle}>
                            Confirm Password
                        </label>
                        <div style={{ position: 'relative' }}>
                            <FormikField
                                id={'passwordConfirmation'}
                                name={'passwordConfirmation'}
                                type={showConfirm ? 'text' : 'password'}
                                autoComplete={'new-password'}
                                disabled={isSubmitting}
                                style={{ ...inputStyle, paddingRight: '40px' }}
                            />
                            <button
                                type={'button'}
                                onClick={() => setShowConfirm((v) => !v)}
                                aria-label={showConfirm ? 'Hide password' : 'Show password'}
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
                                {showConfirm ? <EyeOffOutlineIcon size={16} /> : <EyeOutlineIcon size={16} />}
                            </button>
                        </div>
                        <ErrorMessage name={'passwordConfirmation'}>
                            {(msg) => (
                                <p style={{ fontSize: '11px', color: 'var(--hp-primary)', marginTop: '4px' }}>
                                    {msg}
                                </p>
                            )}
                        </ErrorMessage>
                    </div>

                    {recaptchaEnabled &&
                        createPortal(
                            <Reaptcha
                                ref={recaptchaRef}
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

                    <div style={{ marginTop: '18px' }}>
                        <button
                            type={'submit'}
                            disabled={isSubmitting}
                            className={'hp-btn-primary'}
                            style={{ width: '100%', height: '42px', fontSize: '13.5px' }}
                        >
                            {isSubmitting ? 'Creating account...' : 'Create Account'}
                        </button>
                    </div>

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

                    <Link
                        to={'/auth/login'}
                        className={'hp-btn-white'}
                        style={{ width: '100%', height: '40px', fontSize: '13px' }}
                    >
                        Login
                    </Link>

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
