<!DOCTYPE html>
<html data-theme="rose" data-color-mode="dark" data-privacy="false" data-sidebar="expanded" data-effect="true">
    <head>
        <title>{{ config('app.name', 'ThunderCloud') }} I Dashboard</title>

        @section('meta')
            <meta charset="utf-8">
            <meta http-equiv="X-UA-Compatible" content="IE=edge">
            <meta content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" name="viewport">
            <meta name="csrf-token" content="{{ csrf_token() }}">
            <meta name="robots" content="noindex">
            @if(!empty($siteConfiguration['hyperPrefs']['seoDescription']))
                <meta name="description" content="{{ $siteConfiguration['hyperPrefs']['seoDescription'] }}">
            @endif
            @php
                $faviconCfg = $siteConfiguration['hyperPrefs']['addons']['configs']['favicon-manager'] ?? [];
                $faviconEnabled = ($siteConfiguration['hyperPrefs']['addons']['catalog']['favicon-manager'] ?? true) !== false;
                $customFav = is_string($faviconCfg['faviconUrl'] ?? null) ? trim($faviconCfg['faviconUrl']) : '';
                $customApple = is_string($faviconCfg['appleTouchIconUrl'] ?? null) ? trim($faviconCfg['appleTouchIconUrl']) : '';
                $safeHref = fn (string $u): string => ($u !== '' && (preg_match('/^https?:\/\//i', $u) || (str_starts_with($u, '/') && !str_starts_with($u, '//')))) ? $u : '';
                $favHref = $faviconEnabled ? $safeHref($customFav) : '';
                $appleHref = $faviconEnabled ? $safeHref($customApple) : '';
            @endphp
            <link rel="apple-touch-icon" sizes="180x180" href="{{ $appleHref !== '' ? $appleHref : '/favicons/apple-touch-icon.png' }}">
            <link rel="icon" type="image/png" sizes="32x32" href="{{ $favHref !== '' ? $favHref : '/favicons/favicon-32x32.png' }}">
            <link rel="icon" type="image/png" sizes="16x16" href="{{ $favHref !== '' ? $favHref : '/favicons/favicon-16x16.png' }}">
            <link rel="manifest" href="/favicons/manifest.json">
            <link rel="shortcut icon" href="{{ $favHref !== '' ? $favHref : '/favicons/favicon.ico' }}">
            <meta name="theme-color" content="#0c0a09">
            <link rel="preconnect" href="https://fonts.googleapis.com">
            <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
            <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
            <script>
                (function () {
                    try {
                        var root = document.documentElement;
                        var serverPrefs = {!! json_encode($siteConfiguration['hyperPrefs'] ?? null) !!};
                        var uiRaw = localStorage.getItem('hyper-v1-ui');
                        var uiPrefs = uiRaw ? JSON.parse(uiRaw) : {};
                        var prefs = (serverPrefs && typeof serverPrefs === 'object') ? serverPrefs : null;
                        if (!prefs && @json((bool) optional(Auth::user())->root_admin)) {
                            var raw = localStorage.getItem('hyper-v1-prefs');
                            prefs = raw ? JSON.parse(raw) : null;
                        }
                        if (!prefs || typeof prefs !== 'object') return;
                        var c = prefs.colors || {};
                        var hexRe = /^#[0-9a-fA-F]{6}$/;
                        var primary = hexRe.test(c.primary) ? c.primary : '#f43f5e';
                        var n = parseInt(primary.slice(1), 16);
                        var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
                        var rgb = r + ', ' + g + ', ' + b;
                        root.style.setProperty('--hp-primary', primary);
                        root.style.setProperty('--hp-primary-rgb', rgb);
                        root.style.setProperty('--hp-primary-hover', hexRe.test(c.primaryHover) ? c.primaryHover : primary);
                        root.style.setProperty('--hp-primary-soft', 'rgba(' + rgb + ', 0.12)');
                        root.style.setProperty('--hp-primary-tint', 'rgba(' + rgb + ', 0.16)');
                        root.style.setProperty('--hp-primary-border', 'rgba(' + rgb + ', 0.45)');
                        root.style.setProperty('--hp-primary-border-soft', 'rgba(' + rgb + ', 0.25)');
                        root.setAttribute('data-privacy', uiPrefs.privacyMode ? 'true' : 'false');
                        root.setAttribute('data-sidebar', uiPrefs.sidebarCollapsed ? 'collapsed' : 'expanded');
                        root.setAttribute('data-effect', prefs.showEffect === false ? 'false' : 'true');
                        var isAdmin = @json((bool) optional(Auth::user())->root_admin);
                        var colorMode = ((!prefs.enforceTheme || isAdmin) && (uiPrefs.colorMode === 'light' || uiPrefs.colorMode === 'dark'))
                            ? uiPrefs.colorMode
                            : (prefs.colorMode === 'light' ? 'light' : 'dark');
                        var isLight = colorMode === 'light';
                        root.setAttribute('data-color-mode', colorMode);
                        root.style.colorScheme = colorMode;
                        if (isLight) {
                            root.style.setProperty('--hp-bg', '#f1f5f9');
                            root.style.setProperty('--hp-accent', '#e2e8f0');
                            root.style.setProperty('--hp-secondary', '#e2e8f0');
                            root.style.setProperty('--hp-muted', '#e2e8f0');
                            root.style.setProperty('--hp-tooltip', '#0f172a');
                            root.style.setProperty('--hp-text-primary', '#0f172a');
                            root.style.setProperty('--hp-text-foreground', '#1e293b');
                            root.style.setProperty('--hp-text-secondary', '#334155');
                            root.style.setProperty('--hp-text-muted', '#64748b');
                        } else {
                            if (hexRe.test(c.background)) root.style.setProperty('--hp-bg', c.background);
                            if (hexRe.test(c.accent)) root.style.setProperty('--hp-accent', c.accent);
                            if (hexRe.test(c.secondary)) root.style.setProperty('--hp-secondary', c.secondary);
                            if (hexRe.test(c.muted)) root.style.setProperty('--hp-muted', c.muted);
                            if (hexRe.test(c.tooltip)) root.style.setProperty('--hp-tooltip', c.tooltip);
                            if (hexRe.test(c.textPrimary)) root.style.setProperty('--hp-text-primary', c.textPrimary);
                            if (hexRe.test(c.textForeground)) root.style.setProperty('--hp-text-foreground', c.textForeground);
                            if (hexRe.test(c.textSecondary)) root.style.setProperty('--hp-text-secondary', c.textSecondary);
                            if (hexRe.test(c.textMuted)) root.style.setProperty('--hp-text-muted', c.textMuted);
                        }
                        if (hexRe.test(c.textDestructive)) root.style.setProperty('--hp-text-destructive', c.textDestructive);
                        if (hexRe.test(c.destructive)) root.style.setProperty('--hp-destructive', c.destructive);
                        if (hexRe.test(c.destructiveHover)) root.style.setProperty('--hp-destructive-hover', c.destructiveHover);
                        if (typeof prefs.fontFamily === 'string' && /^[A-Za-z0-9 ]{1,40}$/.test(prefs.fontFamily) && (!prefs.addons || prefs.addons.customFonts !== false)) {
                            root.style.setProperty('--hp-font', "'" + prefs.fontFamily + "', 'Poppins', 'IBM Plex Sans', system-ui, sans-serif");
                            if (prefs.fontFamily !== 'Poppins') {
                                var fl = document.createElement('link');
                                fl.id = 'hp-dynamic-google-font';
                                fl.rel = 'stylesheet';
                                fl.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(prefs.fontFamily).replace(/%20/g, '+') + ':wght@400;500;600;700&display=swap';
                                document.head.appendChild(fl);
                            }
                        }
                    } catch (e) {}
                })();
            </script>
        @show

        @section('user-data')
            @if(!is_null(Auth::user()))
                <script>
                    window.PterodactylUser = {!! json_encode(Auth::user()->toVueObject()) !!};
                </script>
            @endif
            @if(!empty($siteConfiguration))
                <script>
                    window.SiteConfiguration = {!! json_encode($siteConfiguration) !!};
                </script>
            @endif
        @show

        @yield('assets')

        @include('layouts.scripts')
    </head>
    <body class="bg-neutral-900 text-neutral-100">
        @section('content')
            @yield('above-container')
            @yield('container')
            @yield('below-container')
        @show
        @section('scripts')
            {!! $asset->js('main.js') !!}
        @show
    </body>
</html>
