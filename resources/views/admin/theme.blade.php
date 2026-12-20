@extends('layouts.admin')

@section('title')
    Admin Theme
@endsection

@section('content-header')
    <h1 style="font-size:26px;font-weight:700;">Admin Theme <small style="font-size:15px;">Customize panel colors, fonts, logos, effects, links, and notices.</small></h1>
    <ol class="breadcrumb" style="font-size:13px;">
        <li><a href="{{ route('admin.index') }}">Admin</a></li>
        <li class="active">Admin Theme</li>
    </ol>
@endsection

@section('content')
<style>
    .hp-studio {
        display: grid;
        grid-template-columns: 168px minmax(360px, 540px) 1fr;
        background: #0e0e0f;
        border: 1px solid rgba(255, 255, 255, 0.09);
        border-radius: 16px;
        overflow: hidden;
        min-height: 700px;
        box-shadow: 0 28px 72px rgba(0, 0, 0, 0.58);
    }
    @media (max-width: 1220px) {
        .hp-studio { grid-template-columns: 152px 1fr; }
        .hp-studio-preview-col { grid-column: 1 / -1; border-top: 1px solid rgba(255,255,255,0.08); }
    }
    @media (max-width: 720px) {
        .hp-studio { grid-template-columns: 1fr; }
        .hp-studio-rail { flex-direction: row !important; flex-wrap: wrap; border-right: none !important; border-bottom: 1px solid rgba(255,255,255,0.08); padding: 10px !important; }
    }
    .hp-studio-rail {
        background: #0b0b0c;
        border-right: 1px solid rgba(255, 255, 255, 0.08);
        padding: 16px 12px;
        display: flex;
        flex-direction: column;
        gap: 6px;
    }
    .hp-rail-btn {
        width: 100%;
        height: 44px;
        padding: 0 13px;
        border-radius: 10px;
        border: 1px solid transparent;
        background: transparent;
        color: #a1a1aa;
        display: inline-flex;
        align-items: center;
        gap: 11px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        text-align: left;
        transition: background-color .14s, color .14s, border-color .14s;
        text-decoration: none !important;
    }
    .hp-rail-btn i { width: 17px; text-align: center; font-size: 15px; }
    .hp-rail-btn:hover { background: rgba(255,255,255,0.06); color: #fff; }
    .hp-rail-btn.is-active {
        background: rgba(var(--hp-primary-rgb), 0.16);
        border-color: rgba(var(--hp-primary-rgb), 0.42);
        color: #fff;
    }
    .hp-rail-btn.is-active i { color: var(--hp-primary); }
    .hp-studio-pane {
        border-right: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        flex-direction: column;
        min-width: 0;
        background: #101011;
    }
    .hp-studio-scroll {
        flex: 1;
        padding: 24px 26px;
        overflow-y: auto;
        max-height: 640px;
    }
    .hp-sec-head {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 18px;
    }
    .hp-sec-head span {
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.10em;
        color: var(--hp-primary);
        text-transform: uppercase;
    }
    .hp-sec-head i {
        flex: 1;
        height: 1px;
        background: rgba(255,255,255,0.09);
    }
    .hp-field-title { font-size: 15px; font-weight: 600; color: #fff; margin: 0 0 3px; }
    .hp-field-sub { font-size: 13px; color: #a1a1aa; margin: 0 0 11px; line-height: 1.45; }
    .hp-mode-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
        margin-bottom: 22px;
    }
    .hp-mode-card {
        background: #151517;
        border: 1px solid rgba(255,255,255,0.09);
        border-radius: 12px;
        padding: 10px;
        text-align: center;
        cursor: pointer;
        display: grid;
        gap: 9px;
        transition: border-color .14s, transform .14s;
    }
    .hp-mode-card:hover { border-color: rgba(255,255,255,0.22); transform: translateY(-1px); }
    .hp-mode-card.is-selected {
        border-color: rgba(var(--hp-primary-rgb), 0.78);
        box-shadow: 0 0 0 1px rgba(var(--hp-primary-rgb), 0.35), 0 8px 22px rgba(var(--hp-primary-rgb), 0.16);
    }
    .hp-mode-box {
        height: 68px;
        border-radius: 8px;
        background: #070708;
        border: 1px solid rgba(255,255,255,0.06);
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
    }
    .hp-art-box {
        height: 92px;
        border-radius: 11px;
        background: #151517;
        border: 1px dashed rgba(255,255,255,0.14);
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        padding: 8px;
        margin-bottom: 10px;
    }
    .hp-art-box img { max-height: 76px; max-width: 100%; border-radius: 7px; object-fit: contain; }
    .hp-input-row { display: flex; gap: 9px; align-items: center; margin-bottom: 18px; }
    .hp-adm-input {
        flex: 1;
        min-width: 0;
        height: 44px;
        padding: 0 14px;
        background: #0b0a0a !important;
        border: 1px solid rgba(255,255,255,0.12) !important;
        border-radius: 10px !important;
        color: #f4f4f5 !important;
        font-size: 14px !important;
    }
    textarea.hp-adm-input {
        height: auto;
        min-height: 96px;
        padding: 12px 14px;
        resize: vertical;
    }
    .hp-adm-sqbtn {
        width: 44px;
        height: 44px;
        border-radius: 10px;
        background: #18181b;
        border: 1px solid rgba(255,255,255,0.12);
        color: #e4e4e7;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        font-size: 15px;
    }
    .hp-adm-sqbtn:hover { background: #232327; color: #fff; }
    .hp-swatches { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; margin-bottom: 18px; }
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
    .hp-font-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 18px; }
    .hp-font-card {
        padding: 13px 14px;
        border-radius: 11px;
        background: #151517;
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
        gap: 14px;
        padding: 13px 15px;
        border-radius: 11px;
        background: #151517;
        border: 1px solid rgba(255,255,255,0.07);
        margin-bottom: 10px;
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
    .hp-studio-footer {
        display: flex;
        gap: 10px;
        padding: 13px 16px;
        background: #0b0b0c;
        border-top: 1px solid rgba(255,255,255,0.08);
    }
    .hp-save-bar-btn {
        flex: 1;
        height: 44px;
        border-radius: 10px;
        border: none;
        background: var(--hp-primary);
        color: #fff;
        font-weight: 600;
        font-size: 14.5px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
    }
    .hp-studio-preview-col {
        padding: 26px;
        background:
            radial-gradient(circle at 22% 14%, rgba(var(--hp-primary-rgb), 0.30), transparent 52%),
            radial-gradient(circle at 82% 88%, rgba(var(--hp-primary-rgb), 0.22), transparent 56%),
            #09090b;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 18px;
        min-width: 0;
    }
    .hp-preview-shell {
        position: relative;
        border: 1px solid rgba(255,255,255,0.10);
        border-radius: 16px;
        background: var(--hp-bg, #0c0a09);
        overflow: hidden;
        display: grid;
        grid-template-columns: 204px 1fr;
        min-height: 500px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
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
        margin-bottom: 16px;
    }
    .hp-bg-preset-btn {
        padding: 9px 10px;
        border-radius: 9px;
        border: 1px solid rgba(255,255,255,0.12);
        background: #151517;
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
        width: 18px;
        height: 18px;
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
        margin: 8px 0 18px;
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
    @media (max-width: 640px) {
        .hp-preview-shell { grid-template-columns: 1fr; }
    }
</style>

<div id="hp-admin-theme-app" class="hp-studio">
    <nav class="hp-studio-rail">
        <button type="button" class="hp-rail-btn is-active" data-tab="logo"><i class="fa fa-image"></i><span>Logo</span></button>
        <button type="button" class="hp-rail-btn" data-tab="colors"><i class="fa fa-paint-brush"></i><span>Colors</span></button>
        <button type="button" class="hp-rail-btn" data-tab="background"><i class="fa fa-picture-o"></i><span>Background</span></button>
        <button type="button" class="hp-rail-btn" data-tab="fonts"><i class="fa fa-text-height"></i><span>Fonts</span></button>
        <button type="button" class="hp-rail-btn" data-tab="effects"><i class="fa fa-magic"></i><span>Effects</span></button>
        <button type="button" class="hp-rail-btn" data-tab="links"><i class="fa fa-link"></i><span>Links</span></button>
        <button type="button" class="hp-rail-btn" data-tab="notice"><i class="fa fa-bullhorn"></i><span>Notice</span></button>
        <div style="flex:1"></div>
        <a href="{{ route('admin.addons') }}" class="hp-rail-btn hp-wave-preview-btn" style="padding:10px 13px !important;font-size:13.5px !important;">
            <span class="hp-wave-layer hp-wave-layer--back"></span>
            <span class="hp-wave-layer hp-wave-layer--front"></span>
            <i class="fa fa-cube" style="color:#fff;"></i><span>Addons</span>
        </a>
        <a href="{{ route('index') }}" class="hp-rail-btn"><i class="fa fa-external-link"></i><span>Dashboard</span></a>
    </nav>

    <div class="hp-studio-pane">
        <div class="hp-studio-scroll">
            {{-- LOGO TAB --}}
            <div class="hp-tab-panel" data-panel="logo">
                <div class="hp-sec-head"><span>Logo &amp; Brand</span><i></i></div>

                <p class="hp-field-title">Logo mode</p>
                <p class="hp-field-sub">Choose what the sidebar shows at the top of the panel.</p>

                <div class="hp-mode-grid">
                    <button type="button" class="hp-mode-card" data-logo-mode="artwork">
                        <div class="hp-mode-box">
                            <span style="width:26px;height:26px;border-radius:7px;background:#fff;display:inline-block;"></span>
                        </div>
                        <span style="font-size:13px;color:#f4f4f5;font-weight:500;">Artwork only</span>
                    </button>
                    <button type="button" class="hp-mode-card" data-logo-mode="text">
                        <div class="hp-mode-box">
                            <span style="display:grid;gap:5px;">
                                <span style="width:46px;height:6px;border-radius:99px;background:#71717a;display:block;"></span>
                                <span style="width:30px;height:5px;border-radius:99px;background:#52525b;display:block;"></span>
                            </span>
                        </div>
                        <span style="font-size:13px;color:#f4f4f5;font-weight:500;">Text only</span>
                    </button>
                    <button type="button" class="hp-mode-card" data-logo-mode="both">
                        <div class="hp-mode-box">
                            <span style="width:22px;height:22px;border-radius:6px;background:#fff;display:inline-block;"></span>
                            <span style="display:grid;gap:4px;">
                                <span style="width:36px;height:5px;border-radius:99px;background:#71717a;display:block;"></span>
                                <span style="width:22px;height:4px;border-radius:99px;background:#52525b;display:block;"></span>
                            </span>
                        </div>
                        <span style="font-size:13px;color:#f4f4f5;font-weight:500;">Both</span>
                    </button>
                </div>

                <p class="hp-field-title">Artwork (Dark Theme)</p>
                <p class="hp-field-sub">Supports PNG, JPG, GIF (animated logos welcome!), and WebP up to 8 MB.</p>
                <div class="hp-art-box" id="hp-preview-dark-logo">
                    <span style="color:#71717a;font-size:13px;">No artwork set</span>
                </div>
                <div class="hp-input-row">
                    <input type="text" id="hp-logo-url" class="hp-adm-input" placeholder="/themes/thundercloud/uploads/logo.gif or https://...">
                    <input type="file" id="hp-logo-file" accept="image/*" style="display:none">
                    <button type="button" class="hp-adm-sqbtn" id="hp-logo-upload" title="Upload PNG/JPG/GIF"><i class="fa fa-upload"></i></button>
                    <button type="button" class="hp-adm-sqbtn" id="hp-logo-clear" title="Clear"><i class="fa fa-trash"></i></button>
                </div>

                <p class="hp-field-title">Artwork (Light Theme Optional)</p>
                <p class="hp-field-sub">Optional alternate logo URL for light mode themes.</p>
                <div class="hp-art-box" id="hp-preview-light-logo">
                    <span style="color:#71717a;font-size:13px;">No artwork set</span>
                </div>
                <div class="hp-input-row">
                    <input type="text" id="hp-logo-light-url" class="hp-adm-input" placeholder="/themes/thundercloud/uploads/logo-light.png">
                    <input type="file" id="hp-logo-light-file" accept="image/*" style="display:none">
                    <button type="button" class="hp-adm-sqbtn" id="hp-logo-light-upload" title="Upload"><i class="fa fa-upload"></i></button>
                    <button type="button" class="hp-adm-sqbtn" id="hp-logo-light-clear" title="Clear"><i class="fa fa-trash"></i></button>
                </div>
            </div>

            {{-- COLORS TAB --}}
            <div class="hp-tab-panel" data-panel="colors" style="display:none;">
                <div class="hp-sec-head"><span>Theme Colors</span><i></i></div>
                <p class="hp-field-title">Primary Color Presets</p>
                <p class="hp-field-sub">Pick one of the 17 Hyper presets — the aurora, globe, buttons, scrollbars, and liquid <strong>Addon Manager</strong> waves update together.</p>
                <div class="hp-swatches" id="hp-swatch-grid"></div>
                <p class="hp-field-title">Custom Primary Hex</p>
                <div class="hp-input-row">
                    <input type="color" id="hp-primary-picker" style="width:48px;height:44px;border:none;background:none;cursor:pointer;">
                    <input type="text" id="hp-primary-hex" class="hp-adm-input" style="font-family:monospace;" placeholder="#f43f5e">
                </div>
            </div>

            {{-- BACKGROUND TAB --}}
            <div class="hp-tab-panel" data-panel="background" style="display:none;">
                <div class="hp-sec-head"><span>Panel Background</span><i></i></div>

                <p class="hp-field-title">Solid Background Color</p>
                <p class="hp-field-sub">Changes the entire panel canvas color behind all cards and login screen.</p>
                <div class="hp-bg-preset-grid" id="hp-bg-preset-grid"></div>
                <div class="hp-input-row">
                    <input type="color" id="hp-bg-picker" style="width:48px;height:44px;border:none;background:none;cursor:pointer;">
                    <input type="text" id="hp-bg-hex" class="hp-adm-input" style="font-family:monospace;" placeholder="#0c0a09">
                </div>

                <div class="hp-toggle-row" style="margin-top:6px;">
                    <div>
                        <div class="hp-field-title">Custom Background Wallpaper</div>
                        <div class="hp-field-sub" style="margin:0;">Upload an image/GIF/video or paste a direct URL.</div>
                    </div>
                    <button type="button" class="hp-switch" data-bool="showCustomBg"><span class="hp-switch-thumb"></span></button>
                </div>

                <div class="hp-art-box" id="hp-preview-bg-box" style="height:126px;margin-top:12px;">
                    <span style="color:#71717a;font-size:13px;">No custom background set</span>
                </div>
                <div class="hp-input-row" style="margin-bottom:10px;">
                    <input type="text" id="hp-custom-bg-url" class="hp-adm-input" placeholder="/themes/thundercloud/uploads/bg.jpg or https://...">
                    <input type="file" id="hp-bg-file" accept="image/*,video/mp4,video/webm" style="display:none">
                    <button type="button" class="hp-adm-sqbtn" id="hp-bg-upload" title="Upload PNG/JPG/GIF/WebP/MP4/WebM (max 20 MB)"><i class="fa fa-upload"></i></button>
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

            {{-- FONTS TAB --}}
            <div class="hp-tab-panel" data-panel="fonts" style="display:none;">
                <div class="hp-sec-head"><span>Custom Fonts</span><i></i></div>
                <p class="hp-field-title">Panel Typography</p>
                <p class="hp-field-sub">Select a Google Font applied across both the client panel and admin area.</p>
                <div class="hp-font-grid" id="hp-font-grid"></div>
            </div>

            {{-- EFFECTS TAB --}}
            <div class="hp-tab-panel" data-panel="effects" style="display:none;">
                <div class="hp-sec-head"><span>Background Effects</span><i></i></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Aurora Effect</div><div class="hp-field-sub" style="margin:0;">Glowing theme-colored aurora ribbons</div></div><button type="button" class="hp-switch" data-bool="showEffect"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Animate Aurora</div><div class="hp-field-sub" style="margin:0;">Smooth drifting aurora waves</div></div><button type="button" class="hp-switch" data-bool="animateEffect"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Twinkling Stars</div><div class="hp-field-sub" style="margin:0;">HiDPI starfield particles</div></div><button type="button" class="hp-switch" data-bool="showStars"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Animate Stars</div><div class="hp-field-sub" style="margin:0;">Gentle twinkle and drift</div></div><button type="button" class="hp-switch" data-bool="animateStars"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">3D Dotted Globe</div><div class="hp-field-sub" style="margin:0;">Rotating dotted horizon hemisphere</div></div><button type="button" class="hp-switch" data-bool="showGlobe"><span class="hp-switch-thumb"></span></button></div>
                <div class="hp-toggle-row"><div><div class="hp-field-title">Animate Globe</div><div class="hp-field-sub" style="margin:0;">Continuous earth rotation</div></div><button type="button" class="hp-switch" data-bool="animateGlobe"><span class="hp-switch-thumb"></span></button></div>
            </div>

            {{-- LINKS TAB --}}
            <div class="hp-tab-panel" data-panel="links" style="display:none;">
                <div class="hp-sec-head"><span>Sidebar Links &amp; Copyright</span><i></i></div>
                <p class="hp-field-sub" style="margin-top:-6px;">Paste any URL (<code>https://...</code> or <code>/path</code>) for each sidebar button. Leave blank to keep a link inactive.</p>
                <p class="hp-field-title">Order Servers URL</p>
                <div class="hp-input-row"><input type="text" id="hp-order-url" class="hp-adm-input" placeholder="https://store.example.com"></div>
                <p class="hp-field-title">Billing &amp; Payments URL</p>
                <div class="hp-input-row"><input type="text" id="hp-billing-url" class="hp-adm-input" placeholder="https://billing.example.com"></div>
                <p class="hp-field-title">Support Tickets URL</p>
                <div class="hp-input-row"><input type="text" id="hp-support-url" class="hp-adm-input" placeholder="https://support.example.com"></div>
                <p class="hp-field-title">Knowledgebase / Docs URL</p>
                <div class="hp-input-row"><input type="text" id="hp-kb-url" class="hp-adm-input" placeholder="https://docs.example.com"></div>
                <p class="hp-field-title">Announcements URL</p>
                <div class="hp-input-row"><input type="text" id="hp-announcements-url" class="hp-adm-input" placeholder="https://news.example.com"></div>
                <p class="hp-field-title">Server Status URL</p>
                <div class="hp-input-row"><input type="text" id="hp-status-url" class="hp-adm-input" placeholder="https://status.example.com"></div>
                <p class="hp-field-title">Community / Discord URL</p>
                <div class="hp-input-row"><input type="text" id="hp-discord-url" class="hp-adm-input" placeholder="https://discord.gg/..."></div>
                <p class="hp-field-title">Footer Copyright Name</p>
                <div class="hp-input-row"><input type="text" id="hp-copyright" class="hp-adm-input" placeholder="{{ $siteName }}"></div>
            </div>

            {{-- DASHBOARD NOTICE TAB --}}
            <div class="hp-tab-panel" data-panel="notice" style="display:none;">
                <div class="hp-sec-head"><span>Dashboard Notices</span><i></i></div>
                <div class="hp-toggle-row">
                    <div>
                        <div class="hp-field-title">Show Announcement Banner</div>
                        <div class="hp-field-sub" style="margin:0;">Displays at the top of the client Dashboard for all users.</div>
                    </div>
                    <button type="button" class="hp-switch" data-bool="noticeEnabled"><span class="hp-switch-thumb"></span></button>
                </div>
                <p class="hp-field-title" style="margin-top:14px;">Notice Style</p>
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
        </div>

        <div class="hp-studio-footer">
            <button type="button" id="hp-reset-btn" class="hp-adm-sqbtn" style="width:auto;padding:0 16px;gap:7px;font-size:13.5px;"><i class="fa fa-undo"></i> Reset</button>
            <button type="button" id="hp-export-btn" class="hp-adm-sqbtn" title="Export JSON"><i class="fa fa-download"></i></button>
            <input type="file" id="hp-import-file" accept=".json,application/json" style="display:none;">
            <button type="button" id="hp-import-btn" class="hp-adm-sqbtn" title="Import JSON"><i class="fa fa-upload"></i></button>
            <button type="button" id="hp-save-btn" class="hp-save-bar-btn"><i class="fa fa-save"></i> <span id="hp-save-label">Saved</span></button>
        </div>
    </div>

    <div class="hp-studio-preview-col">
        <div>
            <div style="font-size:17px;font-weight:700;color:#fff;margin-bottom:4px;">Live Panel Preview</div>
            <div style="font-size:13.5px;color:#a1a1aa;">Changes preview instantly — click <strong style="color:#fff;">Save changes</strong> to publish across the whole panel.</div>
        </div>

        <div class="hp-preview-shell" id="hp-preview-shell">
            <div id="hp-live-bg-layer" style="display:none;"></div>
            <div style="position:relative;z-index:1;background:rgba(18,17,17,0.88);backdrop-filter:blur(10px);border-right:1px solid rgba(255,255,255,0.07);padding:14px;display:flex;flex-direction:column;gap:4px;">
                <div id="hp-live-brand" style="min-height:36px;display:flex;align-items:center;gap:9px;margin-bottom:8px;font-weight:700;font-size:16px;color:#fff;text-transform:uppercase;">{{ $siteName }}</div>
                <div style="padding:7px 10px;border-radius:8px;background:rgba(var(--hp-primary-rgb),0.15);color:var(--hp-primary);font-size:12.5px;font-weight:500;">My Servers</div>
                <div style="padding:7px 10px;font-size:12.5px;color:#d4d4d8;">Order Servers</div>
                <div style="padding:7px 10px;font-size:12.5px;color:#d4d4d8;">Billing &amp; Payments</div>
                <div style="padding:7px 10px;font-size:12.5px;color:#d4d4d8;">Support Tickets</div>
                <div style="padding:7px 10px;font-size:12.5px;color:#d4d4d8;">Knowledgebase</div>
                <div style="padding:7px 10px;font-size:12.5px;color:#d4d4d8;">Announcements</div>
                <div style="padding:7px 10px;font-size:12.5px;color:#d4d4d8;">Server Status</div>
                <div style="padding:7px 10px;font-size:12.5px;color:#d4d4d8;">Community / Discord</div>
                <div style="margin-top:auto;padding-top:10px;">
                    <div class="hp-wave-preview-btn" style="padding:10px 12px !important;font-size:12.5px !important;">
                        <span class="hp-wave-layer hp-wave-layer--back"></span>
                        <span class="hp-wave-layer hp-wave-layer--front"></span>
                        <span>Addon Manager</span>
                    </div>
                </div>
            </div>
            <div style="position:relative;z-index:1;padding:22px;display:flex;flex-direction:column;gap:18px;background:radial-gradient(circle at 80% 0%, rgba(var(--hp-primary-rgb), 0.14), transparent 55%);">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
                    <div>
                        <div style="font-size:19px;font-weight:700;color:#fff;">Dashboard</div>
                        <div style="font-size:13px;color:var(--hp-primary);">Manage your game servers</div>
                    </div>
                    <button type="button" style="background:var(--hp-primary);border:none;color:#fff;padding:8px 16px;border-radius:9px;font-size:12.5px;font-weight:600;">MANAGE SERVER</button>
                </div>

                <div id="hp-live-notice" style="display:none;padding:12px 14px;border-radius:11px;border:1px solid rgba(var(--hp-primary-rgb),0.45);background:rgba(var(--hp-primary-rgb),0.12);">
                    <div id="hp-live-notice-title" style="font-size:14px;font-weight:600;color:#fff;"></div>
                    <div id="hp-live-notice-body" style="font-size:13px;color:#d4d4d8;margin-top:2px;"></div>
                </div>

                <div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:14px;">
                    <div style="border-radius:12px;border:1px solid rgba(var(--hp-primary-rgb),0.55);background:linear-gradient(155deg, rgba(28,25,25,0.94), rgba(14,12,12,0.98));padding:16px;min-height:142px;display:flex;flex-direction:column;justify-content:space-between;">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:10.5px;">
                            <span style="padding:3px 8px;border-radius:99px;background:rgba(0,0,0,0.6);color:#fff;white-space:nowrap;">PAPER</span>
                            <span style="padding:3px 8px;border-radius:99px;background:rgba(34,197,94,0.18);color:#4ade80;white-space:nowrap;">● ONLINE</span>
                        </div>
                        <div>
                            <div style="font-size:16px;font-weight:700;color:#fff;">Survival SMP</div>
                            <div style="font-size:12px;color:#a1a1aa;">Minecraft 1.21.4</div>
                        </div>
                    </div>
                    <div style="border-radius:12px;border:1px solid rgba(var(--hp-primary-rgb),0.55);background:linear-gradient(155deg, rgba(28,25,25,0.94), rgba(14,12,12,0.98));padding:16px;min-height:142px;display:flex;flex-direction:column;justify-content:space-between;">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:10.5px;">
                            <span style="padding:3px 8px;border-radius:99px;background:rgba(0,0,0,0.6);color:#fff;white-space:nowrap;">PROXY</span>
                            <span style="padding:3px 8px;border-radius:99px;background:rgba(239,68,68,0.18);color:#f87171;white-space:nowrap;">● OFFLINE</span>
                        </div>
                        <div>
                            <div style="font-size:16px;font-weight:700;color:#fff;">Velocity Net</div>
                            <div style="font-size:12px;color:#a1a1aa;">Network Proxy</div>
                        </div>
                    </div>
                </div>

                <div style="margin-top:auto;display:flex;justify-content:center;padding-top:12px;">
                    <span id="hp-live-footer" style="padding:6px 14px;border-radius:9px;background:rgba(24,24,27,0.88);border:1px solid rgba(255,255,255,0.10);font-size:12.5px;">
                        <span style="color:var(--hp-primary);font-weight:600;">{{ $siteName }}&reg;</span> <strong style="color:#fff;">{{ date('Y') }}</strong>
                    </span>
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
    if (typeof PREFS.customBgOpacity !== 'number') PREFS.customBgOpacity = 65;
    if (typeof PREFS.customBgBlur !== 'number') PREFS.customBgBlur = 0;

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

    function render() {
        applyCss();
        document.querySelectorAll('[data-logo-mode]').forEach(function (el) {
            el.classList.toggle('is-selected', el.getAttribute('data-logo-mode') === PREFS.logoMode);
        });
        document.getElementById('hp-logo-url').value = PREFS.logoUrl || '';
        document.getElementById('hp-logo-light-url').value = PREFS.logoLightUrl || '';
        var pHexEl = document.getElementById('hp-primary-hex');
        if (document.activeElement !== pHexEl) pHexEl.value = PREFS.colors.primary || '#f43f5e';
        document.getElementById('hp-primary-picker').value = PREFS.colors.primary || '#f43f5e';
        var bHexEl = document.getElementById('hp-bg-hex');
        if (document.activeElement !== bHexEl) bHexEl.value = PREFS.colors.background || '#0c0a09';
        document.getElementById('hp-bg-picker').value = PREFS.colors.background || '#0c0a09';
        document.getElementById('hp-custom-bg-url').value = PREFS.customBgUrl || '';
        document.getElementById('hp-custom-bg-type').value = PREFS.customBgType || 'image';
        var bgOp = Math.max(0, Math.min(100, Number(PREFS.customBgOpacity ?? 65)));
        var bgBl = Math.max(0, Math.min(24, Number(PREFS.customBgBlur ?? 0)));
        document.getElementById('hp-bg-opacity').value = bgOp;
        document.getElementById('hp-bg-opacity-label').textContent = bgOp + '%';
        document.getElementById('hp-bg-blur').value = bgBl;
        document.getElementById('hp-bg-blur-label').textContent = bgBl + 'px';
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

        document.querySelectorAll('[data-bool]').forEach(function (b) {
            b.setAttribute('data-on', PREFS[b.getAttribute('data-bool')] ? 'true' : 'false');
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
        var previewShell = document.getElementById('hp-preview-shell');
        if (previewShell) {
            previewShell.style.backgroundColor = (PREFS.colors && /^#[0-9a-fA-F]{6}$/.test(PREFS.colors.background)) ? PREFS.colors.background : '#0c0a09';
        }
        if (bgSrc) {
            var blurStyle = bgBl > 0 ? 'filter:blur(' + bgBl + 'px);transform:scale(1.06);' : '';
            if (PREFS.customBgType === 'video') {
                bgBox.innerHTML = '<video src="' + esc(bgSrc) + '" muted loop autoplay playsinline style="width:100%;height:100%;object-fit:cover;border-radius:7px;"></video>';
            } else {
                bgBox.innerHTML = '<img src="' + esc(bgSrc) + '" alt="Custom Background" style="width:100%;height:100%;object-fit:cover;border-radius:7px;max-height:none;">';
            }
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
            bgBox.innerHTML = '<span style="color:#71717a;font-size:13px;">No custom background set</span>';
            liveBg.style.display = 'none';
            liveBg.innerHTML = '';
        }

        var brand = document.getElementById('hp-live-brand');
        var src = darkSrc || lightSrc;
        if (PREFS.logoMode === 'artwork' && src) {
            brand.innerHTML = '<img src="' + esc(src) + '" style="height:30px;max-width:140px;object-fit:contain;border-radius:6px;">';
        } else if (PREFS.logoMode === 'both' && src) {
            brand.innerHTML = '<img src="' + esc(src) + '" style="width:28px;height:28px;object-fit:cover;border-radius:6px;"><span>' + esc(SITE_NAME) + '</span>';
        } else {
            brand.textContent = SITE_NAME;
        }
        var cLabel = (PREFS.copyrightText || '').trim() || SITE_NAME;
        document.getElementById('hp-live-footer').innerHTML = '<span style="color:var(--hp-primary);font-weight:600;">' + esc(cLabel) + '&reg;</span> <strong style="color:#fff;">{{ date('Y') }}</strong>';

        var nBox = document.getElementById('hp-live-notice');
        if (PREFS.noticeEnabled && (PREFS.noticeTitle || PREFS.noticeBody)) {
            nBox.style.display = 'block';
            document.getElementById('hp-live-notice-title').textContent = PREFS.noticeTitle || 'Announcement';
            document.getElementById('hp-live-notice-body').textContent = PREFS.noticeBody || '';
            var palette = {
                info: ['rgba(var(--hp-primary-rgb),0.45)', 'rgba(var(--hp-primary-rgb),0.12)'],
                success: ['rgba(34,197,94,0.45)', 'rgba(34,197,94,0.12)'],
                warning: ['rgba(245,158,11,0.45)', 'rgba(245,158,11,0.12)'],
                danger: ['rgba(239,68,68,0.45)', 'rgba(239,68,68,0.12)']
            }[PREFS.noticeType || 'info'];
            nBox.style.borderColor = palette[0];
            nBox.style.background = palette[1];
        } else {
            nBox.style.display = 'none';
        }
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
        b.innerHTML = '<div style="font-size:15px;font-weight:700;color:#fff;">' + esc(name) + '</div><div style="font-size:12.5px;color:#a1a1aa;margin-top:3px;">Aa Bb Cc 123</div>';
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
    (function activateQueryTab() {
        try {
            var qt = new URLSearchParams(window.location.search).get('tab');
            if (qt) {
                var btn = document.querySelector('.hp-rail-btn[data-tab="' + qt.replace(/[^a-z]/gi, '') + '"]');
                if (btn) btn.click();
            }
        } catch (e) {}
    })();

    document.querySelectorAll('[data-logo-mode]').forEach(function (btn) {
        btn.onclick = function () { PREFS.logoMode = btn.getAttribute('data-logo-mode'); setDirty(true); render(); };
    });
    document.querySelectorAll('[data-bool]').forEach(function (btn) {
        btn.onclick = function () { var k = btn.getAttribute('data-bool'); PREFS[k] = !PREFS[k]; setDirty(true); render(); };
    });

    function bindInput(id, fn) {
        document.getElementById(id).addEventListener('input', function (e) { fn(e.target.value); setDirty(true); render(); });
    }
    bindInput('hp-logo-url', function (v) { PREFS.logoUrl = v; });
    bindInput('hp-logo-light-url', function (v) { PREFS.logoLightUrl = v; });
    bindInput('hp-primary-picker', function (v) { PREFS.colors.primary = v; PREFS.colors.primaryHover = v; });
    bindInput('hp-primary-hex', function (v) { if (/^#[0-9a-fA-F]{6}$/.test(v)) { PREFS.colors.primary = v.toLowerCase(); PREFS.colors.primaryHover = v.toLowerCase(); } });
    document.getElementById('hp-primary-hex').addEventListener('blur', render);
    bindInput('hp-bg-picker', function (v) { PREFS.colors.background = v; });
    bindInput('hp-bg-hex', function (v) { if (/^#[0-9a-fA-F]{6}$/.test(v)) { PREFS.colors.background = v.toLowerCase(); } });
    document.getElementById('hp-bg-hex').addEventListener('blur', render);
    bindInput('hp-custom-bg-url', function (v) { PREFS.customBgUrl = v; });
    bindInput('hp-bg-opacity', function (v) { PREFS.customBgOpacity = Number(v); });
    bindInput('hp-bg-blur', function (v) { PREFS.customBgBlur = Number(v); });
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
    document.getElementById('hp-custom-bg-type').addEventListener('change', function (e) { PREFS.customBgType = e.target.value; setDirty(true); render(); });
    document.getElementById('hp-notice-type').addEventListener('change', function (e) { PREFS.noticeType = e.target.value; setDirty(true); render(); });

    function setupUpload(btnId, fileId, clearId, key) {
        var inp = document.getElementById(fileId);
        document.getElementById(btnId).onclick = function () { inp.click(); };
        document.getElementById(clearId).onclick = function () { PREFS[key] = ''; setDirty(true); render(); };
        inp.onchange = function () {
            if (!inp.files || !inp.files[0]) return;
            var fd = new FormData();
            fd.append('file', inp.files[0]);
            inp.value = '';
            document.getElementById('hp-status-msg').textContent = 'Uploading logo...';
            fetch(@json(route('admin.theme.upload')), {
                method: 'POST',
                headers: { 'X-CSRF-TOKEN': CSRF, 'Accept': 'application/json' },
                body: fd
            }).then(function (r) {
                return r.json().catch(function () { return {}; }).then(function (data) {
                    if (!r.ok) throw new Error((data && data.message) || ('Upload failed (HTTP ' + r.status + ').'));
                    return data;
                });
            }).then(function (data) {
                if (data && data.url) {
                    PREFS[key] = data.url;
                    setDirty(true);
                    render();
                    document.getElementById('hp-status-msg').textContent = 'Uploaded! Click Save changes to apply panel-wide.';
                } else {
                    document.getElementById('hp-status-msg').textContent = 'Upload failed.';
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
            var fd = new FormData();
            fd.append('file', inp.files[0]);
            inp.value = '';
            document.getElementById('hp-status-msg').textContent = 'Uploading background...';
            fetch(@json(route('admin.theme.uploadBg')), {
                method: 'POST',
                headers: { 'X-CSRF-TOKEN': CSRF, 'Accept': 'application/json' },
                body: fd
            }).then(function (r) {
                return r.json().catch(function () { return {}; }).then(function (data) {
                    if (!r.ok) throw new Error((data && data.message) || ('Upload failed (HTTP ' + r.status + ').'));
                    return data;
                });
            }).then(function (data) {
                if (data && data.url) {
                    PREFS.customBgUrl = data.url;
                    PREFS.customBgType = data.type === 'video' ? 'video' : 'image';
                    PREFS.showCustomBg = true;
                    setDirty(true);
                    render();
                    document.getElementById('hp-status-msg').textContent = 'Background uploaded! Click Save changes to apply panel-wide.';
                } else {
                    document.getElementById('hp-status-msg').textContent = 'Upload failed.';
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
                try { localStorage.setItem('hyper-v1-prefs', JSON.stringify(PREFS)); } catch (e) {}
                setDirty(false);
                render();
                document.getElementById('hp-status-msg').textContent = msgOk;
            }
        }).catch(function (err) {
            document.getElementById('hp-status-msg').textContent = (err && err.message) || 'Save failed.';
        });
    }

    document.getElementById('hp-save-btn').onclick = function () { persist({ prefs: PREFS }, 'Saved to server database — all users now see these settings.'); };
    document.getElementById('hp-reset-btn').onclick = function () { persist({ reset: true }, 'Reset to Hyper V1 defaults.'); };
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
