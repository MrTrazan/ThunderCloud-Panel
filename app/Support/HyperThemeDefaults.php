<?php

namespace Pterodactyl\Support;

use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;

class HyperThemeDefaults
{
    public const SETTINGS_KEY = 'settings::hyper:prefs';

    public static function defaults(): array
    {
        return [
            'colors' => [
                'primary' => '#f43f5e',
                'primaryHover' => '#e44b63',
                'accent' => '#292524',
                'secondary' => '#27272a',
                'background' => '#0c0a09',
                'muted' => '#262626',
                'tooltip' => '#1f2937',
                'textPrimary' => '#ffffff',
                'textForeground' => '#f2f2f2',
                'textSecondary' => '#fafafa',
                'textMuted' => '#a1a1aa',
                'textDestructive' => '#fef2f2',
                'destructive' => '#7f1d1d',
                'destructiveHover' => '#ff0000',
            ],
            'logoMode' => 'text',
            'logoUrl' => '',
            'logoLightUrl' => '',
            'faviconUrl' => '',
            'copyrightText' => '',
            'fontFamily' => 'Poppins',
            'enforceTheme' => false,
            'borderRadius' => 12,
            'surfaceOpacity' => 92,
            'consoleFontSize' => 14,
            'dashboardView' => 'grid',
            'navbarLayout' => 'sidebar',
            'defaultSidebarCollapsed' => false,
            'customCss' => '',
            'loginBgUrl' => '',
            'authAlign' => 'center',
            'authTitle' => 'Login',
            'authSubtitle' => 'Sign in to your account',
            'authShowDiscord' => true,
            'authShowBilling' => true,
            'mailAccentColor' => '#f43f5e',
            'mailFooterText' => '',
            'seoTitle' => '',
            'seoDescription' => '',
            'seoOgImage' => '',
            'defaultPrivacyBlur' => 6,
            'noticeEnabled' => false,
            'noticeDismissible' => false,
            'noticeTitle' => '',
            'noticeBody' => '',
            'noticeType' => 'info',
            'showEffect' => true,
            'animateEffect' => true,
            'stopEffectOnMobile' => true,
            'showStars' => true,
            'animateStars' => true,
            'stopStarsOnMobile' => true,
            'showGlobe' => true,
            'animateGlobe' => true,
            'stopGlobeOnMobile' => true,
            'showCustomBg' => false,
            'customBgUrl' => '',
            'customBgType' => 'image',
            'customBgOpacity' => 65,
            'customBgBlur' => 0,
            'enableNotifications' => false,
            'enableSounds' => true,
            'soundVolume' => 100,
            'discordUrl' => 'https://discord.gg/',
            'billingUrl' => '',
            'knowledgebaseUrl' => '',
            'orderServersUrl' => '',
            'supportUrl' => '',
            'announcementsUrl' => '',
            'statusUrl' => '',
            'serverBanners' => [],
            'addons' => [
                'allowUsernameChange' => true,
                'allowEmailChange' => true,
                'allowUserRegistration' => true,
                'turnstileEnabled' => false,
                'turnstileSiteKey' => '',
                'demoMode' => false,
                'adminDemoMode' => false,
                'flipCards' => true,
                'serverSorter' => true,
                'mcUtilsEnabled' => true,
                'playerManager' => true,
                'propertiesEditor' => true,
                'pluginManager' => true,
                'modManager' => true,
                'versionManager' => true,
                'uploadFromUrl' => true,
                'consoleFilters' => true,
                'pasteRsSharing' => true,
                'commandHistory' => true,
                'dashboardNotices' => true,
                'customFonts' => true,
                'privacyModeAddon' => true,
                'serverSearch' => true,
                'adminThemeAddon' => true,
                'resourceMonitor' => true,
                'catalog' => HyperAddonCatalog::defaultCatalogStates(),
                'configs' => [],
            ],
        ];
    }

    public static function safeRead(SettingsRepositoryInterface $settings): array
    {
        $defaults = self::defaults();

        try {
            $raw = $settings->get(self::SETTINGS_KEY);
            if (!is_string($raw) || trim($raw) === '') {
                return $defaults;
            }
            $decoded = json_decode($raw, true);
            if (!is_array($decoded)) {
                return $defaults;
            }

            return self::sanitize($decoded, $defaults);
        } catch (\Throwable) {
            return $defaults;
        }
    }

    /**
     * Returns prefs safe for injection into client-facing HTML (strips secret addon config keys).
     */
    public static function publicPrefs(SettingsRepositoryInterface $settings): array
    {
        $prefs = self::safeRead($settings);
        $secrets = HyperAddonCatalog::secretConfigKeys();
        if (!empty($prefs['addons']['configs']) && is_array($prefs['addons']['configs'])) {
            foreach ($secrets as $addonId => $keys) {
                if (!isset($prefs['addons']['configs'][$addonId]) || !is_array($prefs['addons']['configs'][$addonId])) {
                    continue;
                }
                foreach ($keys as $secretKey) {
                    unset($prefs['addons']['configs'][$addonId][$secretKey]);
                }
                if (empty($prefs['addons']['configs'][$addonId])) {
                    unset($prefs['addons']['configs'][$addonId]);
                }
            }
        }

        return $prefs;
    }

    public static function sanitize(array $input, ?array $base = null): array
    {
        $base = $base ?? self::defaults();
        $out = $base;

        if (isset($input['colors']) && is_array($input['colors'])) {
            foreach ($base['colors'] as $k => $defaultHex) {
                $val = $input['colors'][$k] ?? ($out['colors'][$k] ?? $defaultHex);
                if (is_string($val) && preg_match('/^#[0-9a-fA-F]{6}$/', trim($val)) === 1) {
                    $out['colors'][$k] = strtolower(trim($val));
                }
            }
        }

        if (isset($input['logoMode']) && in_array($input['logoMode'], ['artwork', 'text', 'both'], true)) {
            $out['logoMode'] = $input['logoMode'];
        }

        $out['logoUrl'] = self::sanitizeMediaUrl($input['logoUrl'] ?? $out['logoUrl']);
        $out['logoLightUrl'] = self::sanitizeMediaUrl($input['logoLightUrl'] ?? $out['logoLightUrl']);
        $out['faviconUrl'] = self::sanitizeMediaUrl($input['faviconUrl'] ?? $out['faviconUrl']);
        $out['customBgUrl'] = self::sanitizeMediaUrl($input['customBgUrl'] ?? $out['customBgUrl']);
        $out['loginBgUrl'] = self::sanitizeMediaUrl($input['loginBgUrl'] ?? $out['loginBgUrl']);
        $out['seoOgImage'] = self::sanitizeMediaUrl($input['seoOgImage'] ?? $out['seoOgImage']);

        if (isset($input['authAlign']) && in_array($input['authAlign'], ['left', 'center', 'right'], true)) {
            $out['authAlign'] = $input['authAlign'];
        }
        if (isset($input['dashboardView']) && in_array($input['dashboardView'], ['grid', 'wide', 'list'], true)) {
            $out['dashboardView'] = $input['dashboardView'];
        }
        if (isset($input['navbarLayout']) && in_array($input['navbarLayout'], ['sidebar', 'topbar'], true)) {
            $out['navbarLayout'] = $input['navbarLayout'];
        }
        foreach ([
            'authTitle' => 60,
            'authSubtitle' => 120,
            'mailFooterText' => 180,
            'seoTitle' => 90,
            'seoDescription' => 240,
        ] as $strKey => $maxLen) {
            if (array_key_exists($strKey, $input) && is_string($input[$strKey])) {
                $out[$strKey] = mb_substr(trim($input[$strKey]), 0, $maxLen);
            }
        }
        if (isset($input['mailAccentColor']) && is_string($input['mailAccentColor']) && preg_match('/^#[0-9a-fA-F]{6}$/', trim($input['mailAccentColor'])) === 1) {
            $out['mailAccentColor'] = strtolower(trim($input['mailAccentColor']));
        }
        if (array_key_exists('customCss', $input) && is_string($input['customCss'])) {
            $safeCss = preg_replace('/<\s*\/?\s*style\b[^>]*>/i', '', $input['customCss']) ?? '';
            $safeCss = preg_replace('/<\s*\/?\s*script\b[^>]*>/i', '', $safeCss) ?? '';
            $out['customCss'] = mb_substr($safeCss, 0, 8000);
        }
        if (array_key_exists('borderRadius', $input) && is_numeric($input['borderRadius'])) {
            $out['borderRadius'] = max(4, min(20, (int) $input['borderRadius']));
        }
        if (array_key_exists('surfaceOpacity', $input) && is_numeric($input['surfaceOpacity'])) {
            $out['surfaceOpacity'] = max(55, min(100, (int) $input['surfaceOpacity']));
        }
        if (array_key_exists('consoleFontSize', $input) && is_numeric($input['consoleFontSize'])) {
            $out['consoleFontSize'] = max(11, min(20, (int) $input['consoleFontSize']));
        }
        if (array_key_exists('defaultPrivacyBlur', $input) && is_numeric($input['defaultPrivacyBlur'])) {
            $out['defaultPrivacyBlur'] = max(3, min(16, (int) $input['defaultPrivacyBlur']));
        }

        if (isset($input['customBgType']) && in_array($input['customBgType'], ['image', 'video'], true)) {
            $out['customBgType'] = $input['customBgType'];
        }

        if (array_key_exists('copyrightText', $input) && is_string($input['copyrightText'])) {
            $out['copyrightText'] = mb_substr(trim($input['copyrightText']), 0, 80);
        }

        if (isset($input['fontFamily']) && is_string($input['fontFamily']) && in_array($input['fontFamily'], HyperAddonCatalog::ALLOWED_FONTS, true)) {
            $out['fontFamily'] = $input['fontFamily'];
        }

        if (array_key_exists('noticeTitle', $input) && is_string($input['noticeTitle'])) {
            $out['noticeTitle'] = mb_substr(trim($input['noticeTitle']), 0, 120);
        }

        if (array_key_exists('noticeBody', $input) && is_string($input['noticeBody'])) {
            $out['noticeBody'] = mb_substr(trim($input['noticeBody']), 0, 400);
        }

        if (isset($input['noticeType']) && in_array($input['noticeType'], ['info', 'success', 'warning', 'danger'], true)) {
            $out['noticeType'] = $input['noticeType'];
        }

        foreach ([
            'enforceTheme',
            'noticeEnabled',
            'noticeDismissible',
            'authShowDiscord',
            'authShowBilling',
            'defaultSidebarCollapsed',
            'showEffect', 'animateEffect', 'stopEffectOnMobile',
            'showStars', 'animateStars', 'stopStarsOnMobile',
            'showGlobe', 'animateGlobe', 'stopGlobeOnMobile',
            'showCustomBg',
            'enableNotifications', 'enableSounds',
        ] as $boolKey) {
            if (array_key_exists($boolKey, $input)) {
                $out[$boolKey] = (bool) $input[$boolKey];
            }
        }

        if (array_key_exists('soundVolume', $input) && is_numeric($input['soundVolume'])) {
            $out['soundVolume'] = max(0, min(100, (int) $input['soundVolume']));
        }

        if (array_key_exists('customBgOpacity', $input) && is_numeric($input['customBgOpacity'])) {
            $out['customBgOpacity'] = max(0, min(100, (int) $input['customBgOpacity']));
        }

        if (array_key_exists('customBgBlur', $input) && is_numeric($input['customBgBlur'])) {
            $out['customBgBlur'] = max(0, min(24, (int) $input['customBgBlur']));
        }

        foreach (['discordUrl', 'billingUrl', 'knowledgebaseUrl', 'orderServersUrl', 'supportUrl', 'announcementsUrl', 'statusUrl'] as $linkKey) {
            if (array_key_exists($linkKey, $input)) {
                $out[$linkKey] = self::sanitizeLinkUrl($input[$linkKey]);
            }
        }

        if (isset($input['serverBanners']) && is_array($input['serverBanners'])) {
            $banners = [];
            foreach ($input['serverBanners'] as $uuid => $url) {
                if (is_string($uuid) && preg_match('/^[a-zA-Z0-9-]{8,64}$/', $uuid) === 1) {
                    $clean = self::sanitizeMediaUrl($url);
                    if ($clean !== '') {
                        $banners[$uuid] = $clean;
                    }
                }
            }
            $out['serverBanners'] = $banners;
        }

        if (isset($input['addons']) && is_array($input['addons'])) {
            foreach ([
                'allowUsernameChange',
                'allowEmailChange',
                'allowUserRegistration',
                'turnstileEnabled',
                'demoMode',
                'adminDemoMode',
                'flipCards',
                'serverSorter',
                'mcUtilsEnabled',
                'playerManager',
                'propertiesEditor',
                'pluginManager',
                'modManager',
                'versionManager',
                'uploadFromUrl',
                'consoleFilters',
                'pasteRsSharing',
                'commandHistory',
                'dashboardNotices',
                'customFonts',
                'privacyModeAddon',
                'serverSearch',
                'adminThemeAddon',
                'resourceMonitor',
            ] as $addonBool) {
                if (array_key_exists($addonBool, $input['addons'])) {
                    $out['addons'][$addonBool] = (bool) $input['addons'][$addonBool];
                }
            }
            if (array_key_exists('turnstileSiteKey', $input['addons']) && is_string($input['addons']['turnstileSiteKey'])) {
                $out['addons']['turnstileSiteKey'] = mb_substr(trim($input['addons']['turnstileSiteKey']), 0, 128);
            }
            $validCatalog = HyperAddonCatalog::defaultCatalogStates();
            $currentCatalog = isset($out['addons']['catalog']) && is_array($out['addons']['catalog'])
                ? $out['addons']['catalog']
                : $validCatalog;
            $nextCatalog = array_merge($validCatalog, array_intersect_key($currentCatalog, $validCatalog));
            if (isset($input['addons']['catalog']) && is_array($input['addons']['catalog'])) {
                foreach ($validCatalog as $slug => $_default) {
                    if (array_key_exists($slug, $input['addons']['catalog'])) {
                        $nextCatalog[$slug] = (bool) $input['addons']['catalog'][$slug];
                    }
                }
            }
            $out['addons']['catalog'] = $nextCatalog;

            $schemas = HyperAddonCatalog::configSchemas();
            $currentConfigs = isset($out['addons']['configs']) && is_array($out['addons']['configs'])
                ? $out['addons']['configs']
                : [];
            if (isset($input['addons']['configs']) && is_array($input['addons']['configs'])) {
                $nextConfigs = $currentConfigs;
                foreach ($input['addons']['configs'] as $addonId => $cfg) {
                    if (!isset($schemas[$addonId])) {
                        continue;
                    }
                    if ($cfg === null || (is_array($cfg) && empty($cfg))) {
                        unset($nextConfigs[$addonId]);
                        continue;
                    }
                    if (!is_array($cfg)) {
                        continue;
                    }
                    $allowedFields = [];
                    foreach ($schemas[$addonId] as $fieldDef) {
                        $allowedFields[$fieldDef['key']] = $fieldDef;
                    }
                    $cleanCfg = [];
                    foreach ($cfg as $fk => $fv) {
                        if (!isset($allowedFields[$fk])) {
                            continue;
                        }
                        $type = $allowedFields[$fk]['type'] ?? 'text';
                        if ($type === 'toggle') {
                            $cleanCfg[$fk] = (bool) $fv;
                        } elseif ($type === 'number') {
                            if (is_numeric($fv)) {
                                $num = (int) $fv;
                                if (isset($allowedFields[$fk]['min'])) {
                                    $num = max((int) $allowedFields[$fk]['min'], $num);
                                }
                                if (isset($allowedFields[$fk]['max'])) {
                                    $num = min((int) $allowedFields[$fk]['max'], $num);
                                }
                                $cleanCfg[$fk] = $num;
                            }
                        } elseif ($type === 'select') {
                            $valStr = is_string($fv) ? trim($fv) : '';
                            if (isset($allowedFields[$fk]['options'][$valStr])) {
                                $cleanCfg[$fk] = $valStr;
                            }
                        } elseif (is_string($fv)) {
                            $trimmed = mb_substr(trim($fv), 0, 1000);
                            if ($trimmed !== '') {
                                $cleanCfg[$fk] = $trimmed;
                            }
                        }
                    }
                    if (!empty($cleanCfg)) {
                        $nextConfigs[$addonId] = $cleanCfg;
                    } else {
                        unset($nextConfigs[$addonId]);
                    }
                }
                $out['addons']['configs'] = $nextConfigs;
            } else {
                $out['addons']['configs'] = $currentConfigs;
            }
        }

        return $out;
    }

    private static function sanitizeMediaUrl(mixed $value): string
    {
        if (!is_string($value)) {
            return '';
        }
        $clean = trim($value);
        if ($clean === '') {
            return '';
        }
        // Only allow http(s) URLs or local site-relative paths (/themes/...) — avoid storing large base64 strings in DB TEXT column.
        if (str_starts_with($clean, '/') && !str_starts_with($clean, '//')) {
            return mb_substr($clean, 0, 512);
        }
        if (preg_match('/^https?:\/\//i', $clean) === 1) {
            return mb_substr($clean, 0, 512);
        }

        return '';
    }

    private static function sanitizeLinkUrl(mixed $value): string
    {
        if (!is_string($value)) {
            return '';
        }
        $clean = trim($value);
        if ($clean === '') {
            return '';
        }
        if (preg_match('/^https?:\/\//i', $clean) === 1 || (str_starts_with($clean, '/') && !str_starts_with($clean, '//'))) {
            return mb_substr($clean, 0, 512);
        }

        return '';
    }
}
