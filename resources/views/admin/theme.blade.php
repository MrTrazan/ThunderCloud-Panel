@extends('layouts.admin')

@section('title')
    Admin Theme
@endsection

@section('content-header')
    <h1 style="font-size:26px;font-weight:700;">Admin Theme <small style="font-size:15px;">Hyper Studio — customize branding, layout, effects, auth, permissions, and server visuals.</small></h1>
    <ol class="breadcrumb" style="font-size:13px;">
        <li><a href="{{ route('admin.index') }}">Admin</a></li>
        <li class="active">Admin Theme</li>
    </ol>
@endsection

@section('content')
<style>
    .hp-studio {
        display: grid;
        grid-template-columns: 184px minmax(370px, 470px) minmax(440px, 1fr);
        background: #0c0c0e;
        border: 1px solid rgba(255, 255, 255, 0.09);
        border-radius: 16px;
        overflow: hidden;
        min-height: 740px;
        box-shadow: 0 28px 72px rgba(0, 0, 0, 0.58);
    }
    @media (max-width: 1280px) {
        .hp-studio { grid-template-columns: 176px 1fr; }
        .hp-studio-preview-col { grid-column: 1 / -1; border-top: 1px solid rgba(255,255,255,0.08); }
    }
    @media (max-width: 740px) {
        .hp-studio { grid-template-columns: 1fr; }
        .hp-studio-rail {
            flex-direction: row !important;
            flex-wrap: nowrap;
            overflow-x: auto;
            border-right: none !important;
            border-bottom: 1px solid rgba(255,255,255,0.08);
            padding: 10px !important;
        }
        .hp-rail-btn { width: auto !important; flex-shrink: 0; height: 38px !important; padding: 0 12px !important; }
    }
    .hp-studio-rail {
        background: #09090b;
        border-right: 1px solid rgba(255, 255, 255, 0.08);
        padding: 14px 10px;
        display: flex;
        flex-direction: column;
        gap: 4px;
    }
    .hp-rail-btn {
        width: 100%;
        height: 40px;
        padding: 0 12px;
        border-radius: 10px;
        border: 1px solid transparent;
        background: transparent;
        color: #a1a1aa;
        display: inline-flex;
        align-items: center;
        gap: 11px;
        cursor: pointer;
        font-size: 13.5px;
        font-weight: 500;
        text-align: left;
        white-space: nowrap;
        transition: background-color .14s, color .14s, border-color .14s;
        text-decoration: none !important;
    }
    .hp-rail-btn i { width: 16px; text-align: center; font-size: 14px; }
    .hp-rail-btn:hover { background: rgba(255,255,255,0.06); color: #fff; }
    .hp-rail-btn.is-active {
        background: rgba(var(--hp-primary-rgb), 0.16);
        border-color: rgba(var(--hp-primary-rgb), 0.42);
        color: #fff;
        font-weight: 600;
    }
    .hp-rail-btn.is-active i { color: var(--hp-primary); }
    .hp-rail-info {
        color: var(--hp-primary) !important;
        font-weight: 600;
        margin-bottom: 4px;
    }
    .hp-studio-pane {
        border-right: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        flex-direction: column;
        min-width: 0;
        background: #101012;
    }
    .hp-studio-scroll {
        flex: 1;
        padding: 22px 24px;
        overflow-y: auto;
        max-height: 675px;
    }
    .hp-sec-head {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 16px;
    }
    .hp-sec-head span {
        font-size: 11.5px;
        font-weight: 700;
        letter-spacing: 0.10em;
        color: var(--hp-primary);
        text-transform: uppercase;
        white-space: nowrap;
    }
    .hp-sec-head i { flex: 1; height: 1px; background: rgba(255,255,255,0.09); }
    .hp-field-title { font-size: 14.5px; font-weight: 600; color: #fff; margin: 0 0 3px; }
    .hp-field-sub { font-size: 12.5px; color: #a1a1aa; margin: 0 0 10px; line-height: 1.45; }
    .hp-mode-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 9px;
        margin-bottom: 18px;
    }
    .hp-mode-card {
        background: #151518;
        border: 1px solid rgba(255,255,255,0.09);
        border-radius: 12px;
        padding: 10px 8px;
        text-align: center;
        cursor: pointer;
        display: grid;
        gap: 8px;
        transition: border-color .14s, transform .14s;
    }
    .hp-mode-card:hover { border-color: rgba(255,255,255,0.22); transform: translateY(-1px); }
    .hp-mode-card.is-selected {
        border-color: rgba(var(--hp-primary-rgb), 0.78);
        box-shadow: 0 0 0 1px rgba(var(--hp-primary-rgb), 0.35), 0 8px 20px rgba(var(--hp-primary-rgb), 0.15);
    }
    .hp-mode-box {
        height: 58px;
        border-radius: 8px;
        background: #08080a;
        border: 1px solid rgba(255,255,255,0.06);
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
    }
    .hp-art-box {
        height: 86px;
        border-radius: 11px;
        background: #151518;
        border: 1px dashed rgba(255,255,255,0.14);
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        padding: 8px;
        margin-bottom: 9px;
    }
    .hp-art-box img { max-height: 70px; max-width: 100%; border-radius: 7px; object-fit: contain; }
    .hp-input-row { display: flex; gap: 8px; align-items: center; margin-bottom: 16px; }
    .hp-adm-input {
        flex: 1;
        min-width: 0;
        height: 42px;
        padding: 0 13px;
        background: #0b0a0c !important;
        border: 1px solid rgba(255,255,255,0.12) !important;
        border-radius: 10px !important;
        color: #f4f4f5 !important;
        font-size: 13.5px !important;
    }
    textarea.hp-adm-input {
        height: auto;
        min-height: 88px;
        padding: 11px 13px;
        resize: vertical;
    }
    .hp-adm-sqbtn {
        width: 42px;
        height: 42px;
        border-radius: 10px;
        background: #18181b;
        border: 1px solid rgba(255,255,255,0.12);
        color: #e4e4e7;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        font-size: 14px;
    }
    .hp-adm-sqbtn:hover { background: #232327; color: #fff; }
    .hp-swatches { display: grid; grid-template-columns: repeat(6, 1fr); gap: 9px; margin-bottom: 16px; }
    .hp-swatch-btn {
        width: 100%;
        aspect-ratio: 1 / 1;
        border-radius: 10px;
        border: 2px solid transparent;
        cursor: pointer;
        transition: transform .12s;
    }
    .hp-swatch-btn:hover { transform: scale(1.07); }
    .hp-swatch-btn.is-selected { border-color: #fff; box-shadow: 0 0 0 3px rgba(var(--hp-primary-rgb), 0.72); }
    .hp-font-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; margin-bottom: 16px; }
    .hp-font-card {
        padding: 12px 13px;
        border-radius: 11px;
        background: #151518;
        border: 1px solid rgba(255,255,255,0.09);
        text-align: left;
        cursor: pointer;
        transition: border-color .14s;
    }
    .hp-font-card.is-selected {
        border-color: rgba(var(--hp-primary-rgb), 0.8);
        background: rgba(var(--hp-primary-rgb), 0.12);
    }
    .hp-toggle-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 14px;
        border-radius: 11px;
        background: #151518;
        border: 1px solid rgba(255,255,255,0.07);
        margin-bottom: 9px;
    }
    .hp-switch {
        position: relative;
        width: 46px;
        height: 26px;
        border-radius: 9999px;
        padding: 3px;
        border: 1px solid rgba(var(--hp-primary-rgb), 0.55);
        background: #1a1818;
        cursor: pointer;
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
        transition: background-color .15s, border-color .15s;
    }
    .hp-switch[data-on='true'] { background: var(--hp-primary); border-color: var(--hp-primary); }
    .hp-switch-thumb {
        width: 18px;
        height: 18px;
        border-radius: 9999px;
        background: #fff;
        transform: translateX(0);
        transition: transform .15s ease;
    }
    .hp-switch[data-on='true'] .hp-switch-thumb { transform: translateX(20px); }
    .hp-info-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 9px;
        margin-bottom: 16px;
    }
    .hp-info-stat {
        padding: 12px 14px;
        border-radius: 11px;
        background: #151518;
        border: 1px solid rgba(255,255,255,0.08);
    }
    .hp-studio-footer {
        display: flex;
        gap: 9px;
        padding: 13px 16px;
        background: #09090b;
        border-top: 1px solid rgba(255,255,255,0.08);
    }
    .hp-save-bar-btn {
        flex: 1;
        height: 42px;
        border-radius: 10px;
        border: none;
        background: var(--hp-primary);
        color: #fff;
        font-weight: 600;
        font-size: 14px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
    }
    .hp-studio-preview-col {
        padding: 22px 24px;
        background:
            radial-gradient(circle at 20% 10%, rgba(var(--hp-primary-rgb), 0.24), transparent 50%),
            radial-gradient(circle at 86% 90%, rgba(var(--hp-primary-rgb), 0.16), transparent 54%),
            #08080a;
        display: flex;
        flex-direction: column;
        gap: 16px;
        min-width: 0;
    }
    .hp-pv-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
    }
    .hp-pv-tabs {
        display: inline-flex;
        gap: 4px;
        padding: 4px;
        border-radius: 10px;
        background: rgba(255,255,255,0.05);
        border: 1px solid rgba(255,255,255,0.08);
    }
    .hp-pv-tab {
        padding: 5px 12px;
        border-radius: 7px;
        border: none;
        background: transparent;
        color: #a1a1aa;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
    }
    .hp-pv-tab.is-active { background: var(--hp-primary); color: #fff; }
    .hp-pv-frame-wrap {
        position: relative;
        width: 100%;
        border-radius: 16px;
        border: 1px solid rgba(255,255,255,0.11);
        background: #060607;
        overflow: hidden;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.6);
    }
    .hp-pv-scaler {
        width: 820px;
        height: 520px;
        transform-origin: top left;
        position: relative;
        overflow: hidden;
        background: var(--hp-bg, #0c0a09);
        color: #f4f4f5;
    }
    .hp-pv-aurora {
        position: absolute;
        inset: -20%;
        background:
            radial-gradient(ellipse at 20% 5%, rgba(var(--hp-primary-rgb), 0.36), transparent 55%),
            radial-gradient(ellipse at 85% 95%, rgba(var(--hp-primary-rgb), 0.24), transparent 52%);
        filter: blur(22px);
        pointer-events: none;
        z-index: 0;
    }
    .hp-preview-bg-media {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        pointer-events: none;
        z-index: 0;
    }
    .hp-bg-preset-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
        margin-bottom: 14px;
    }
    .hp-bg-preset-btn {
        padding: 8px 10px;
        border-radius: 9px;
        border: 1px solid rgba(255,255,255,0.12);
        background: #151518;
        color: #f4f4f5;
        font-size: 12.5px;
        font-weight: 500;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
    }
    .hp-bg-preset-btn:hover { border-color: rgba(var(--hp-primary-rgb), 0.7); }
    .hp-bg-swatch-dot {
        width: 16px;
        height: 16px;
        border-radius: 5px;
        border: 1px solid rgba(255,255,255,0.22);
        flex-shrink: 0;
    }
    .hp-range {
        -webkit-appearance: none;
        appearance: none;
        width: 100%;
        height: 6px;
        border-radius: 9999px;
        background: #27272a;
        outline: none;
        cursor: pointer;
        margin: 8px 0 16px;
    }
    .hp-range::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 16px;
        height: 16px;
        border-radius: 9999px;
        background: #fff;
        border: 2px solid var(--hp-primary);
        cursor: pointer;
    }
</style>

<div id="hp-admin-theme-app" class="hp-studio">
    {{-- Left Studio Rail matching Hyper Studio sections --}}
    <nav class="hp-studio-rail">
        <button type="button" class="hp-rail-btn hp-rail-info is-active" data-tab="info"><i class="fa fa-info-circle"></i><span>Hyper Info</span></button>
        <button type="button" class="hp-rail-btn" data-tab="general"><i class="fa fa-cog"></i><span>General</span></button>
        <button type="button" class="hp-rail-btn" data-tab="theme"><i class="fa fa-paint-brush"></i><span>Theme</span></button>
        <button type="button" class="hp-rail-btn" data-tab="media"><i class="fa fa-picture-o"></i><span>Media</span></button>
        <button type="button" class="hp-rail-btn" data-tab="auth"><i class="fa fa-key"></i><span>Auth</span></button>
        <button type="button" class="hp-rail-btn" data-tab="layout"><i class="fa fa-th-large"></i><span>Layout</span></button>
        <button type="button" class="hp-rail-btn" data-tab="styling"><i class="fa fa-magic"></i><span>Styling</span></button>
        <button type="button" class="hp-rail-btn" data-tab="permissions"><i class="fa fa-users"></i><span>Permissions</span></button>
        <button type="button" class="hp-rail-btn" data-tab="server"><i class="fa fa-server"></i><span>Server</span></button>
        <button type="button" class="hp-rail-btn" data-tab="announcements"><i class="fa fa-bullhorn"></i><span>Announcements</span></button>
        <button type="button" class="hp-rail-btn" data-tab="email"><i class="fa fa-envelope-o"></i><span>Email</span></button>
        <button type="button" class="hp-rail-btn" data-tab="seo"><i class="fa fa-globe"></i><span>SEO</span></button>
        <div style="flex:1"></div>
        <a href="{{ route('admin.addons') }}" class="hp-rail-btn hp-wave-preview-btn" style="padding:9px 12px !important;font-size:13px !important;">
            <span class="hp-wave-layer hp-wave-layer--back"></span>
            <span class="hp-wave-layer hp-wave-layer--front"></span>
            <i class="fa fa-cube" style="color:#fff;"></i><span>Addon Manager</span>
        </a>
    </nav>

    {{-- Center Controls Column --}}
    <div class="hp-studio-pane">
        <div class="hp-studio-scroll">
            {{-- 1. HYPER INFO --}}
            <div class="hp-tab-panel" data-panel="info">
                <div class="hp-sec-head"><span>Hyper Info</span><i></i></div>
                <div class="hp-info-grid">
                    <div class="hp-info-stat">
                        <div style="font-size:11.5px;color:#a1a1aa;">Panel Theme</div>
                        <div style="font-size:15.5px;font-weight:700;color:#fff;margin-top:2px;">ThunderCloud Hyper V1</div>
                    </div>
                    <div class="hp-info-stat">
                        <div style="font-size:11.5px;color:#a1a1aa;">Installed Build</div>
                        <div style="font-size:15.5px;font-weight:700;color:var(--hp-primary);margin-top:2px;font-family:monospace;">{{ $installedCommit }}</div>
                    </div>
                    <div class="hp-info-stat">
                        <div style="font-size:11.5px;color:#a1a1aa;">Primary Accent</div>
                        <div id="hp-info-accent" style="font-size:14.5px;font-weight:700;color:#fff;margin-top:2px;font-family:monospace;">#f43f5e</div>
                    </div>
                    <div class="hp-info-stat">
                        <div style="font-size:11.5px;color:#a1a1aa;">Typography</div>
                        <div id="hp-info-font" style="font-size:14.5px;font-weight:700;color:#fff;margin-top:2px;">Poppins</div>
                    </div>
                </div>

                <div class="hp-toggle-row">
                    <div>
                        <div class="hp-field-title">Enforce Panel-Wide Theme</div>
                        <div class="hp-field-sub" style="margin:0;">Always apply Admin Theme settings to every client session.</div>
                    </div>
                    <button type="button" class="hp-switch" data-bool="enforceTheme"><span class="hp-switch-thumb"></span></button>
                </div>

                <div style="display:flex;gap:9px;flex-wrap:wrap;margin-top:14px;">
                    <a href="{{ route('admin.addons') }}" class="btn btn-default" style="border-radius:9px;font-size:13px;"><i class="fa fa-cube"></i> Addon Manager</a>
                    <a href="{{ route('admin.update', ['check' => 1]) }}" class="btn btn-default" style="border-radius:9px;font-size:13px;"><i class="fa fa-cloud-download"></i> Panel Update</a>
                    <a href="{{ route('index') }}" class="btn btn-default" style="border-radius:9px;font-size:13px;"><i class="fa fa-external-link"></i> Open Client Panel</a>
                </div>
            </div>

            {{-- 2. GENERAL --}}
            <div class="hp-tab-panel" data-panel="general" style="display:none;">
                <div class="hp-sec-head"><span>General Settings</span><i></i></div>
                <p class="hp-field-title">Footer &amp; Brand Copyright Name</p>
                <p class="hp-field-sub">Shown in the bottom copyright pill on Login &amp; Dashboard (defaults to <code>{{ $siteName }}</code>).</p>
                <div class="hp-input-row"><input type="text" id="hp-copyright" class="hp-adm-input" placeholder="{{ $siteName }}"></div>

                <div class="hp-toggle-row">
                    <div><div class="hp-field-title">UI Sounds</div><div class="hp-field-sub" style="margin:0;">Subtle feedback sounds on UI interactions</div></div>
                    <button type="button" class="hp-switch" data-bool="enableSounds"><span class="hp-switch-thumb"></span></button>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;">
                    <span class="hp-field-title" style="margin:0;">Sound Volume</span>
                    <span id="hp-sound-vol-label" style="font-size:13px;color:var(--hp-primary);font-weight:600;">100%</span>
                </div>
                <input type="range" min="0" max="100" step="1" id="hp-sound-vol" class="hp-range">

                <div class="hp-toggle-row">
                    <div><div class="hp-field-title">Desktop Notifications</div><div class="hp-field-sub" style="margin:0;">Notify users when server power/install completes</div></div>
                    <button type="button" class="hp-switch" data-bool="enableNotifications"><span class="hp-switch-thumb"></span></button>
                </div>
                <div class="hp-toggle-row">
                    <div><div class="hp-field-title">Demo Mode Banner</div><div class="hp-field-sub" style="margin:0;">Display demo warning indicators in client UI</div></div>
                    <button type="button" class="hp-switch" data-addon-bool="demoMode"><span class="hp-switch-thumb"></span></button>
                </div>
            </div>

            {{-- 3. THEME --}}
            <div class="hp-tab-panel" data-panel="theme" style="display:none;">
                <div class="hp-sec-head"><span>Color Theme</span><i></i></div>

                <p class="hp-field-title">Appearance Mode</p>
                <p class="hp-field-sub">Choose default dark or light appearance (users can also toggle in the topbar unless enforced).</p>
                <div class="hp-mode-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));">
                    <button type="button" class="hp-mode-card" data-color-mode="dark">
                        <div class="hp-mode-box" style="background:#0c0a09;border-color:rgba(255,255,255,0.12);gap:8px;">
                            <span style="width:18px;height:18px;border-radius:99px;background:#1f2937;border:2px solid #f43f5e;"></span>
                            <span style="font-size:13px;font-weight:700;color:#fff;">Dark</span>
                        </div>
                        <span style="font-size:12.5px;color:#f4f4f5;font-weight:600;">Dark Mode</span>
                    </button>
                    <button type="button" class="hp-mode-card" data-color-mode="light">
                        <div class="hp-mode-box" style="background:#f1f5f9;border-color:rgba(15,23,42,0.12);gap:8px;">
                            <span style="width:18px;height:18px;border-radius:99px;background:#ffffff;border:2px solid #f43f5e;"></span>
                            <span style="font-size:13px;font-weight:700;color:#0f172a;">Light</span>
                        </div>
                        <span style="font-size:12.5px;color:#f4f4f5;font-weight:600;">Light Mode</span>
                    </button>
                </div>

                <p class="hp-field-title">17 Hyper Accent Presets</p>
                <p class="hp-field-sub">Updates aurora, globe, active buttons, links, scrollbars, and liquid waves together.</p>
                <div class="hp-swatches" id="hp-swatch-grid"></div>

                <p class="hp-field-title">Custom Primary Color Hex</p>
                <div class="hp-input-row">
                    <input type="color" id="hp-primary-picker" style="width:46px;height:42px;border:none;background:none;cursor:pointer;">
                    <input type="text" id="hp-primary-hex" class="hp-adm-input" style="font-family:monospace;" placeholder="#f43f5e">
                </div>

                <p class="hp-field-title">Card Corner Roundness</p>
                <div class="hp-mode-grid">
                    <button type="button" class="hp-mode-card" data-radius="sharp">
                        <span style="font-size:13px;color:#fff;font-weight:600;">Sharp (6px)</span>
                    </button>
                    <button type="button" class="hp-mode-card" data-radius="balanced">
                        <span style="font-size:13px;color:#fff;font-weight:600;">Balanced (12px)</span>
                    </button>
                    <button type="button" class="hp-mode-card" data-radius="soft">
                        <span style="font-size:13px;color:#fff;font-weight:600;">Soft (18px)</span>
                    </button>
                </div>
            </div>

            {{-- 4. MEDIA (Logos + Background Wallpaper) --}}
            <div class="hp-tab-panel" data-panel="media" style="display:none;">
                <div class="hp-sec-head"><span>Logo &amp; Media</span><i></i></div>
                <p class="hp-field-title">Sidebar Logo Mode</p>
                <div class="hp-mode-grid">
                    <button type="button" class="hp-mode-card" data-logo-mode="artwork">
                        <div class="hp-mode-box"><span style="width:24px;height:24px;border-radius:6px;background:#fff;display:inline-block;"></span></div>
                        <span style="font-size:12.5px;color:#f4f4f5;font-weight:500;">Artwork only</span>
                    </button>
                    <button type="button" class="hp-mode-card" data-logo-mode="text">
                        <div class="hp-mode-box"><span style="width:42px;height:6px;border-radius:99px;background:#71717a;display:block;"></span></div>
                        <span style="font-size:12.5px;color:#f4f4f5;font-weight:500;">Text only</span>
                    </button>
                    <button type="button" class="hp-mode-card" data-logo-mode="both">
                        <div class="hp-mode-box"><span style="width:20px;height:20px;border-radius:5px;background:#fff;display:inline-block;"></span><span style="width:30px;height:5px;border-radius:99px;background:#71717a;display:block;"></span></div>
                        <span style="font-size:12.5px;color:#f4f4f5;font-weight:500;">Both</span>
                    </button>
                </div>

                <p class="hp-field-title">Dark Theme Logo Artwork</p>
                <p class="hp-field-sub">PNG, JPG, GIF (animated welcome), or WebP up to 8 MB.</p>
                <div class="hp-art-box" id="hp-preview-dark-logo"><span style="color:#71717a;font-size:13px;">No artwork set</span></div>
                <div class="hp-input-row">
                    <input type="text" id="hp-logo-url" class="hp-adm-input" placeholder="/themes/thundercloud/uploads/logo.gif or https://...">
                    <input type="file" id="hp-logo-file" accept="image/*" style="display:none">
                    <button type="button" class="hp-adm-sqbtn" id="hp-logo-upload" title="Upload Logo"><i class="fa fa-upload"></i></button>
                    <button type="button" class="hp-adm-sqbtn" id="hp-logo-clear" title="Clear"><i class="fa fa-trash"></i></button>
                </div>

                <p class="hp-field-title">Light Theme Logo Artwork (Optional)</p>
                <div class="hp-art-box" id="hp-preview-light-logo"><span style="color:#71717a;font-size:13px;">No artwork set</span></div>
                <div class="hp-input-row">
                    <input type="text" id="hp-logo-light-url" class="hp-adm-input" placeholder="/themes/thundercloud/uploads/logo-light.png">
                    <input type="file" id="hp-logo-light-file" accept="image/*" style="display:none">
                    <button type="button" class="hp-adm-sqbtn" id="hp-logo-light-upload" title="Upload"><i class="fa fa-upload"></i></button>
                    <button type="button" class="hp-adm-sqbtn" id="hp-logo-light-clear" title="Clear"><i class="fa fa-trash"></i></button>
                </div>

                <p class="hp-field-title">Logo Text &amp; Accent Colors</p>
                <p class="hp-field-sub">Pick a custom Logo color (add a second color to create a gradient wordmark).</p>
                <div class="hp-input-row" style="margin-bottom:8px;">
                    <input type="color" id="hp-logo-color-picker" value="#ffffff" style="width:46px;height:42px;border:none;background:none;cursor:pointer;">
                    <input type="text" id="hp-logo-color-hex" class="hp-adm-input" style="font-family:monospace;" placeholder="Default (Theme text color)">
                    <button type="button" class="hp-adm-sqbtn" id="hp-logo-color-clear" title="Reset Logo Color"><i class="fa fa-undo"></i></button>
                </div>
                <div class="hp-input-row">
                    <input type="color" id="hp-logo-color2-picker" value="#f43f5e" style="width:46px;height:42px;border:none;background:none;cursor:pointer;">
                    <input type="text" id="hp-logo-color2-hex" class="hp-adm-input" style="font-family:monospace;" placeholder="Optional 2nd gradient hex (e.g. #f43f5e)">
                    <button type="button" class="hp-adm-sqbtn" id="hp-logo-color2-clear" title="Clear Gradient Color"><i class="fa fa-trash"></i></button>
                </div>

                <div class="hp-sec-head" style="margin-top:8px;"><span>Panel Background</span><i></i></div>
                <div class="hp-bg-preset-grid" id="hp-bg-preset-grid"></div>
                <div class="hp-input-row">
                    <input type="color" id="hp-bg-picker" style="width:46px;height:42px;border:none;background:none;cursor:pointer;">
                    <input type="text" id="hp-bg-hex" class="hp-adm-input" style="font-family:monospace;" placeholder="#0c0a09">
                </div>

                <div class="hp-toggle-row">
                    <div><div class="hp-field-title">Custom Background Wallpaper</div><div class="hp-field-sub" style="margin:0;">Show uploaded image, GIF, or video behind the panel</div></div>
                    <button type="button" class="hp-switch" data-bool="showCustomBg"><span class="hp-switch-thumb"></span></button>
                </div>
                <div class="hp-art-box" id="hp-preview-bg-box" style="height:110px;margin-top:10px;"><span style="color:#71717a;font-size:13px;">No wallpaper set</span></div>
                <div class="hp-input-row" style="margin-bottom:10px;">
                    <input type="text" id="hp-custom-bg-url" class="hp-adm-input" placeholder="/themes/thundercloud/uploads/bg.jpg or https://...">
                    <input type="file" id="hp-bg-file" accept="image/*,video/mp4,video/webm" style="display:none">
                    <button type="button" class="hp-adm-sqbtn" id="hp-bg-upload" title="Upload Image/GIF/Video (max 20 MB)"><i class="fa fa-upload"></i></button>
                    <button type="button" class="hp-adm-sqbtn" id="hp-bg-clear" title="Clear"><i class="fa fa-trash"></i></button>
                </div>
                <div class="hp-input-row">
                    <select id="hp-custom-bg-type" class="hp-adm-input">
                        <option value="image">Image / GIF</option>
                        <option value="video">Video (MP4 / WebM)</option>
                    </select>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span class="hp-field-title" style="margin:0;">Wallpaper Opacity</span>
                    <span id="hp-bg-opacity-label" style="font-size:13px;color:var(--hp-primary);font-weight:600;">65%</span>
                </div>
                <input type="range" min="0" max="100" step="1" id="hp-bg-opacity" class="hp-range">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span class="hp-field-title" style="margin:0;">Wallpaper Blur</span>
                    <span id="hp-bg-blur-label" style="font-size:13px;color:var(--hp-primary);font-weight:600;">0px</span>
                </div>
                <input type="range" min="0" max="24" step="1" id="hp-bg-blur" class="hp-range">
            </div>

            {{-- 5. AUTH --}}
            <div class="hp-tab-panel" data-panel="auth" style="display:none;">
                <div class="hp-sec-head"><span>Login &amp; Registration</span><i></i></div>
                <p class="hp-field-title">Login Card Headline</p>
                <div class="hp-input-row"><input type="text" id="hp-login-title" class="hp-adm-input" placeholder="Login"></div>
                <p class="hp-field-title">Login Card Subtitle</p>
                <div class="hp-input-row"><input type="text" id="hp-login-subtitle" class="hp-adm-input" placeholder="Sign in to your account"></div>

                <div class="hp-toggle-row">
                    <div><div class="hp-field-title">Account Registration (/auth/register)</div><div class="hp-field-sub" style="margin:0;">Shows Register button on Login and lets users sign up</div></div>
                    <button type="button" class="hp-switch" data-addon-bool="allowUserRegistration"><span class="hp-switch-thumb"></span></button>
                </div>
                <div class="hp-toggle-row">
                    <div><div class="hp-field-title">Cloudflare Turnstile Flag</div><div class="hp-field-sub" style="margin:0;">Stores site key config for Turnstile integration</div></div>
                    <button type="button" class="hp-switch" data-addon-bool="turnstileEnabled"><span class="hp-switch-thumb"></span></button>
                </div>
                <p class="hp-field-title" style="margin-top:10px;">Turnstile Site Key</p>
                <div class="hp-input-row"><input type="text" id="hp-turnstile-site" class="hp-adm-input" style="font-family:monospace;" placeholder="0x4AAAAAAA..."></div>
            </div>

            {{-- 6. LAYOUT & LINKS --}}
            <div class="hp-tab-panel" data-panel="layout" style="display:none;">
                <div class="hp-sec-head"><span>Dashboard Layout &amp; Links</span><i></i></div>
                <p class="hp-field-title">Default Server Card Style</p>
                <div class="hp-mode-grid">
                    <button type="button" class="hp-mode-card" data-view-mode="grid"><span style="font-size:13px;color:#fff;font-weight:600;">3D Flip Cards</span></button>
                    <button type="button" class="hp-mode-card" data-view-mode="wide"><span style="font-size:13px;color:#fff;font-weight:600;">Wide Cards</span></button>
                    <button type="button" class="hp-mode-card" data-view-mode="list"><span style="font-size:13px;color:#fff;font-weight:600;">List Rows</span></button>
                </div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">3D Flip Hover Animation</div><div class="hp-field-sub" style="margin:0;">Flip vertical server cards on hover</div></div><button type="button" class="hp-switch" data-addon-bool="flipCards"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Server Sorter Bar</div><div class="hp-field-sub" style="margin:0;">Show filter, sort &amp; layout buttons above servers</div></div><button type="button" class="hp-switch" data-addon-bool="serverSorter"><span class="hp-switch-thumb"></span></button></div>

                <div class="hp-sec-head" style="margin-top:16px;"><span>Sidebar External Links</span><i></i></div>
                <p class="hp-field-title">Order Servers URL</p><div class="hp-input-row"><input type="text" id="hp-order-url" class="hp-adm-input" placeholder="https://store.example.com"></div>
                <p class="hp-field-title">Billing &amp; Payments URL</p><div class="hp-input-row"><input type="text" id="hp-billing-url" class="hp-adm-input" placeholder="https://billing.example.com"></div>
                <p class="hp-field-title">Support Tickets URL</p><div class="hp-input-row"><input type="text" id="hp-support-url" class="hp-adm-input" placeholder="https://support.example.com"></div>
                <p class="hp-field-title">Knowledgebase URL</p><div class="hp-input-row"><input type="text" id="hp-kb-url" class="hp-adm-input" placeholder="https://docs.example.com"></div>
                <p class="hp-field-title">Announcements URL</p><div class="hp-input-row"><input type="text" id="hp-announcements-url" class="hp-adm-input" placeholder="https://news.example.com"></div>
                <p class="hp-field-title">Server Status URL</p><div class="hp-input-row"><input type="text" id="hp-status-url" class="hp-adm-input" placeholder="https://status.example.com"></div>
                <p class="hp-field-title">Community / Discord URL</p><div class="hp-input-row"><input type="text" id="hp-discord-url" class="hp-adm-input" placeholder="https://discord.gg/..."></div>
            </div>

            {{-- 7. STYLING (Fonts & Background Effects) --}}
            <div class="hp-tab-panel" data-panel="styling" style="display:none;">
                <div class="hp-sec-head"><span>Typography &amp; Visual Effects</span><i></i></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Enable Custom Fonts</div><div class="hp-field-sub" style="margin:0;">Apply Google Fonts across client &amp; admin UI</div></div><button type="button" class="hp-switch" data-addon-bool="customFonts"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-font-grid" id="hp-font-grid" style="margin-top:10px;"></div>

                <div class="hp-sec-head"><span>Aurora, Stars &amp; 3D Globe</span><i></i></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Aurora Effect</div><div class="hp-field-sub" style="margin:0;">Glowing theme-colored aurora ribbons</div></div><button type="button" class="hp-switch" data-bool="showEffect"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Animate Aurora</div><div class="hp-field-sub" style="margin:0;">Smooth drifting aurora waves</div></div><button type="button" class="hp-switch" data-bool="animateEffect"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Twinkling Stars</div><div class="hp-field-sub" style="margin:0;">Starfield background particles</div></div><button type="button" class="hp-switch" data-bool="showStars"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Animate Stars</div><div class="hp-field-sub" style="margin:0;">Gentle twinkle and drift</div></div><button type="button" class="hp-switch" data-bool="animateStars"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">3D Dotted Globe</div><div class="hp-field-sub" style="margin:0;">Rotating dotted horizon hemisphere</div></div><button type="button" class="hp-switch" data-bool="showGlobe"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Animate Globe</div><div class="hp-field-sub" style="margin:0;">Continuous earth rotation</div></div><button type="button" class="hp-switch" data-bool="animateGlobe"><span class="hp-switch-thumb"></span></button></div>
            </div>

            {{-- 8. PERMISSIONS --}}
            <div class="hp-tab-panel" data-panel="permissions" style="display:none;">
                <div class="hp-sec-head"><span>Client Account Permissions</span><i></i></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Allow Email Edits</div><div class="hp-field-sub" style="margin:0;">Enforced on Account Settings and API /account/email</div></div><button type="button" class="hp-switch" data-addon-bool="allowEmailChange"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Allow Username Flag</div><div class="hp-field-sub" style="margin:0;">Controls client username modification access</div></div><button type="button" class="hp-switch" data-addon-bool="allowUsernameChange"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Server Search (Ctrl+K)</div><div class="hp-field-sub" style="margin:0;">Show quick search trigger in top bar</div></div><button type="button" class="hp-switch" data-addon-bool="serverSearch"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Privacy Mode Button</div><div class="hp-field-sub" style="margin:0;">Let users blur server IPs/ports from the topbar</div></div><button type="button" class="hp-switch" data-addon-bool="privacyModeAddon"><span class="hp-switch-thumb"></span></button></div>
            </div>

            {{-- 9. SERVER --}}
            <div class="hp-tab-panel" data-panel="server" style="display:none;">
                <div class="hp-sec-head"><span>Server Utilities &amp; Artwork</span><i></i></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Mc Utils Sidebar Group</div><div class="hp-field-sub" style="margin:0;">Enable Players, Plugins, Mods, Version, Properties &amp; URL Pull</div></div><button type="button" class="hp-switch" data-addon-bool="mcUtilsEnabled"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Minecraft Player Manager</div><div class="hp-field-sub" style="margin:0;">Live online list, NBT inventory/health/XP &amp; OP/Ban controls</div></div><button type="button" class="hp-switch" data-addon-bool="playerManager"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Console Noise Filters</div><div class="hp-field-sub" style="margin:0;">Show live console word filter bar</div></div><button type="button" class="hp-switch" data-addon-bool="consoleFilters"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Copy Console Log</div><div class="hp-field-sub" style="margin:0;">Quick copy button above server console</div></div><button type="button" class="hp-switch" data-addon-bool="pasteRsSharing"><span class="hp-switch-thumb"></span></button></div>

                <div class="hp-sec-head" style="margin-top:16px;"><span>Per-Server Card Artwork Overrides</span><i></i></div>
                <p class="hp-field-sub" style="margin-top:-6px;">Assign a custom banner image URL to any server card on the dashboard (leave blank for automatic Minecraft artwork).</p>
                <p class="hp-field-title">Select Server</p>
                <div class="hp-input-row" style="margin-bottom:10px;">
                    <select id="hp-sb-select" class="hp-adm-input"></select>
                </div>
                <p class="hp-field-title">Custom Banner / Icon URL</p>
                <div class="hp-input-row">
                    <input type="text" id="hp-sb-url" class="hp-adm-input" placeholder="https://example.com/banner.jpg or /themes/thundercloud/uploads/...">
                    <button type="button" class="hp-adm-sqbtn" id="hp-sb-apply" title="Set Banner"><i class="fa fa-check"></i></button>
                    <button type="button" class="hp-adm-sqbtn" id="hp-sb-remove" title="Remove"><i class="fa fa-trash"></i></button>
                </div>
                <div id="hp-sb-list" style="display:grid;gap:7px;"></div>
            </div>

            {{-- 10. ANNOUNCEMENTS --}}
            <div class="hp-tab-panel" data-panel="announcements" style="display:none;">
                <div class="hp-sec-head"><span>Dashboard Announcements</span><i></i></div>
                <div class="hp-toggle-row">
                    <div><div class="hp-field-title">Display Announcement Banner</div><div class="hp-field-sub" style="margin:0;">Shown at the top of the client Dashboard for all users</div></div>
                    <button type="button" class="hp-switch" data-bool="noticeEnabled"><span class="hp-switch-thumb"></span></button>
                </div>
                <p class="hp-field-title" style="margin-top:12px;">Notice Style</p>
                <div class="hp-input-row">
                    <select id="hp-notice-type" class="hp-adm-input">
                        <option value="info">Info (Theme Accent)</option>
                        <option value="success">Success (Green)</option>
                        <option value="warning">Warning (Amber)</option>
                        <option value="danger">Alert (Red)</option>
                    </select>
                </div>
                <p class="hp-field-title">Notice Title</p>
                <div class="hp-input-row"><input type="text" id="hp-notice-title" class="hp-adm-input" placeholder="Scheduled Maintenance"></div>
                <p class="hp-field-title">Notice Message</p>
                <div class="hp-input-row"><textarea id="hp-notice-body" class="hp-adm-input" placeholder="We are upgrading Node EU-1 on Sunday at 02:00 UTC."></textarea></div>
            </div>

            {{-- 11. EMAIL --}}
            <div class="hp-tab-panel" data-panel="email" style="display:none;">
                <div class="hp-sec-head"><span>Email &amp; SMTP Status</span><i></i></div>
                <div class="hp-info-grid">
                    <div class="hp-info-stat">
                        <div style="font-size:11.5px;color:#a1a1aa;">Mail Driver</div>
                        <div style="font-size:14.5px;font-weight:700;color:#fff;margin-top:2px;">{{ strtoupper((string) $mailInfo['driver']) }}</div>
                    </div>
                    <div class="hp-info-stat">
                        <div style="font-size:11.5px;color:#a1a1aa;">Sender Name</div>
                        <div style="font-size:14.5px;font-weight:700;color:#fff;margin-top:2px;">{{ $mailInfo['fromName'] }}</div>
                    </div>
                </div>
                <div class="hp-info-stat" style="margin-bottom:14px;">
                    <div style="font-size:11.5px;color:#a1a1aa;">From Address</div>
                    <div style="font-size:14px;font-weight:600;color:#fff;margin-top:2px;font-family:monospace;">{{ $mailInfo['fromAddress'] }}</div>
                </div>
                <a href="{{ route('admin.settings.mail') }}" class="btn btn-primary" style="border-radius:9px;font-weight:600;"><i class="fa fa-wrench"></i> Configure SMTP in Panel Settings &rarr;</a>
            </div>

            {{-- 12. SEO --}}
            <div class="hp-tab-panel" data-panel="seo" style="display:none;">
                <div class="hp-sec-head"><span>SEO &amp; Social Metadata</span><i></i></div>
                <p class="hp-field-title">Meta Description</p>
                <p class="hp-field-sub">Added to the HTML <code>&lt;meta name="description"&gt;</code> tag across the panel.</p>
                <div class="hp-input-row"><textarea id="hp-seo-desc" class="hp-adm-input" placeholder="Manage your game servers seamlessly with ThunderCloud Panel."></textarea></div>

                <p class="hp-field-title">Link Embed Preview</p>
                <div style="padding:14px 16px;border-radius:11px;background:#151518;border-left:4px solid var(--hp-primary);border-top:1px solid rgba(255,255,255,0.08);border-right:1px solid rgba(255,255,255,0.08);border-bottom:1px solid rgba(255,255,255,0.08);">
                    <div id="hp-seo-preview-title" style="font-size:15px;font-weight:700;color:var(--hp-primary);">{{ $siteName }} I Dashboard</div>
                    <div id="hp-seo-preview-body" style="font-size:13px;color:#d4d4d8;margin-top:4px;line-height:1.45;">Manage your game servers seamlessly with ThunderCloud Panel.</div>
                </div>
            </div>
        </div>

        <div class="hp-studio-footer">
            <button type="button" id="hp-reset-btn" class="hp-adm-sqbtn" style="width:auto;padding:0 15px;gap:7px;font-size:13px;"><i class="fa fa-undo"></i> Reset</button>
            <button type="button" id="hp-export-btn" class="hp-adm-sqbtn" title="Export JSON"><i class="fa fa-download"></i></button>
            <input type="file" id="hp-import-file" accept=".json,application/json" style="display:none;">
            <button type="button" id="hp-import-btn" class="hp-adm-sqbtn" title="Import JSON"><i class="fa fa-upload"></i></button>
            <button type="button" id="hp-save-btn" class="hp-save-bar-btn"><i class="fa fa-save"></i> <span id="hp-save-label">Saved</span></button>
        </div>
    </div>

    {{-- Right Live Panel Preview Column (proportionally scaled 820x520 virtual viewport — zero overlap!) --}}
    <div class="hp-studio-preview-col">
        <div class="hp-pv-head">
            <div>
                <div style="font-size:17px;font-weight:700;color:#fff;margin-bottom:2px;">Live Panel Preview</div>
                <div style="font-size:13px;color:#a1a1aa;">Click <strong style="color:#fff;">Save changes</strong> to publish across the panel.</div>
            </div>
            <div class="hp-pv-tabs">
                <button type="button" class="hp-pv-tab is-active" data-pv="dashboard">Dashboard</button>
                <button type="button" class="hp-pv-tab" data-pv="login">Login</button>
            </div>
        </div>

        <div class="hp-pv-frame-wrap" id="hp-pv-wrap">
            <div class="hp-pv-scaler" id="hp-pv-scaler">
                <div class="hp-pv-aurora" id="hp-pv-aurora"></div>
                <div id="hp-live-bg-layer" style="display:none;"></div>

                {{-- VIRTUAL DASHBOARD VIEWPORT (820px wide) --}}
                <div id="hp-pv-dashboard" style="position:relative;z-index:2;display:grid;grid-template-columns:188px 1fr;width:820px;height:520px;">
                    <div id="hp-pv-sidebar" style="background:rgba(15,14,14,0.92);border-right:1px solid rgba(255,255,255,0.08);padding:16px 12px;display:flex;flex-direction:column;gap:4px;">
                        <div id="hp-live-brand" style="min-height:36px;display:flex;align-items:center;justify-content:center;text-align:center;gap:9px;margin-bottom:10px;font-weight:700;font-size:16px;color:#fff;text-transform:uppercase;overflow:hidden;">{{ $siteName }}</div>
                        <div style="padding:8px 11px;border-radius:8px;background:rgba(var(--hp-primary-rgb),0.16);color:var(--hp-primary);font-size:12.5px;font-weight:600;">My Servers</div>
                        <div style="padding:7px 11px;font-size:12.5px;color:#d4d4d8;">Order Servers</div>
                        <div style="padding:7px 11px;font-size:12.5px;color:#d4d4d8;">Billing &amp; Payments</div>
                        <div style="padding:7px 11px;font-size:12.5px;color:#d4d4d8;">Support Tickets</div>
                        <div style="padding:7px 11px;font-size:12.5px;color:#d4d4d8;">Knowledgebase</div>
                        <div style="padding:7px 11px;font-size:12.5px;color:#d4d4d8;">Announcements</div>
                        <div style="padding:7px 11px;font-size:12.5px;color:#d4d4d8;">Server Status</div>
                        <div style="padding:7px 11px;font-size:12.5px;color:#d4d4d8;">Community / Discord</div>
                        <div style="margin-top:auto;padding-top:10px;">
                            <div class="hp-wave-preview-btn" style="padding:9px 12px !important;font-size:12.5px !important;">
                                <span class="hp-wave-layer hp-wave-layer--back"></span>
                                <span class="hp-wave-layer hp-wave-layer--front"></span>
                                <span>Addon Manager</span>
                            </div>
                        </div>
                    </div>

                    <div style="padding:22px 24px;display:flex;flex-direction:column;gap:16px;min-width:0;">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;">
                            <div>
                                <div id="hp-pv-dash-title" style="font-size:21px;font-weight:700;color:#fff;line-height:1.15;">Dashboard</div>
                                <div style="font-size:13px;color:var(--hp-primary);margin-top:2px;">Manage your game servers</div>
                            </div>
                            <button type="button" style="background:var(--hp-primary);border:none;color:#fff;padding:8px 16px;border-radius:8px;font-size:12px;font-weight:700;letter-spacing:0.03em;white-space:nowrap;">SHOWING YOUR SERVERS</button>
                        </div>

                        <div id="hp-live-notice" style="display:none;padding:11px 14px;border-radius:10px;border:1px solid rgba(var(--hp-primary-rgb),0.45);background:rgba(var(--hp-primary-rgb),0.14);">
                            <div id="hp-live-notice-title" style="font-size:14px;font-weight:700;color:#fff;"></div>
                            <div id="hp-live-notice-body" style="font-size:12.5px;color:#e4e4e7;margin-top:2px;"></div>
                        </div>

                        <div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:16px;">
                            <div class="hp-pv-card" style="border-radius:12px;border:1px solid rgba(var(--hp-primary-rgb),0.60);background:linear-gradient(155deg, rgba(24,22,22,0.94), rgba(12,11,11,0.97));padding:16px;height:186px;display:flex;flex-direction:column;justify-content:space-between;">
                                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:10.5px;">
                                    <span style="padding:3px 9px;border-radius:99px;background:rgba(0,0,0,0.65);border:1px solid rgba(255,255,255,0.14);color:#fff;font-weight:600;white-space:nowrap;">PAPER</span>
                                    <span style="padding:3px 9px;border-radius:99px;background:rgba(34,197,94,0.18);color:#4ade80;font-weight:700;white-space:nowrap;">● ONLINE</span>
                                </div>
                                <div>
                                    <div style="font-size:18px;font-weight:700;color:#fff;">Survival SMP</div>
                                    <div style="font-size:12.5px;color:#a1a1aa;margin-top:2px;">Minecraft 1.21.4</div>
                                </div>
                                <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:#d4d4d8;padding-top:8px;border-top:1px solid rgba(255,255,255,0.06);">
                                    <span>play.example.com:25565</span>
                                    <span style="color:var(--hp-primary);font-weight:600;">Manage &rarr;</span>
                                </div>
                            </div>

                            <div class="hp-pv-card" style="border-radius:12px;border:1px solid rgba(var(--hp-primary-rgb),0.60);background:linear-gradient(155deg, rgba(24,22,22,0.94), rgba(12,11,11,0.97));padding:16px;height:186px;display:flex;flex-direction:column;justify-content:space-between;">
                                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:10.5px;">
                                    <span style="padding:3px 9px;border-radius:99px;background:rgba(0,0,0,0.65);border:1px solid rgba(255,255,255,0.14);color:#fff;font-weight:600;white-space:nowrap;">PROXY</span>
                                    <span style="padding:3px 9px;border-radius:99px;background:rgba(239,68,68,0.18);color:#f87171;font-weight:700;white-space:nowrap;">● OFFLINE</span>
                                </div>
                                <div>
                                    <div style="font-size:18px;font-weight:700;color:#fff;">Velocity Net</div>
                                    <div style="font-size:12.5px;color:#a1a1aa;margin-top:2px;">Network Proxy</div>
                                </div>
                                <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:#d4d4d8;padding-top:8px;border-top:1px solid rgba(255,255,255,0.06);">
                                    <span>proxy.example.com:25577</span>
                                    <span style="color:var(--hp-primary);font-weight:600;">Manage &rarr;</span>
                                </div>
                            </div>
                        </div>

                        <div style="margin-top:auto;display:flex;justify-content:center;">
                            <span id="hp-live-footer" style="padding:6px 15px;border-radius:9px;background:rgba(24,24,27,0.88);border:1px solid rgba(255,255,255,0.10);font-size:12.5px;">
                                <span style="color:var(--hp-primary);font-weight:600;">{{ $siteName }}&reg;</span> <strong style="color:#fff;">{{ date('Y') }}</strong>
                            </span>
                        </div>
                    </div>
                </div>

                {{-- VIRTUAL LOGIN SCREEN VIEWPORT (820px wide) --}}
                <div id="hp-pv-login" style="position:relative;z-index:2;display:none;flex-direction:column;width:820px;height:520px;padding:24px;align-items:center;justify-content:center;">
                    <div id="hp-pv-login-card" class="hp-pv-card" style="width:360px;background:rgba(19,17,17,0.90);border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:26px;box-shadow:0 24px 64px rgba(0,0,0,0.6);">
                        <div style="font-size:20px;font-weight:700;color:#fff;" id="hp-pv-login-title">Login</div>
                        <div style="font-size:13px;color:var(--hp-primary);margin-top:2px;margin-bottom:18px;" id="hp-pv-login-sub">Sign in to your account</div>
                        <div style="height:36px;border-radius:8px;background:#0e0d0c;border:1px solid rgba(255,255,255,0.1);margin-bottom:10px;padding:0 12px;display:flex;align-items:center;color:#71717a;font-size:12.5px;">Username or email</div>
                        <div style="height:36px;border-radius:8px;background:#0e0d0c;border:1px solid rgba(255,255,255,0.1);margin-bottom:16px;padding:0 12px;display:flex;align-items:center;color:#71717a;font-size:12.5px;">••••••••</div>
                        <div style="height:38px;border-radius:8px;background:var(--hp-primary);color:#fff;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;">Login</div>
                        <div id="hp-pv-reg-btn" style="height:36px;border-radius:8px;background:#fff;color:#09090b;font-weight:700;font-size:12.5px;display:flex;align-items:center;justify-content:center;margin-top:10px;">Register</div>
                    </div>
                </div>
            </div>
        </div>

        <div id="hp-status-msg" style="font-size:13.5px;color:#d4d4d8;">Ready.</div>
    </div>
</div>
@endsection

@section('footer-scripts')
@parent
<script>
(function () {
    var CSRF = document.querySelector('meta[name="_token"]')?.getAttribute('content') || '';
    var SITE_NAME = @json($siteName);
    var PREFS = @json($prefs);
    var FONTS = @json($fonts);
    var SERVERS = @json($servers ?? []);
    var PRESETS = [
        ['#ef4444','#dc2626'],['#f97316','#ea580c'],['#f59e0b','#d97706'],['#eab308','#ca8a04'],['#84cc16','#65a30d'],['#22c55e','#16a34a'],
        ['#10b981','#059669'],['#14b8a6','#0d9488'],['#06b6d4','#0891b2'],['#0ea5e9','#0284c7'],['#3b82f6','#2563eb'],['#6366f1','#4f46e5'],
        ['#8b5cf6','#7c3aed'],['#a855f7','#9333ea'],['#d946ef','#c026d3'],['#ec4899','#db2777'],['#f43f5e','#e44b63']
    ];
    var BG_PRESETS = [
        ['Obsidian', '#0c0a09'],
        ['Pure Black', '#050505'],
        ['Slate', '#0f172a'],
        ['Midnight', '#0b1120'],
        ['Plum', '#140b18'],
        ['Forest', '#07130e']
    ];
    PREFS.colors = PREFS.colors || {};
    PREFS.addons = PREFS.addons || {};
    PREFS.serverBanners = (PREFS.serverBanners && !Array.isArray(PREFS.serverBanners)) ? PREFS.serverBanners : {};
    if (typeof PREFS.customBgOpacity !== 'number') PREFS.customBgOpacity = 65;
    if (typeof PREFS.customBgBlur !== 'number') PREFS.customBgBlur = 0;
    if (typeof PREFS.soundVolume !== 'number') PREFS.soundVolume = 100;

    function esc(s) {
        return String(s || '').replace(/[&<>"']/g, function (c) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
        });
    }

    function safeImgUrl(u) {
        var s = String(u || '').trim();
        return /^(https?:\/\/|\/)/i.test(s) ? s : '';
    }

    function setDirty(v) {
        document.getElementById('hp-save-label').textContent = v ? 'Save changes' : 'Saved';
    }

    function applyFont(fontName) {
        var name = (typeof fontName === 'string' && /^[A-Za-z0-9 ]{1,40}$/.test(fontName)) ? fontName : 'Poppins';
        document.documentElement.style.setProperty('--hp-font', "'" + name + "', 'Poppins', system-ui, sans-serif");
        if (name !== 'Poppins') {
            var id = 'hp-preview-google-font';
            var el = document.getElementById(id);
            if (!el) {
                el = document.createElement('link');
                el.id = id;
                el.rel = 'stylesheet';
                document.head.appendChild(el);
            }
            el.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(name).replace(/%20/g, '+') + ':wght@400;500;600;700&display=swap';
        }
    }

    function scalePreview() {
        var wrap = document.getElementById('hp-pv-wrap');
        var scaler = document.getElementById('hp-pv-scaler');
        if (!wrap || !scaler) return;
        var w = wrap.clientWidth || 820;
        var ratio = Math.min(1.08, Math.max(0.32, w / 820));
        scaler.style.transform = 'scale(' + ratio + ')';
        wrap.style.height = Math.round(520 * ratio) + 'px';
    }
    window.addEventListener('resize', scalePreview);
    if (typeof ResizeObserver !== 'undefined') {
        try { new ResizeObserver(scalePreview).observe(document.getElementById('hp-pv-wrap')); } catch (e) {}
    }

    function applyCss() {
        var hex = (PREFS.colors && PREFS.colors.primary) || '#f43f5e';
        if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
            var n = parseInt(hex.slice(1), 16);
            document.documentElement.style.setProperty('--hp-primary', hex);
            document.documentElement.style.setProperty('--hp-primary-rgb', ((n>>16)&255)+', '+((n>>8)&255)+', '+(n&255));
        }
        if (PREFS.colors && /^#[0-9a-fA-F]{6}$/.test(PREFS.colors.background)) {
            document.documentElement.style.setProperty('--hp-bg', PREFS.colors.background);
        }
        applyFont(PREFS.fontFamily || 'Poppins');
    }

    function renderServerBanners() {
        var sel = document.getElementById('hp-sb-select');
        var cur = sel.value;
        sel.innerHTML = '';
        if (!SERVERS.length) {
            var emptyOpt = document.createElement('option');
            emptyOpt.value = '';
            emptyOpt.textContent = 'No servers created yet';
            sel.appendChild(emptyOpt);
        } else {
            SERVERS.forEach(function (s) {
                var o = document.createElement('option');
                o.value = s.uuid;
                o.textContent = s.name + ' (' + s.id + ')';
                sel.appendChild(o);
            });
            if (cur) sel.value = cur;
        }
        if (sel.value && document.activeElement !== document.getElementById('hp-sb-url')) {
            document.getElementById('hp-sb-url').value = (PREFS.serverBanners && PREFS.serverBanners[sel.value]) || '';
        }

        var listEl = document.getElementById('hp-sb-list');
        var entries = Object.keys(PREFS.serverBanners || {});
        if (!entries.length) {
            listEl.innerHTML = '<div style="font-size:12.5px;color:#71717a;">No custom server artwork overrides set.</div>';
            return;
        }
        listEl.innerHTML = entries.map(function (uuid) {
            var match = SERVERS.find(function (x) { return x.uuid === uuid; });
            return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;border-radius:9px;background:#151518;border:1px solid rgba(255,255,255,0.07);">' +
                '<div style="min-width:0;"><div style="font-size:13px;font-weight:600;color:#fff;">' + esc(match ? match.name : uuid) + '</div>' +
                '<div style="font-size:11.5px;color:#a1a1aa;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(PREFS.serverBanners[uuid]) + '</div></div>' +
                '<button type="button" class="hp-adm-sqbtn hp-sb-del" data-uuid="' + esc(uuid) + '" style="width:32px;height:32px;"><i class="fa fa-trash"></i></button>' +
            '</div>';
        }).join('');
        listEl.querySelectorAll('.hp-sb-del').forEach(function (b) {
            b.onclick = function () {
                delete PREFS.serverBanners[b.getAttribute('data-uuid')];
                setDirty(true);
                render();
            };
        });
    }

    function render() {
        applyCss();
        document.getElementById('hp-info-accent').textContent = (PREFS.colors.primary || '#f43f5e').toLowerCase();
        document.getElementById('hp-info-font').textContent = PREFS.fontFamily || 'Poppins';

        document.querySelectorAll('[data-logo-mode]').forEach(function (el) {
            el.classList.toggle('is-selected', el.getAttribute('data-logo-mode') === (PREFS.logoMode || 'text'));
        });
        document.querySelectorAll('[data-view-mode]').forEach(function (el) {
            el.classList.toggle('is-selected', el.getAttribute('data-view-mode') === (PREFS.dashboardView || 'grid'));
        });
        document.querySelectorAll('[data-radius]').forEach(function (el) {
            el.classList.toggle('is-selected', el.getAttribute('data-radius') === (PREFS.cardRadius || 'balanced'));
        });
        document.querySelectorAll('[data-color-mode]').forEach(function (el) {
            el.classList.toggle('is-selected', el.getAttribute('data-color-mode') === (PREFS.colorMode === 'light' ? 'light' : 'dark'));
        });

        var pHexEl = document.getElementById('hp-primary-hex');
        if (document.activeElement !== pHexEl) pHexEl.value = PREFS.colors.primary || '#f43f5e';
        document.getElementById('hp-primary-picker').value = PREFS.colors.primary || '#f43f5e';
        var bHexEl = document.getElementById('hp-bg-hex');
        if (document.activeElement !== bHexEl) bHexEl.value = PREFS.colors.background || '#0c0a09';
        document.getElementById('hp-bg-picker').value = PREFS.colors.background || '#0c0a09';

        var lc1El = document.getElementById('hp-logo-color-hex');
        if (document.activeElement !== lc1El) lc1El.value = PREFS.logoColor || '';
        document.getElementById('hp-logo-color-picker').value = (PREFS.logoColor && /^#[0-9a-fA-F]{6}$/.test(PREFS.logoColor)) ? PREFS.logoColor : '#ffffff';
        var lc2El = document.getElementById('hp-logo-color2-hex');
        if (document.activeElement !== lc2El) lc2El.value = PREFS.logoColor2 || '';
        document.getElementById('hp-logo-color2-picker').value = (PREFS.logoColor2 && /^#[0-9a-fA-F]{6}$/.test(PREFS.logoColor2)) ? PREFS.logoColor2 : (PREFS.colors.primary || '#f43f5e');

        document.getElementById('hp-logo-url').value = PREFS.logoUrl || '';
        document.getElementById('hp-logo-light-url').value = PREFS.logoLightUrl || '';
        document.getElementById('hp-custom-bg-url').value = PREFS.customBgUrl || '';
        document.getElementById('hp-custom-bg-type').value = PREFS.customBgType || 'image';
        var bgOp = Math.max(0, Math.min(100, Number(PREFS.customBgOpacity ?? 65)));
        var bgBl = Math.max(0, Math.min(24, Number(PREFS.customBgBlur ?? 0)));
        document.getElementById('hp-bg-opacity').value = bgOp;
        document.getElementById('hp-bg-opacity-label').textContent = bgOp + '%';
        document.getElementById('hp-bg-blur').value = bgBl;
        document.getElementById('hp-bg-blur-label').textContent = bgBl + 'px';

        var sv = Math.max(0, Math.min(100, Number(PREFS.soundVolume ?? 100)));
        document.getElementById('hp-sound-vol').value = sv;
        document.getElementById('hp-sound-vol-label').textContent = sv + '%';

        document.getElementById('hp-login-title').value = PREFS.loginTitle || 'Login';
        document.getElementById('hp-login-subtitle').value = PREFS.loginSubtitle || 'Sign in to your account';
        document.getElementById('hp-turnstile-site').value = (PREFS.addons && PREFS.addons.turnstileSiteKey) || '';
        document.getElementById('hp-order-url').value = PREFS.orderServersUrl || '';
        document.getElementById('hp-billing-url').value = PREFS.billingUrl || '';
        document.getElementById('hp-support-url').value = PREFS.supportUrl || '';
        document.getElementById('hp-kb-url').value = PREFS.knowledgebaseUrl || '';
        document.getElementById('hp-announcements-url').value = PREFS.announcementsUrl || '';
        document.getElementById('hp-status-url').value = PREFS.statusUrl || '';
        document.getElementById('hp-discord-url').value = PREFS.discordUrl || '';
        document.getElementById('hp-copyright').value = PREFS.copyrightText || '';
        document.getElementById('hp-notice-type').value = PREFS.noticeType || 'info';
        document.getElementById('hp-notice-title').value = PREFS.noticeTitle || '';
        document.getElementById('hp-notice-body').value = PREFS.noticeBody || '';
        document.getElementById('hp-seo-desc').value = PREFS.seoDescription || '';

        document.getElementById('hp-seo-preview-title').textContent = ((PREFS.copyrightText || '').trim() || SITE_NAME) + ' I Dashboard';
        document.getElementById('hp-seo-preview-body').textContent = PREFS.seoDescription || 'Manage your game servers seamlessly with ThunderCloud Panel.';
        document.getElementById('hp-pv-login-title').textContent = PREFS.loginTitle || 'Login';
        document.getElementById('hp-pv-login-sub').textContent = PREFS.loginSubtitle || 'Sign in to your account';
        document.getElementById('hp-pv-reg-btn').style.display = (PREFS.addons && PREFS.addons.allowUserRegistration !== false) ? 'flex' : 'none';

        var pvRad = PREFS.cardRadius === 'sharp' ? '6px' : PREFS.cardRadius === 'soft' ? '18px' : '12px';
        document.querySelectorAll('.hp-pv-card').forEach(function (c) { c.style.borderRadius = pvRad; });

        document.querySelectorAll('[data-bool]').forEach(function (b) {
            b.setAttribute('data-on', PREFS[b.getAttribute('data-bool')] ? 'true' : 'false');
        });
        document.querySelectorAll('[data-addon-bool]').forEach(function (b) {
            b.setAttribute('data-on', (PREFS.addons && PREFS.addons[b.getAttribute('data-addon-bool')]) ? 'true' : 'false');
        });
        document.querySelectorAll('.hp-swatch-btn').forEach(function (s) {
            s.classList.toggle('is-selected', s.getAttribute('data-hex').toLowerCase() === (PREFS.colors.primary || '').toLowerCase());
        });
        document.querySelectorAll('.hp-font-card').forEach(function (f) {
            f.classList.toggle('is-selected', f.getAttribute('data-font') === (PREFS.fontFamily || 'Poppins'));
        });

        var darkSrc = safeImgUrl(PREFS.logoUrl);
        document.getElementById('hp-preview-dark-logo').innerHTML = darkSrc ? '<img src="' + esc(darkSrc) + '" alt="Dark Logo">' : '<span style="color:#71717a;font-size:13px;">No artwork set</span>';
        var lightSrc = safeImgUrl(PREFS.logoLightUrl);
        document.getElementById('hp-preview-light-logo').innerHTML = lightSrc ? '<img src="' + esc(lightSrc) + '" alt="Light Logo">' : '<span style="color:#71717a;font-size:13px;">No artwork set</span>';

        var bgSrc = safeImgUrl(PREFS.customBgUrl);
        var bgBox = document.getElementById('hp-preview-bg-box');
        var liveBg = document.getElementById('hp-live-bg-layer');
        var scaler = document.getElementById('hp-pv-scaler');
        var isLightPv = PREFS.colorMode === 'light';
        document.getElementById('hp-pv-aurora').style.display = PREFS.showEffect === false ? 'none' : 'block';
        if (scaler) {
            scaler.style.backgroundColor = isLightPv
                ? '#f1f5f9'
                : ((PREFS.colors && /^#[0-9a-fA-F]{6}$/.test(PREFS.colors.background)) ? PREFS.colors.background : '#0c0a09');
        }
        var pvSidebar = document.getElementById('hp-pv-sidebar');
        if (pvSidebar) {
            pvSidebar.style.background = isLightPv ? 'rgba(255,255,255,0.96)' : 'rgba(15,14,14,0.92)';
            pvSidebar.style.borderRightColor = isLightPv ? 'rgba(15,23,42,0.10)' : 'rgba(255,255,255,0.08)';
            pvSidebar.style.color = isLightPv ? '#334155' : '#d4d4d8';
        }
        var pvDashTitle = document.getElementById('hp-pv-dash-title');
        if (pvDashTitle) pvDashTitle.style.color = isLightPv ? '#0f172a' : '#fff';
        var pvLoginCard = document.getElementById('hp-pv-login-card');
        if (pvLoginCard) {
            pvLoginCard.style.background = isLightPv ? 'rgba(255,255,255,0.96)' : 'rgba(19,17,17,0.90)';
            pvLoginCard.style.borderColor = isLightPv ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.08)';
        }
        var pvLoginTitle = document.getElementById('hp-pv-login-title');
        if (pvLoginTitle) pvLoginTitle.style.color = isLightPv ? '#0f172a' : '#fff';
        document.querySelectorAll('#hp-pv-dashboard .hp-pv-card').forEach(function (card) {
            card.style.background = isLightPv
                ? 'rgba(255,255,255,0.96)'
                : 'linear-gradient(155deg, rgba(24,22,22,0.94), rgba(12,11,11,0.97))';
        });
        if (bgSrc) {
            var blurStyle = bgBl > 0 ? 'filter:blur(' + bgBl + 'px);transform:scale(1.06);' : '';
            bgBox.innerHTML = PREFS.customBgType === 'video'
                ? '<video src="' + esc(bgSrc) + '" muted loop autoplay playsinline style="width:100%;height:100%;object-fit:cover;border-radius:7px;"></video>'
                : '<img src="' + esc(bgSrc) + '" alt="Custom Background" style="width:100%;height:100%;object-fit:cover;border-radius:7px;max-height:none;">';
            if (PREFS.showCustomBg) {
                liveBg.style.display = 'block';
                liveBg.innerHTML = PREFS.customBgType === 'video'
                    ? '<video class="hp-preview-bg-media" src="' + esc(bgSrc) + '" muted loop autoplay playsinline style="opacity:' + (bgOp / 100) + ';' + blurStyle + '"></video>'
                    : '<img class="hp-preview-bg-media" src="' + esc(bgSrc) + '" alt="" style="opacity:' + (bgOp / 100) + ';' + blurStyle + '">';
            } else {
                liveBg.style.display = 'none';
                liveBg.innerHTML = '';
            }
        } else {
            bgBox.innerHTML = '<span style="color:#71717a;font-size:13px;">No wallpaper set</span>';
            liveBg.style.display = 'none';
            liveBg.innerHTML = '';
        }

        var brand = document.getElementById('hp-live-brand');
        var src = isLightPv ? (lightSrc || darkSrc) : (darkSrc || lightSrc);
        var lc1 = (PREFS.logoColor || '').trim();
        var lc2 = (PREFS.logoColor2 || '').trim();
        var textSpanStyle = (lc1 && lc2)
            ? 'background-image:linear-gradient(90deg,' + esc(lc1) + ',' + esc(lc2) + ');-webkit-background-clip:text;-webkit-text-fill-color:transparent;color:' + esc(lc1) + ';'
            : lc1
            ? 'color:' + esc(lc1) + ';'
            : 'color:' + (isLightPv ? '#0f172a' : '#fff') + ';';

        if (PREFS.logoMode === 'artwork' && src) {
            brand.innerHTML = '<img src="' + esc(src) + '" style="height:28px;max-width:140px;object-fit:contain;border-radius:6px;">';
        } else if (PREFS.logoMode === 'both' && src) {
            brand.innerHTML = '<img src="' + esc(src) + '" style="width:26px;height:26px;object-fit:cover;border-radius:6px;"><span style="' + textSpanStyle + '">' + esc(SITE_NAME) + '</span>';
        } else {
            brand.innerHTML = '<span style="' + textSpanStyle + '">' + esc(SITE_NAME) + '</span>';
        }
        var cLabel = (PREFS.copyrightText || '').trim() || SITE_NAME;
        document.getElementById('hp-live-footer').innerHTML = '<span style="color:var(--hp-primary);font-weight:600;">' + esc(cLabel) + '&reg;</span> <strong style="color:#fff;">{{ date('Y') }}</strong>';

        var nBox = document.getElementById('hp-live-notice');
        if (PREFS.noticeEnabled && (PREFS.noticeTitle || PREFS.noticeBody)) {
            nBox.style.display = 'block';
            document.getElementById('hp-live-notice-title').textContent = PREFS.noticeTitle || 'Announcement';
            document.getElementById('hp-live-notice-body').textContent = PREFS.noticeBody || '';
            var palette = {
                info: ['rgba(var(--hp-primary-rgb),0.45)', 'rgba(var(--hp-primary-rgb),0.14)'],
                success: ['rgba(34,197,94,0.45)', 'rgba(34,197,94,0.14)'],
                warning: ['rgba(245,158,11,0.45)', 'rgba(245,158,11,0.14)'],
                danger: ['rgba(239,68,68,0.45)', 'rgba(239,68,68,0.14)']
            }[PREFS.noticeType || 'info'];
            nBox.style.borderColor = palette[0];
            nBox.style.background = palette[1];
        } else {
            nBox.style.display = 'none';
        }

        renderServerBanners();
        scalePreview();
    }

    var swatchGrid = document.getElementById('hp-swatch-grid');
    PRESETS.forEach(function (pair) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'hp-swatch-btn';
        b.setAttribute('data-hex', pair[0]);
        b.style.backgroundColor = pair[0];
        b.onclick = function () { PREFS.colors.primary = pair[0]; PREFS.colors.primaryHover = pair[1]; setDirty(true); render(); };
        swatchGrid.appendChild(b);
    });

    var bgPresetGrid = document.getElementById('hp-bg-preset-grid');
    BG_PRESETS.forEach(function (pair) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'hp-bg-preset-btn';
        b.innerHTML = '<span class="hp-bg-swatch-dot" style="background:' + esc(pair[1]) + ';"></span><span>' + esc(pair[0]) + '</span>';
        b.onclick = function () { PREFS.colors.background = pair[1]; setDirty(true); render(); };
        bgPresetGrid.appendChild(b);
    });

    var fontGrid = document.getElementById('hp-font-grid');
    FONTS.forEach(function (name) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'hp-font-card';
        b.setAttribute('data-font', name);
        b.innerHTML = '<div style="font-size:14.5px;font-weight:700;color:#fff;">' + esc(name) + '</div><div style="font-size:12px;color:#a1a1aa;margin-top:2px;">Aa Bb Cc 123</div>';
        b.onclick = function () { PREFS.fontFamily = name; setDirty(true); render(); };
        fontGrid.appendChild(b);
    });

    document.querySelectorAll('.hp-rail-btn[data-tab]').forEach(function (btn) {
        btn.onclick = function () {
            var target = btn.getAttribute('data-tab');
            document.querySelectorAll('.hp-rail-btn[data-tab]').forEach(function (x) { x.classList.toggle('is-active', x === btn); });
            document.querySelectorAll('.hp-tab-panel').forEach(function (p) { p.style.display = p.getAttribute('data-panel') === target ? 'block' : 'none'; });
        };
    });
    document.querySelectorAll('.hp-pv-tab').forEach(function (btn) {
        btn.onclick = function () {
            var mode = btn.getAttribute('data-pv');
            document.querySelectorAll('.hp-pv-tab').forEach(function (x) { x.classList.toggle('is-active', x === btn); });
            document.getElementById('hp-pv-dashboard').style.display = mode === 'dashboard' ? 'grid' : 'none';
            document.getElementById('hp-pv-login').style.display = mode === 'login' ? 'flex' : 'none';
        };
    });

    (function activateQueryTab() {
        try {
            var qt = new URLSearchParams(window.location.search).get('tab');
            if (qt) {
                var alias = { logo: 'media', colors: 'theme', background: 'media', fonts: 'styling', effects: 'styling', links: 'layout', notice: 'announcements' }[qt] || qt;
                var btn = document.querySelector('.hp-rail-btn[data-tab="' + alias.replace(/[^a-z]/gi, '') + '"]');
                if (btn) btn.click();
            }
        } catch (e) {}
    })();

    document.querySelectorAll('[data-logo-mode]').forEach(function (btn) {
        btn.onclick = function () { PREFS.logoMode = btn.getAttribute('data-logo-mode'); setDirty(true); render(); };
    });
    document.querySelectorAll('[data-view-mode]').forEach(function (btn) {
        btn.onclick = function () { PREFS.dashboardView = btn.getAttribute('data-view-mode'); setDirty(true); render(); };
    });
    document.querySelectorAll('[data-radius]').forEach(function (btn) {
        btn.onclick = function () { PREFS.cardRadius = btn.getAttribute('data-radius'); setDirty(true); render(); };
    });
    document.querySelectorAll('[data-color-mode]').forEach(function (btn) {
        btn.onclick = function () { PREFS.colorMode = btn.getAttribute('data-color-mode'); setDirty(true); render(); };
    });
    document.querySelectorAll('[data-bool]').forEach(function (btn) {
        btn.onclick = function () { var k = btn.getAttribute('data-bool'); PREFS[k] = !PREFS[k]; setDirty(true); render(); };
    });
    document.querySelectorAll('[data-addon-bool]').forEach(function (btn) {
        btn.onclick = function () {
            var k = btn.getAttribute('data-addon-bool');
            PREFS.addons[k] = !PREFS.addons[k];
            setDirty(true);
            render();
        };
    });

    function bindInput(id, fn) {
        document.getElementById(id).addEventListener('input', function (e) { fn(e.target.value); setDirty(true); render(); });
    }
    bindInput('hp-logo-url', function (v) { PREFS.logoUrl = v; });
    bindInput('hp-logo-light-url', function (v) { PREFS.logoLightUrl = v; });
    bindInput('hp-primary-picker', function (v) { PREFS.colors.primary = v; PREFS.colors.primaryHover = v; });
    bindInput('hp-primary-hex', function (v) { if (/^#[0-9a-fA-F]{6}$/.test(v)) { PREFS.colors.primary = v.toLowerCase(); PREFS.colors.primaryHover = v.toLowerCase(); } });
    document.getElementById('hp-primary-hex').addEventListener('blur', render);
    bindInput('hp-logo-color-picker', function (v) { PREFS.logoColor = v.toLowerCase(); });
    bindInput('hp-logo-color-hex', function (v) { if (!v.trim()) { PREFS.logoColor = ''; } else if (/^#[0-9a-fA-F]{6}$/.test(v.trim())) { PREFS.logoColor = v.trim().toLowerCase(); } });
    document.getElementById('hp-logo-color-clear').onclick = function () { PREFS.logoColor = ''; setDirty(true); render(); };
    bindInput('hp-logo-color2-picker', function (v) { PREFS.logoColor2 = v.toLowerCase(); if (!PREFS.logoColor) PREFS.logoColor = '#ffffff'; });
    bindInput('hp-logo-color2-hex', function (v) { if (!v.trim()) { PREFS.logoColor2 = ''; } else if (/^#[0-9a-fA-F]{6}$/.test(v.trim())) { PREFS.logoColor2 = v.trim().toLowerCase(); if (!PREFS.logoColor) PREFS.logoColor = '#ffffff'; } });
    document.getElementById('hp-logo-color2-clear').onclick = function () { PREFS.logoColor2 = ''; setDirty(true); render(); };
    bindInput('hp-bg-picker', function (v) { PREFS.colors.background = v; });
    bindInput('hp-bg-hex', function (v) { if (/^#[0-9a-fA-F]{6}$/.test(v)) { PREFS.colors.background = v.toLowerCase(); } });
    document.getElementById('hp-bg-hex').addEventListener('blur', render);
    bindInput('hp-custom-bg-url', function (v) { PREFS.customBgUrl = v; });
    bindInput('hp-bg-opacity', function (v) { PREFS.customBgOpacity = Number(v); });
    bindInput('hp-bg-blur', function (v) { PREFS.customBgBlur = Number(v); });
    bindInput('hp-sound-vol', function (v) { PREFS.soundVolume = Number(v); });
    bindInput('hp-login-title', function (v) { PREFS.loginTitle = v; });
    bindInput('hp-login-subtitle', function (v) { PREFS.loginSubtitle = v; });
    bindInput('hp-turnstile-site', function (v) { PREFS.addons.turnstileSiteKey = v; });
    bindInput('hp-order-url', function (v) { PREFS.orderServersUrl = v; });
    bindInput('hp-billing-url', function (v) { PREFS.billingUrl = v; });
    bindInput('hp-support-url', function (v) { PREFS.supportUrl = v; });
    bindInput('hp-kb-url', function (v) { PREFS.knowledgebaseUrl = v; });
    bindInput('hp-announcements-url', function (v) { PREFS.announcementsUrl = v; });
    bindInput('hp-status-url', function (v) { PREFS.statusUrl = v; });
    bindInput('hp-discord-url', function (v) { PREFS.discordUrl = v; });
    bindInput('hp-copyright', function (v) { PREFS.copyrightText = v; });
    bindInput('hp-notice-title', function (v) { PREFS.noticeTitle = v; });
    bindInput('hp-notice-body', function (v) { PREFS.noticeBody = v; });
    bindInput('hp-seo-desc', function (v) { PREFS.seoDescription = v; });
    document.getElementById('hp-custom-bg-type').addEventListener('change', function (e) { PREFS.customBgType = e.target.value; setDirty(true); render(); });
    document.getElementById('hp-notice-type').addEventListener('change', function (e) { PREFS.noticeType = e.target.value; setDirty(true); render(); });

    document.getElementById('hp-sb-select').addEventListener('change', function () {
        var u = this.value;
        document.getElementById('hp-sb-url').value = (u && PREFS.serverBanners && PREFS.serverBanners[u]) || '';
    });
    document.getElementById('hp-sb-apply').onclick = function () {
        var u = document.getElementById('hp-sb-select').value;
        var url = document.getElementById('hp-sb-url').value.trim();
        if (!u) return;
        if (url) { PREFS.serverBanners[u] = url; } else { delete PREFS.serverBanners[u]; }
        setDirty(true);
        render();
    };
    document.getElementById('hp-sb-remove').onclick = function () {
        var u = document.getElementById('hp-sb-select').value;
        if (!u) return;
        delete PREFS.serverBanners[u];
        document.getElementById('hp-sb-url').value = '';
        setDirty(true);
        render();
    };

    function setupUpload(btnId, fileId, clearId, key) {
        var inp = document.getElementById(fileId);
        document.getElementById(btnId).onclick = function () { inp.click(); };
        document.getElementById(clearId).onclick = function () { PREFS[key] = ''; setDirty(true); render(); };
        inp.onchange = function () {
            if (!inp.files || !inp.files[0]) return;
            var fd = new FormData(); fd.append('file', inp.files[0]); inp.value = '';
            document.getElementById('hp-status-msg').textContent = 'Uploading logo...';
            fetch(@json(route('admin.theme.upload')), {
                method: 'POST', headers: { 'X-CSRF-TOKEN': CSRF, 'Accept': 'application/json' }, body: fd
            }).then(function (r) {
                return r.json().catch(function () { return {}; }).then(function (data) {
                    if (!r.ok) throw new Error((data && data.message) || ('Upload failed (HTTP ' + r.status + ').'));
                    return data;
                });
            }).then(function (data) {
                if (data && data.url) {
                    PREFS[key] = data.url; setDirty(true); render();
                    document.getElementById('hp-status-msg').textContent = 'Uploaded! Click Save changes to apply panel-wide.';
                }
            }).catch(function (err) {
                document.getElementById('hp-status-msg').textContent = (err && err.message) || 'Upload failed.';
            });
        };
    }
    setupUpload('hp-logo-upload', 'hp-logo-file', 'hp-logo-clear', 'logoUrl');
    setupUpload('hp-logo-light-upload', 'hp-logo-light-file', 'hp-logo-light-clear', 'logoLightUrl');

    (function setupBgUpload() {
        var inp = document.getElementById('hp-bg-file');
        document.getElementById('hp-bg-upload').onclick = function () { inp.click(); };
        document.getElementById('hp-bg-clear').onclick = function () { PREFS.customBgUrl = ''; PREFS.showCustomBg = false; setDirty(true); render(); };
        inp.onchange = function () {
            if (!inp.files || !inp.files[0]) return;
            var fd = new FormData(); fd.append('file', inp.files[0]); inp.value = '';
            document.getElementById('hp-status-msg').textContent = 'Uploading background...';
            fetch(@json(route('admin.theme.uploadBg')), {
                method: 'POST', headers: { 'X-CSRF-TOKEN': CSRF, 'Accept': 'application/json' }, body: fd
            }).then(function (r) {
                return r.json().catch(function () { return {}; }).then(function (data) {
                    if (!r.ok) throw new Error((data && data.message) || ('Upload failed (HTTP ' + r.status + ').'));
                    return data;
                });
            }).then(function (data) {
                if (data && data.url) {
                    PREFS.customBgUrl = data.url; PREFS.customBgType = data.type === 'video' ? 'video' : 'image'; PREFS.showCustomBg = true;
                    setDirty(true); render();
                    document.getElementById('hp-status-msg').textContent = 'Background uploaded! Click Save changes to apply panel-wide.';
                }
            }).catch(function (err) {
                document.getElementById('hp-status-msg').textContent = (err && err.message) || 'Upload failed.';
            });
        };
    })();

    function persist(bodyPayload, msgOk) {
        document.getElementById('hp-status-msg').textContent = 'Saving...';
        fetch(@json(route('admin.theme.save')), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': CSRF, 'Accept': 'application/json' },
            body: JSON.stringify(bodyPayload)
        }).then(function (r) {
            return r.json().catch(function () { return {}; }).then(function (data) {
                if (!r.ok) throw new Error((data && data.message) || ('Save failed (HTTP ' + r.status + ').'));
                return data;
            });
        }).then(function (data) {
            if (data && data.prefs) {
                PREFS = data.prefs;
                PREFS.addons = PREFS.addons || {};
                PREFS.serverBanners = (PREFS.serverBanners && !Array.isArray(PREFS.serverBanners)) ? PREFS.serverBanners : {};
                try { localStorage.setItem('hyper-v1-prefs', JSON.stringify(PREFS)); } catch (e) {}
                setDirty(false); render();
                document.getElementById('hp-status-msg').textContent = msgOk;
            }
        }).catch(function (err) {
            document.getElementById('hp-status-msg').textContent = (err && err.message) || 'Save failed.';
        });
    }

    document.getElementById('hp-save-btn').onclick = function () { persist({ prefs: PREFS }, 'Saved to server database — all users now see these settings.'); };
    document.getElementById('hp-reset-btn').onclick = function () { persist({ reset: true }, 'Reset theme settings to Hyper V1 defaults.'); };
    document.getElementById('hp-export-btn').onclick = function () {
        var blob = new Blob([JSON.stringify(PREFS, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a'); a.href = url; a.download = 'hyper-theme-config.json'; a.click();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    };
    document.getElementById('hp-import-btn').onclick = function () { document.getElementById('hp-import-file').click(); };
    document.getElementById('hp-import-file').onchange = function (e) {
        var f = e.target.files[0]; if (!f) return; e.target.value = '';
        var r = new FileReader();
        r.onload = function () {
            try {
                var parsed = JSON.parse(r.result);
                if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                    var nextColors = Object.assign({}, PREFS.colors, (parsed.colors && typeof parsed.colors === 'object') ? parsed.colors : {});
                    var nextAddons = Object.assign({}, PREFS.addons, (parsed.addons && typeof parsed.addons === 'object') ? parsed.addons : {});
                    PREFS = Object.assign({}, PREFS, parsed, { colors: nextColors, addons: nextAddons });
                    setDirty(true); render();
                    document.getElementById('hp-status-msg').textContent = 'Imported config — click Save changes to apply.';
                }
            } catch (err) { document.getElementById('hp-status-msg').textContent = 'Invalid JSON file.'; }
        };
        r.readAsText(f);
    };

    render();
})();
</script>
@endsection
