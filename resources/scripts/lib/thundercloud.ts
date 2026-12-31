import { useEffect, useState } from 'react';

export type PresetId =
    | 'red'
    | 'orange'
    | 'amber'
    | 'yellow'
    | 'lime'
    | 'green'
    | 'emerald'
    | 'teal'
    | 'cyan'
    | 'sky'
    | 'blue'
    | 'indigo'
    | 'violet'
    | 'purple'
    | 'fuchsia'
    | 'pink'
    | 'rose';

export interface HyperPreset {
    id: PresetId;
    label: string;
    primary: string;
    hover: string;
}

/**
 * 17 preset color swatches in the 6 + 6 + 5 grid order displayed in Admin Theme.
 */
export const HYPER_PRESETS: readonly HyperPreset[] = [
    { id: 'red', label: 'Red', primary: '#ef4444', hover: '#dc2626' },
    { id: 'orange', label: 'Orange', primary: '#f97316', hover: '#ea580c' },
    { id: 'amber', label: 'Amber', primary: '#f59e0b', hover: '#d97706' },
    { id: 'yellow', label: 'Yellow', primary: '#eab308', hover: '#ca8a04' },
    { id: 'lime', label: 'Lime', primary: '#84cc16', hover: '#65a30d' },
    { id: 'green', label: 'Green', primary: '#22c55e', hover: '#16a34a' },
    { id: 'emerald', label: 'Emerald', primary: '#10b981', hover: '#059669' },
    { id: 'teal', label: 'Teal', primary: '#14b8a6', hover: '#0d9488' },
    { id: 'cyan', label: 'Cyan', primary: '#06b6d4', hover: '#0891b2' },
    { id: 'sky', label: 'Sky', primary: '#0ea5e9', hover: '#0284c7' },
    { id: 'blue', label: 'Blue', primary: '#3b82f6', hover: '#2563eb' },
    { id: 'indigo', label: 'Indigo', primary: '#6366f1', hover: '#4f46e5' },
    { id: 'violet', label: 'Violet', primary: '#8b5cf6', hover: '#7c3aed' },
    { id: 'purple', label: 'Purple', primary: '#a855f7', hover: '#9333ea' },
    { id: 'fuchsia', label: 'Fuchsia', primary: '#d946ef', hover: '#c026d3' },
    { id: 'pink', label: 'Pink', primary: '#ec4899', hover: '#db2777' },
    { id: 'rose', label: 'Rose', primary: '#f43f5e', hover: '#e44b63' },
] as const;

export interface HyperColorTokens {
    primary: string;
    primaryHover: string;
    accent: string;
    secondary: string;
    background: string;
    muted: string;
    tooltip: string;
    textPrimary: string;
    textForeground: string;
    textSecondary: string;
    textMuted: string;
    textDestructive: string;
    destructive: string;
    destructiveHover: string;
}

/**
 * Exact default CSS color variable values captured from the Hyper V1
 * Admin Theme Color Customization panel in the showcase video.
 */
export const DEFAULT_HYPER_COLORS: HyperColorTokens = {
    primary: '#f43f5e',
    primaryHover: '#e44b63',
    accent: '#292524',
    secondary: '#27272a',
    background: '#0c0a09',
    muted: '#262626',
    tooltip: '#1f2937',
    textPrimary: '#ffffff',
    textForeground: '#f2f2f2',
    textSecondary: '#fafafa',
    textMuted: '#a1a1aa',
    textDestructive: '#fef2f2',
    destructive: '#7f1d1d',
    destructiveHover: '#ff0000',
};

export type DashboardViewMode = 'grid' | 'wide' | 'list';
export type CustomBgType = 'image' | 'video';
export type LogoMode = 'artwork' | 'text' | 'both';
export type NoticeType = 'info' | 'success' | 'warning' | 'danger';

export const HYPER_FONTS = [
    'Poppins',
    'Inter',
    'Plus Jakarta Sans',
    'Space Grotesk',
    'DM Sans',
    'Outfit',
    'Roboto',
    'JetBrains Mono',
] as const;

export interface HyperAddonPrefs {
    allowUsernameChange: boolean;
    allowEmailChange: boolean;
    allowUserRegistration: boolean;
    turnstileEnabled: boolean;
    turnstileSiteKey: string;
    demoMode: boolean;
    adminDemoMode: boolean;
    flipCards: boolean;
    serverSorter: boolean;
    mcUtilsEnabled: boolean;
    playerManager: boolean;
    propertiesEditor: boolean;
    pluginManager: boolean;
    modManager: boolean;
    versionManager: boolean;
    uploadFromUrl: boolean;
    consoleFilters: boolean;
    pasteRsSharing: boolean;
    commandHistory: boolean;
    dashboardNotices: boolean;
    customFonts: boolean;
    privacyModeAddon: boolean;
    serverSearch: boolean;
    adminThemeAddon: boolean;
    resourceMonitor: boolean;
    catalog: Record<string, boolean>;
    configs: Record<string, Record<string, string | number | boolean>>;
}

export const DEFAULT_HYPER_ADDONS: HyperAddonPrefs = {
    allowUsernameChange: true,
    allowEmailChange: true,
    allowUserRegistration: true,
    turnstileEnabled: false,
    turnstileSiteKey: '',
    demoMode: false,
    adminDemoMode: false,
    flipCards: true,
    serverSorter: true,
    mcUtilsEnabled: true,
    playerManager: true,
    propertiesEditor: true,
    pluginManager: true,
    modManager: true,
    versionManager: true,
    uploadFromUrl: true,
    consoleFilters: true,
    pasteRsSharing: true,
    commandHistory: true,
    dashboardNotices: true,
    customFonts: true,
    privacyModeAddon: true,
    serverSearch: true,
    adminThemeAddon: true,
    resourceMonitor: true,
    catalog: {},
    configs: {},
};

export interface HyperPrefs {
    colors: HyperColorTokens;
    // Branding & Logo (DezerX-style Logo Mode + Dark/Light Artwork)
    logoMode: LogoMode;
    logoUrl: string;
    logoLightUrl: string;
    faviconUrl: string;
    copyrightText: string;
    fontFamily: string;
    enforceTheme: boolean;
    borderRadius: number;
    surfaceOpacity: number;
    consoleFontSize: number;
    navbarLayout: 'sidebar' | 'topbar';
    defaultSidebarCollapsed: boolean;
    customCss: string;
    loginBgUrl: string;
    authAlign: 'left' | 'center' | 'right';
    authTitle: string;
    authSubtitle: string;
    authShowDiscord: boolean;
    authShowBilling: boolean;
    mailAccentColor: string;
    mailFooterText: string;
    seoTitle: string;
    seoDescription: string;
    seoOgImage: string;
    defaultPrivacyBlur: number;
    noticeEnabled: boolean;
    noticeDismissible: boolean;
    noticeTitle: string;
    noticeBody: string;
    noticeType: NoticeType;
    // Background Effects — Effect (Aurora ribbons)
    showEffect: boolean;
    animateEffect: boolean;
    stopEffectOnMobile: boolean;
    // Background Effects — Stars
    showStars: boolean;
    animateStars: boolean;
    stopStarsOnMobile: boolean;
    // Background Effects — Globe (3D dotted earth hemisphere)
    showGlobe: boolean;
    animateGlobe: boolean;
    stopGlobeOnMobile: boolean;
    // Background Effects — Custom Background
    showCustomBg: boolean;
    customBgUrl: string;
    customBgType: CustomBgType;
    customBgOpacity: number;
    customBgBlur: number;
    // General
    enableNotifications: boolean;
    enableSounds: boolean;
    soundVolume: number;
    privacyMode: boolean;
    // Shell & Dashboard
    sidebarCollapsed: boolean;
    dashboardView: DashboardViewMode;
    // External community/store links (matching Hyper V1 topbar & sidebar)
    discordUrl: string;
    billingUrl: string;
    knowledgebaseUrl: string;
    orderServersUrl: string;
    supportUrl: string;
    announcementsUrl: string;
    statusUrl: string;
    // Optional per-server custom banner URL overrides
    serverBanners: Record<string, string>;
    // Addon Settings flags
    addons: HyperAddonPrefs;
}

export const DEFAULT_HYPER_PREFS: HyperPrefs = {
    colors: { ...DEFAULT_HYPER_COLORS },
    logoMode: 'text',
    logoUrl: '',
    logoLightUrl: '',
    faviconUrl: '',
    copyrightText: '',
    fontFamily: 'Poppins',
    enforceTheme: false,
    borderRadius: 12,
    surfaceOpacity: 92,
    consoleFontSize: 14,
    navbarLayout: 'sidebar',
    defaultSidebarCollapsed: false,
    customCss: '',
    loginBgUrl: '',
    authAlign: 'center',
    authTitle: 'Login',
    authSubtitle: 'Sign in to your account',
    authShowDiscord: true,
    authShowBilling: true,
    mailAccentColor: '#f43f5e',
    mailFooterText: '',
    seoTitle: '',
    seoDescription: '',
    seoOgImage: '',
    defaultPrivacyBlur: 6,
    noticeEnabled: false,
    noticeDismissible: false,
    noticeTitle: '',
    noticeBody: '',
    noticeType: 'info',
    showEffect: true,
    animateEffect: true,
    stopEffectOnMobile: true,
    showStars: true,
    animateStars: true,
    stopStarsOnMobile: true,
    showGlobe: true,
    animateGlobe: true,
    stopGlobeOnMobile: true,
    showCustomBg: false,
    customBgUrl: '',
    customBgType: 'image',
    customBgOpacity: 65,
    customBgBlur: 0,
    enableNotifications: false,
    enableSounds: true,
    soundVolume: 100,
    privacyMode: false,
    sidebarCollapsed: false,
    dashboardView: 'grid',
    discordUrl: 'https://discord.gg/',
    billingUrl: '',
    knowledgebaseUrl: '',
    orderServersUrl: '',
    supportUrl: '',
    announcementsUrl: '',
    statusUrl: '',
    serverBanners: {},
    addons: { ...DEFAULT_HYPER_ADDONS },
};

const STORAGE_KEY = 'hyper-v1-prefs';
const UI_STORAGE_KEY = 'hyper-v1-ui';
const EVENT_NAME = 'hyper:prefs';

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function isValidHex(value: string): boolean {
    return HEX_RE.test(value.trim());
}

export function normalizeHex(value: string, fallback: string): string {
    const clean = (value || '').trim();
    if (HEX_RE.test(clean)) return clean.toLowerCase();
    if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean.toLowerCase()}`;
    return fallback;
}

export function hexToRgbTuple(hex: string): [number, number, number] {
    const safe = normalizeHex(hex, DEFAULT_HYPER_COLORS.primary).slice(1);
    const r = parseInt(safe.slice(0, 2), 16);
    const g = parseInt(safe.slice(2, 4), 16);
    const b = parseInt(safe.slice(4, 6), 16);
    return [r, g, b];
}

export function hexToRgbString(hex: string): string {
    const [r, g, b] = hexToRgbTuple(hex);
    return `${r}, ${g}, ${b}`;
}

export function darkenHex(hex: string, amount = 0.08): string {
    const [r, g, b] = hexToRgbTuple(hex);
    const f = Math.max(0, Math.min(1, 1 - amount));
    const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n * f))).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function lightenHex(hex: string, amount = 0.16): string {
    const [r, g, b] = hexToRgbTuple(hex);
    const mix = (n: number) => Math.max(0, Math.min(255, Math.round(n + (255 - n) * amount)));
    const toHex = (n: number) => n.toString(16).padStart(2, '0');
    return `#${toHex(mix(r))}${toHex(mix(g))}${toHex(mix(b))}`;
}

export function findPresetByHex(hex: string): HyperPreset | undefined {
    const low = hex.toLowerCase();
    return HYPER_PRESETS.find((p) => p.primary.toLowerCase() === low);
}

function getServerPrefs(): Partial<HyperPrefs> {
    try {
        const w = window as unknown as { SiteConfiguration?: { hyperPrefs?: Partial<HyperPrefs> } };
        const hp = w?.SiteConfiguration?.hyperPrefs;
        return hp && typeof hp === 'object' ? hp : {};
    } catch {
        return {};
    }
}

function isCurrentUserAdmin(): boolean {
    try {
        const w = window as unknown as { PterodactylUser?: { root_admin?: boolean } };
        return Boolean(w?.PterodactylUser?.root_admin);
    } catch {
        return false;
    }
}

function readRawUiPrefs(): Partial<Pick<HyperPrefs, 'sidebarCollapsed' | 'dashboardView' | 'privacyMode'>> {
    try {
        const raw = localStorage.getItem(UI_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
        return {};
    }
}

function readRawPrefs(): Partial<HyperPrefs> {
    const server = getServerPrefs();
    const ui = readRawUiPrefs();
    try {
        // Admin-configured SiteConfiguration.hyperPrefs is authoritative across all users/sessions.
        const hasServerConfig = Object.keys(server).length > 0;
        if (hasServerConfig) {
            return { ...server, ...ui };
        }
        // Fallback if SiteConfiguration.hyperPrefs has not been saved yet on a fresh setup:
        // only trust browser-local theme overrides for an authenticated admin session.
        if (isCurrentUserAdmin()) {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    return { ...parsed, ...ui };
                }
            }
        }
        return ui;
    } catch {
        return { ...server, ...ui };
    }
}

export function getHyperPrefs(): HyperPrefs {
    const raw = readRawPrefs();
    const rawColors = (raw.colors && typeof raw.colors === 'object' ? raw.colors : {}) as Partial<HyperColorTokens>;

    const colors: HyperColorTokens = {
        primary: normalizeHex(rawColors.primary || '', DEFAULT_HYPER_COLORS.primary),
        primaryHover: normalizeHex(rawColors.primaryHover || '', DEFAULT_HYPER_COLORS.primaryHover),
        accent: normalizeHex(rawColors.accent || '', DEFAULT_HYPER_COLORS.accent),
        secondary: normalizeHex(rawColors.secondary || '', DEFAULT_HYPER_COLORS.secondary),
        background: normalizeHex(rawColors.background || '', DEFAULT_HYPER_COLORS.background),
        muted: normalizeHex(rawColors.muted || '', DEFAULT_HYPER_COLORS.muted),
        tooltip: normalizeHex(rawColors.tooltip || '', DEFAULT_HYPER_COLORS.tooltip),
        textPrimary: normalizeHex(rawColors.textPrimary || '', DEFAULT_HYPER_COLORS.textPrimary),
        textForeground: normalizeHex(rawColors.textForeground || '', DEFAULT_HYPER_COLORS.textForeground),
        textSecondary: normalizeHex(rawColors.textSecondary || '', DEFAULT_HYPER_COLORS.textSecondary),
        textMuted: normalizeHex(rawColors.textMuted || '', DEFAULT_HYPER_COLORS.textMuted),
        textDestructive: normalizeHex(rawColors.textDestructive || '', DEFAULT_HYPER_COLORS.textDestructive),
        destructive: normalizeHex(rawColors.destructive || '', DEFAULT_HYPER_COLORS.destructive),
        destructiveHover: normalizeHex(rawColors.destructiveHover || '', DEFAULT_HYPER_COLORS.destructiveHover),
    };

    const view = raw.dashboardView;
    const dashboardView: DashboardViewMode =
        view === 'grid' || view === 'wide' || view === 'list' ? view : DEFAULT_HYPER_PREFS.dashboardView;

    const customBgType: CustomBgType = raw.customBgType === 'video' ? 'video' : 'image';
    const rawLogoMode = raw.logoMode;
    const logoMode: LogoMode =
        rawLogoMode === 'artwork' || rawLogoMode === 'both' || rawLogoMode === 'text'
            ? rawLogoMode
            : DEFAULT_HYPER_PREFS.logoMode;
    const rawAddons = (raw.addons && typeof raw.addons === 'object' ? raw.addons : {}) as Partial<HyperAddonPrefs>;
    const addons: HyperAddonPrefs = {
        allowUsernameChange:
            typeof rawAddons.allowUsernameChange === 'boolean'
                ? rawAddons.allowUsernameChange
                : DEFAULT_HYPER_ADDONS.allowUsernameChange,
        allowEmailChange:
            typeof rawAddons.allowEmailChange === 'boolean'
                ? rawAddons.allowEmailChange
                : DEFAULT_HYPER_ADDONS.allowEmailChange,
        allowUserRegistration:
            typeof rawAddons.allowUserRegistration === 'boolean'
                ? rawAddons.allowUserRegistration
                : DEFAULT_HYPER_ADDONS.allowUserRegistration,
        turnstileEnabled:
            typeof rawAddons.turnstileEnabled === 'boolean'
                ? rawAddons.turnstileEnabled
                : DEFAULT_HYPER_ADDONS.turnstileEnabled,
        turnstileSiteKey: typeof rawAddons.turnstileSiteKey === 'string' ? rawAddons.turnstileSiteKey : '',
        demoMode: typeof rawAddons.demoMode === 'boolean' ? rawAddons.demoMode : DEFAULT_HYPER_ADDONS.demoMode,
        adminDemoMode:
            typeof rawAddons.adminDemoMode === 'boolean'
                ? rawAddons.adminDemoMode
                : DEFAULT_HYPER_ADDONS.adminDemoMode,
        flipCards: typeof rawAddons.flipCards === 'boolean' ? rawAddons.flipCards : DEFAULT_HYPER_ADDONS.flipCards,
        serverSorter:
            typeof rawAddons.serverSorter === 'boolean'
                ? rawAddons.serverSorter
                : DEFAULT_HYPER_ADDONS.serverSorter,
        mcUtilsEnabled:
            typeof rawAddons.mcUtilsEnabled === 'boolean'
                ? rawAddons.mcUtilsEnabled
                : DEFAULT_HYPER_ADDONS.mcUtilsEnabled,
        playerManager:
            typeof rawAddons.playerManager === 'boolean'
                ? rawAddons.playerManager
                : DEFAULT_HYPER_ADDONS.playerManager,
        propertiesEditor:
            typeof rawAddons.propertiesEditor === 'boolean'
                ? rawAddons.propertiesEditor
                : DEFAULT_HYPER_ADDONS.propertiesEditor,
        pluginManager:
            typeof rawAddons.pluginManager === 'boolean'
                ? rawAddons.pluginManager
                : DEFAULT_HYPER_ADDONS.pluginManager,
        modManager:
            typeof rawAddons.modManager === 'boolean' ? rawAddons.modManager : DEFAULT_HYPER_ADDONS.modManager,
        versionManager:
            typeof rawAddons.versionManager === 'boolean'
                ? rawAddons.versionManager
                : DEFAULT_HYPER_ADDONS.versionManager,
        uploadFromUrl:
            typeof rawAddons.uploadFromUrl === 'boolean'
                ? rawAddons.uploadFromUrl
                : DEFAULT_HYPER_ADDONS.uploadFromUrl,
        consoleFilters:
            typeof rawAddons.consoleFilters === 'boolean'
                ? rawAddons.consoleFilters
                : DEFAULT_HYPER_ADDONS.consoleFilters,
        pasteRsSharing:
            typeof rawAddons.pasteRsSharing === 'boolean'
                ? rawAddons.pasteRsSharing
                : DEFAULT_HYPER_ADDONS.pasteRsSharing,
        commandHistory:
            typeof rawAddons.commandHistory === 'boolean'
                ? rawAddons.commandHistory
                : DEFAULT_HYPER_ADDONS.commandHistory,
        dashboardNotices:
            typeof rawAddons.dashboardNotices === 'boolean'
                ? rawAddons.dashboardNotices
                : DEFAULT_HYPER_ADDONS.dashboardNotices,
        customFonts:
            typeof rawAddons.customFonts === 'boolean' ? rawAddons.customFonts : DEFAULT_HYPER_ADDONS.customFonts,
        privacyModeAddon:
            typeof rawAddons.privacyModeAddon === 'boolean'
                ? rawAddons.privacyModeAddon
                : DEFAULT_HYPER_ADDONS.privacyModeAddon,
        serverSearch:
            typeof rawAddons.serverSearch === 'boolean' ? rawAddons.serverSearch : DEFAULT_HYPER_ADDONS.serverSearch,
        adminThemeAddon:
            typeof rawAddons.adminThemeAddon === 'boolean'
                ? rawAddons.adminThemeAddon
                : DEFAULT_HYPER_ADDONS.adminThemeAddon,
        resourceMonitor:
            typeof rawAddons.resourceMonitor === 'boolean'
                ? rawAddons.resourceMonitor
                : DEFAULT_HYPER_ADDONS.resourceMonitor,
        catalog:
            rawAddons.catalog && typeof rawAddons.catalog === 'object'
                ? (rawAddons.catalog as Record<string, boolean>)
                : {},
        configs:
            rawAddons.configs && typeof rawAddons.configs === 'object' && !Array.isArray(rawAddons.configs)
                ? (rawAddons.configs as Record<string, Record<string, string | number | boolean>>)
                : {},
    };
    const vol = Number(raw.soundVolume);
    const bgOp = Number(raw.customBgOpacity);
    const bgBlur = Number(raw.customBgBlur);
    const fontCandidate = typeof raw.fontFamily === 'string' ? raw.fontFamily : 'Poppins';
    const fontFamily = (HYPER_FONTS as readonly string[]).includes(fontCandidate) ? fontCandidate : 'Poppins';
    const rawNoticeType = raw.noticeType;
    const noticeType: NoticeType =
        rawNoticeType === 'success' || rawNoticeType === 'warning' || rawNoticeType === 'danger' ? rawNoticeType : 'info';

    return {
        colors,
        logoMode,
        logoUrl: typeof raw.logoUrl === 'string' ? raw.logoUrl : '',
        logoLightUrl: typeof raw.logoLightUrl === 'string' ? raw.logoLightUrl : '',
        faviconUrl: typeof raw.faviconUrl === 'string' ? raw.faviconUrl : '',
        copyrightText: typeof raw.copyrightText === 'string' ? raw.copyrightText : '',
        fontFamily,
        enforceTheme: typeof raw.enforceTheme === 'boolean' ? raw.enforceTheme : DEFAULT_HYPER_PREFS.enforceTheme,
        borderRadius: Number.isFinite(Number(raw.borderRadius))
            ? Math.max(4, Math.min(20, Math.round(Number(raw.borderRadius))))
            : DEFAULT_HYPER_PREFS.borderRadius,
        surfaceOpacity: Number.isFinite(Number(raw.surfaceOpacity))
            ? Math.max(55, Math.min(100, Math.round(Number(raw.surfaceOpacity))))
            : DEFAULT_HYPER_PREFS.surfaceOpacity,
        consoleFontSize: Number.isFinite(Number(raw.consoleFontSize))
            ? Math.max(11, Math.min(20, Math.round(Number(raw.consoleFontSize))))
            : DEFAULT_HYPER_PREFS.consoleFontSize,
        navbarLayout: raw.navbarLayout === 'topbar' ? 'topbar' : 'sidebar',
        defaultSidebarCollapsed:
            typeof raw.defaultSidebarCollapsed === 'boolean'
                ? raw.defaultSidebarCollapsed
                : DEFAULT_HYPER_PREFS.defaultSidebarCollapsed,
        customCss: typeof raw.customCss === 'string' ? raw.customCss : '',
        loginBgUrl: typeof raw.loginBgUrl === 'string' ? raw.loginBgUrl : '',
        authAlign: raw.authAlign === 'left' || raw.authAlign === 'right' ? raw.authAlign : 'center',
        authTitle: typeof raw.authTitle === 'string' && raw.authTitle.trim() ? raw.authTitle : 'Login',
        authSubtitle:
            typeof raw.authSubtitle === 'string' && raw.authSubtitle.trim()
                ? raw.authSubtitle
                : 'Sign in to your account',
        authShowDiscord: typeof raw.authShowDiscord === 'boolean' ? raw.authShowDiscord : true,
        authShowBilling: typeof raw.authShowBilling === 'boolean' ? raw.authShowBilling : true,
        mailAccentColor: normalizeHex(
            typeof raw.mailAccentColor === 'string' ? raw.mailAccentColor : '',
            DEFAULT_HYPER_COLORS.primary
        ),
        mailFooterText: typeof raw.mailFooterText === 'string' ? raw.mailFooterText : '',
        seoTitle: typeof raw.seoTitle === 'string' ? raw.seoTitle : '',
        seoDescription: typeof raw.seoDescription === 'string' ? raw.seoDescription : '',
        seoOgImage: typeof raw.seoOgImage === 'string' ? raw.seoOgImage : '',
        defaultPrivacyBlur: Number.isFinite(Number(raw.defaultPrivacyBlur))
            ? Math.max(3, Math.min(16, Math.round(Number(raw.defaultPrivacyBlur))))
            : DEFAULT_HYPER_PREFS.defaultPrivacyBlur,
        noticeEnabled: typeof raw.noticeEnabled === 'boolean' ? raw.noticeEnabled : DEFAULT_HYPER_PREFS.noticeEnabled,
        noticeDismissible:
            typeof raw.noticeDismissible === 'boolean' ? raw.noticeDismissible : DEFAULT_HYPER_PREFS.noticeDismissible,
        noticeTitle: typeof raw.noticeTitle === 'string' ? raw.noticeTitle : '',
        noticeBody: typeof raw.noticeBody === 'string' ? raw.noticeBody : '',
        noticeType,
        showEffect: typeof raw.showEffect === 'boolean' ? raw.showEffect : DEFAULT_HYPER_PREFS.showEffect,
        animateEffect: typeof raw.animateEffect === 'boolean' ? raw.animateEffect : DEFAULT_HYPER_PREFS.animateEffect,
        stopEffectOnMobile:
            typeof raw.stopEffectOnMobile === 'boolean' ? raw.stopEffectOnMobile : DEFAULT_HYPER_PREFS.stopEffectOnMobile,
        showStars: typeof raw.showStars === 'boolean' ? raw.showStars : DEFAULT_HYPER_PREFS.showStars,
        animateStars: typeof raw.animateStars === 'boolean' ? raw.animateStars : DEFAULT_HYPER_PREFS.animateStars,
        stopStarsOnMobile:
            typeof raw.stopStarsOnMobile === 'boolean' ? raw.stopStarsOnMobile : DEFAULT_HYPER_PREFS.stopStarsOnMobile,
        showGlobe: typeof raw.showGlobe === 'boolean' ? raw.showGlobe : DEFAULT_HYPER_PREFS.showGlobe,
        animateGlobe: typeof raw.animateGlobe === 'boolean' ? raw.animateGlobe : DEFAULT_HYPER_PREFS.animateGlobe,
        stopGlobeOnMobile:
            typeof raw.stopGlobeOnMobile === 'boolean' ? raw.stopGlobeOnMobile : DEFAULT_HYPER_PREFS.stopGlobeOnMobile,
        showCustomBg: typeof raw.showCustomBg === 'boolean' ? raw.showCustomBg : DEFAULT_HYPER_PREFS.showCustomBg,
        customBgUrl: typeof raw.customBgUrl === 'string' ? raw.customBgUrl : '',
        customBgType,
        customBgOpacity: Number.isFinite(bgOp) ? Math.max(0, Math.min(100, Math.round(bgOp))) : DEFAULT_HYPER_PREFS.customBgOpacity,
        customBgBlur: Number.isFinite(bgBlur) ? Math.max(0, Math.min(24, Math.round(bgBlur))) : DEFAULT_HYPER_PREFS.customBgBlur,
        enableNotifications:
            typeof raw.enableNotifications === 'boolean'
                ? raw.enableNotifications
                : DEFAULT_HYPER_PREFS.enableNotifications,
        enableSounds: typeof raw.enableSounds === 'boolean' ? raw.enableSounds : DEFAULT_HYPER_PREFS.enableSounds,
        soundVolume: Number.isFinite(vol) ? Math.max(0, Math.min(100, Math.round(vol))) : 100,
        privacyMode: typeof raw.privacyMode === 'boolean' ? raw.privacyMode : DEFAULT_HYPER_PREFS.privacyMode,
        sidebarCollapsed:
            typeof raw.sidebarCollapsed === 'boolean' ? raw.sidebarCollapsed : DEFAULT_HYPER_PREFS.sidebarCollapsed,
        dashboardView,
        discordUrl: typeof raw.discordUrl === 'string' ? raw.discordUrl : DEFAULT_HYPER_PREFS.discordUrl,
        billingUrl: typeof raw.billingUrl === 'string' ? raw.billingUrl : DEFAULT_HYPER_PREFS.billingUrl,
        knowledgebaseUrl:
            typeof raw.knowledgebaseUrl === 'string' ? raw.knowledgebaseUrl : DEFAULT_HYPER_PREFS.knowledgebaseUrl,
        orderServersUrl:
            typeof raw.orderServersUrl === 'string' ? raw.orderServersUrl : DEFAULT_HYPER_PREFS.orderServersUrl,
        supportUrl: typeof raw.supportUrl === 'string' ? raw.supportUrl : DEFAULT_HYPER_PREFS.supportUrl,
        announcementsUrl:
            typeof raw.announcementsUrl === 'string' ? raw.announcementsUrl : DEFAULT_HYPER_PREFS.announcementsUrl,
        statusUrl: typeof raw.statusUrl === 'string' ? raw.statusUrl : DEFAULT_HYPER_PREFS.statusUrl,
        serverBanners:
            raw.serverBanners && typeof raw.serverBanners === 'object' ? (raw.serverBanners as Record<string, string>) : {},
        addons,
    };
}

export function applyHyperPrefs(prefs: HyperPrefs = getHyperPrefs()): void {
    const root = document.documentElement;
    const c = prefs.colors;
    const rgb = hexToRgbString(c.primary);
    const preset = findPresetByHex(c.primary);

    root.setAttribute('data-theme', preset ? preset.id : 'custom');
    root.setAttribute('data-privacy', prefs.privacyMode ? 'true' : 'false');
    root.setAttribute('data-sidebar', prefs.sidebarCollapsed ? 'collapsed' : 'expanded');
    root.setAttribute('data-effect', prefs.showEffect ? 'true' : 'false');

    // Exact Hyper V1 variables
    root.style.setProperty('--hp-primary', c.primary);
    root.style.setProperty('--hp-primary-rgb', rgb);
    root.style.setProperty('--hp-primary-hover', c.primaryHover);
    root.style.setProperty('--hp-primary-light', lightenHex(c.primary, 0.22));
    root.style.setProperty('--hp-primary-dark', darkenHex(c.primary, 0.28));
    root.style.setProperty('--hp-primary-soft', `rgba(${rgb}, 0.12)`);
    root.style.setProperty('--hp-primary-tint', `rgba(${rgb}, 0.16)`);
    root.style.setProperty('--hp-primary-border', `rgba(${rgb}, 0.45)`);
    root.style.setProperty('--hp-primary-border-soft', `rgba(${rgb}, 0.25)`);
    root.style.setProperty('--hp-primary-glow', `rgba(${rgb}, 0.30)`);

    root.style.setProperty('--hp-accent', c.accent);
    root.style.setProperty('--hp-secondary', c.secondary);
    root.style.setProperty('--hp-bg', c.background);
    root.style.setProperty('--hp-muted', c.muted);
    root.style.setProperty('--hp-tooltip', c.tooltip);

    root.style.setProperty('--hp-text-primary', c.textPrimary);
    root.style.setProperty('--hp-text-foreground', c.textForeground);
    root.style.setProperty('--hp-text-secondary', c.textSecondary);
    root.style.setProperty('--hp-text-muted', c.textMuted);
    root.style.setProperty('--hp-text-destructive', c.textDestructive);

    root.style.setProperty('--hp-destructive', c.destructive);
    root.style.setProperty('--hp-destructive-hover', c.destructiveHover);

    // Compatibility aliases for existing ThunderCloud var names
    root.style.setProperty('--tc-bg-app', c.background);
    root.style.setProperty('--tc-bg-sidebar', 'rgba(20, 19, 19, 0.96)');
    root.style.setProperty('--tc-bg-topbar', 'rgba(18, 17, 17, 0.92)');
    root.style.setProperty('--tc-bg-card', 'rgba(20, 20, 20, 0.88)');
    root.style.setProperty('--tc-bg-elevated', c.muted);
    root.style.setProperty('--tc-bg-nested', 'rgba(12, 10, 9, 0.82)');
    root.style.setProperty('--tc-bg-input', '#0e0d0c');
    root.style.setProperty('--tc-bg-terminal', 'rgba(12, 11, 10, 0.92)');
    root.style.setProperty('--tc-border', 'rgba(255, 255, 255, 0.08)');
    root.style.setProperty('--tc-border-subtle', 'rgba(255, 255, 255, 0.06)');
    root.style.setProperty('--tc-border-strong', 'rgba(255, 255, 255, 0.14)');
    root.style.setProperty('--tc-text', c.textPrimary);
    root.style.setProperty('--tc-text-secondary', c.textMuted);
    root.style.setProperty('--tc-text-muted', '#737373');
    root.style.setProperty('--tc-accent-300', lightenHex(c.primary, 0.3));
    root.style.setProperty('--tc-accent-400', lightenHex(c.primary, 0.1));
    root.style.setProperty('--tc-accent-500', c.primary);
    root.style.setProperty('--tc-accent-600', c.primaryHover);
    root.style.setProperty('--tc-accent-700', darkenHex(c.primary, 0.18));
    root.style.setProperty('--tc-accent-800', darkenHex(c.primary, 0.4));
    root.style.setProperty('--tc-accent-900', darkenHex(c.primary, 0.65));
    root.style.setProperty('--tc-accent-soft', `rgba(${rgb}, 0.12)`);
    root.style.setProperty('--tc-accent-tint', `rgba(${rgb}, 0.16)`);
    root.style.setProperty('--tc-accent-border', `rgba(${rgb}, 0.48)`);
    root.style.setProperty('--tc-accent-border-soft', `rgba(${rgb}, 0.25)`);

    // Apply selected Google Font dynamically
    const fontName = prefs.addons.customFonts && prefs.fontFamily ? prefs.fontFamily : 'Poppins';
    root.style.setProperty('--hp-font', `'${fontName}', 'Poppins', 'IBM Plex Sans', system-ui, -apple-system, sans-serif`);
    const fontLinkId = 'hp-dynamic-google-font';
    if (fontName && fontName !== 'Poppins') {
        const href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fontName).replace(/%20/g, '+')}:wght@400;500;600;700&display=swap`;
        let linkEl = document.getElementById(fontLinkId) as HTMLLinkElement | null;
        if (!linkEl) {
            linkEl = document.createElement('link');
            linkEl.id = fontLinkId;
            linkEl.rel = 'stylesheet';
            document.head.appendChild(linkEl);
        }
        if (linkEl.href !== href) linkEl.href = href;
    }

    // Apply Privacy Mode blur strength configured in Addon Manager / Theme Studio
    const privacyCfg = prefs.addons.configs?.['privacy-mode'];
    const rawBlur = Number(privacyCfg?.blurPx ?? prefs.defaultPrivacyBlur);
    const privacyBlur = Number.isFinite(rawBlur) ? Math.max(3, Math.min(16, rawBlur)) : 6;
    root.style.setProperty('--hp-privacy-blur', `${privacyBlur}px`);

    // Apply live border radius & surface opacity
    const radius = Number.isFinite(prefs.borderRadius) ? Math.max(4, Math.min(20, prefs.borderRadius)) : 12;
    const surfAlpha = Number.isFinite(prefs.surfaceOpacity) ? Math.max(0.55, Math.min(1, prefs.surfaceOpacity / 100)) : 0.92;
    root.style.setProperty('--hp-radius', `${radius}px`);
    root.style.setProperty('--hp-surface', `rgba(20, 19, 19, ${surfAlpha.toFixed(2)})`);
    root.setAttribute('data-nav-layout', prefs.navbarLayout === 'topbar' ? 'topbar' : 'sidebar');

    // Safely inject admin custom CSS if set
    const cssId = 'hp-custom-css';
    let cssEl = document.getElementById(cssId) as HTMLStyleElement | null;
    if (prefs.customCss && prefs.customCss.trim()) {
        const cleanCss = prefs.customCss.replace(/<\/?\s*(style|script)\b[^>]*>/gi, '');
        if (!cssEl) {
            cssEl = document.createElement('style');
            cssEl.id = cssId;
            document.head.appendChild(cssEl);
        }
        cssEl.textContent = cleanCss;
    } else if (cssEl) {
        cssEl.textContent = '';
    }

    // Update browser theme-color meta
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = c.background;
}

export function saveHyperPrefs(next: HyperPrefs): HyperPrefs {
    try {
        localStorage.setItem(
            UI_STORAGE_KEY,
            JSON.stringify({
                sidebarCollapsed: next.sidebarCollapsed,
                dashboardView: next.dashboardView,
                privacyMode: next.privacyMode,
            })
        );
        if (isCurrentUserAdmin()) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        }
    } catch {
        // ignore storage errors
    }
    applyHyperPrefs(next);
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: next }));
    window.dispatchEvent(new CustomEvent('tc:prefs', { detail: next }));
    return next;
}

export type HyperPrefsPatch = Partial<Omit<HyperPrefs, 'colors' | 'addons'>> & {
    colors?: Partial<HyperColorTokens>;
    addons?: Partial<HyperAddonPrefs>;
};

export function updateHyperPrefs(patch: HyperPrefsPatch): HyperPrefs {
    const current = getHyperPrefs();
    const admin = isCurrentUserAdmin();

    // Non-admins may only update personal UI layout toggles (sidebar/view/privacy), never theme/branding/addons.
    const next: HyperPrefs = admin
        ? {
              ...current,
              ...patch,
              colors: patch.colors ? { ...current.colors, ...patch.colors } : current.colors,
              addons: patch.addons ? { ...current.addons, ...patch.addons } : current.addons,
              soundVolume:
                  typeof patch.soundVolume === 'number'
                      ? Math.max(0, Math.min(100, Math.round(patch.soundVolume)))
                      : current.soundVolume,
          }
        : {
              ...current,
              sidebarCollapsed:
                  typeof patch.sidebarCollapsed === 'boolean' ? patch.sidebarCollapsed : current.sidebarCollapsed,
              dashboardView: patch.dashboardView ?? current.dashboardView,
              privacyMode: typeof patch.privacyMode === 'boolean' ? patch.privacyMode : current.privacyMode,
          };

    return saveHyperPrefs(next);
}

export function applyPresetColor(preset: HyperPreset): HyperPrefs {
    return updateHyperPrefs({
        colors: {
            primary: preset.primary,
            primaryHover: preset.hover,
        },
    });
}

export function resetHyperPrefs(): HyperPrefs {
    return saveHyperPrefs({
        ...DEFAULT_HYPER_PREFS,
        colors: { ...DEFAULT_HYPER_COLORS },
        addons: { ...DEFAULT_HYPER_ADDONS },
    });
}

export function exportHyperPrefsJson(prefs: HyperPrefs = getHyperPrefs()): string {
    return JSON.stringify(prefs, null, 2);
}

export function importHyperPrefsJson(raw: string): HyperPrefs {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
        throw new Error('Invalid theme JSON file.');
    }
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    } catch {
        // ignore storage quota errors
    }
    const merged = getHyperPrefs();
    return saveHyperPrefs(merged);
}

export function playHyperTestSound(volume = 100): void {
    try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const vol = Math.max(0.01, Math.min(1, volume / 100)) * 0.16;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08);

        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.28);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
        osc.onended = () => ctx.close().catch(() => undefined);
    } catch {
        // ignore audio errors
    }
}

export function getAddonConfig<T extends Record<string, unknown> = Record<string, string | number | boolean>>(
    prefs: HyperPrefs,
    id: string
): Partial<T> {
    const entry = prefs?.addons?.configs?.[id];
    return entry && typeof entry === 'object' && !Array.isArray(entry) ? (entry as Partial<T>) : {};
}

export function useHyperPrefs(): [HyperPrefs, (patch: HyperPrefsPatch) => void] {
    const [prefs, setPrefs] = useState<HyperPrefs>(getHyperPrefs);

    useEffect(() => {
        applyHyperPrefs(prefs);
        const handler = (event: Event) => {
            const custom = event as CustomEvent<HyperPrefs>;
            setPrefs(custom.detail ?? getHyperPrefs());
        };
        const storageHandler = (e: StorageEvent) => {
            if (!e.key || e.key === STORAGE_KEY || e.key === UI_STORAGE_KEY) {
                const fresh = getHyperPrefs();
                applyHyperPrefs(fresh);
                setPrefs(fresh);
            }
        };
        window.addEventListener(EVENT_NAME, handler);
        window.addEventListener('storage', storageHandler);
        return () => {
            window.removeEventListener(EVENT_NAME, handler);
            window.removeEventListener('storage', storageHandler);
        };
    }, []);

    return [prefs, (patch) => updateHyperPrefs(patch)];
}

// Compatibility exports for existing imports during transition
export const getThunderCloudPrefs = getHyperPrefs;
export const applyThunderCloudPrefs = applyHyperPrefs;
export const updateThunderCloudPrefs = updateHyperPrefs;
export const useThunderCloudPrefs = useHyperPrefs;
