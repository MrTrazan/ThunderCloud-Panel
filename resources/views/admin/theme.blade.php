@extends('layouts.admin')

@section('title')
    Admin Theme Studio
@endsection

@section('content-header')
    <h1 style="font-size:26px;font-weight:700;">Admin Theme <small style="font-size:14.5px;">Full Hyper V1 theme studio, layout, auth, server, email &amp; SEO settings.</small></h1>
    <ol class="breadcrumb" style="font-size:13px;">
        <li><a href="{{ route('admin.index') }}">Admin</a></li>
        <li class="active">Admin Theme</li>
    </ol>
@endsection

@section('content')
<style>
    .hp-studio-wrap {
        display: grid;
        gap: 18px;
        min-width: 0;
    }
    .hp-studio {
        display: grid;
        grid-template-columns: 196px minmax(360px, 1fr);
        background: #0d0d0f;
        border: 1px solid rgba(255, 255, 255, 0.09);
        border-radius: 16px;
        overflow: hidden;
        min-height: 580px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.52);
        min-width: 0;
    }
    @media (min-width: 1580px) {
        .hp-studio-wrap {
            grid-template-columns: minmax(610px, 650px) minmax(560px, 1fr);
            align-items: start;
        }
    }
    @media (max-width: 780px) {
        .hp-studio {
            grid-template-columns: 1fr;
        }
        .hp-studio-rail {
            flex-direction: row !important;
            flex-wrap: wrap;
            border-right: none !important;
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
            padding: 10px !important;
            gap: 5px !important;
        }
        .hp-rail-btn {
            width: auto !important;
            height: 36px !important;
            padding: 0 11px !important;
            font-size: 12.5px !important;
        }
        .hp-rail-spacer { display: none !important; }
    }
    .hp-studio-rail {
        background: #0a0a0c;
        border-right: 1px solid rgba(255, 255, 255, 0.08);
        padding: 12px 10px;
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
    }
    .hp-rail-btn {
        width: 100%;
        height: 40px;
        padding: 0 12px;
        border-radius: 9px;
        border: 1px solid transparent;
        background: transparent;
        color: #b4b4bc;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        cursor: pointer;
        font-size: 13.5px;
        font-weight: 500;
        text-align: left;
        transition: background-color .14s, color .14s, border-color .14s;
        text-decoration: none !important;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .hp-rail-btn i { width: 17px; text-align: center; font-size: 14.5px; flex-shrink: 0; }
    .hp-rail-btn:hover { background: rgba(255, 255, 255, 0.06); color: #fff; }
    .hp-rail-btn.is-active {
        background: rgba(var(--hp-primary-rgb), 0.16);
        border-color: rgba(var(--hp-primary-rgb), 0.42);
        color: #fff;
    }
    .hp-rail-btn.is-active i { color: var(--hp-primary); }
    .hp-rail-btn--brand {
        background: rgba(var(--hp-primary-rgb), 0.14);
        border: 1px solid rgba(var(--hp-primary-rgb), 0.35);
        color: var(--hp-primary);
        font-weight: 700;
        margin-bottom: 6px;
    }
    .hp-rail-btn--brand i { color: var(--hp-primary); }
    .hp-rail-spacer { flex: 1; min-height: 12px; }
    .hp-studio-pane {
        display: flex;
        flex-direction: column;
        min-width: 0;
        background: #101012;
    }
    .hp-studio-scroll {
        flex: 1;
        padding: 22px 24px;
        overflow-y: auto;
        max-height: 610px;
        min-width: 0;
    }
    .hp-sec-head {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 16px;
    }
    .hp-sec-head span {
        font-size: 11.5px;
        font-weight: 700;
        letter-spacing: 0.11em;
        color: var(--hp-primary);
        text-transform: uppercase;
        white-space: nowrap;
    }
    .hp-sec-head i { flex: 1; height: 1px; background: rgba(255, 255, 255, 0.09); }
    .hp-field-title { font-size: 14px; font-weight: 600; color: #fff; margin: 0 0 3px; }
    .hp-field-sub { font-size: 12.5px; color: #a1a1aa; margin: 0 0 10px; line-height: 1.45; }
    .hp-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .hp-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
    @media (max-width: 560px) {
        .hp-grid-2, .hp-grid-3 { grid-template-columns: 1fr; }
    }
    .hp-info-card {
        padding: 15px 16px;
        border-radius: 12px;
        background: #151518;
        border: 1px solid rgba(255, 255, 255, 0.08);
        display: grid;
        gap: 5px;
    }
    .hp-mode-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-bottom: 18px; }
    .hp-mode-card {
        background: #151518;
        border: 1px solid rgba(255, 255, 255, 0.09);
        border-radius: 11px;
        padding: 10px;
        text-align: center;
        cursor: pointer;
        display: grid;
        gap: 8px;
        transition: border-color .14s;
        color: #f4f4f5;
    }
    .hp-mode-card:hover { border-color: rgba(255, 255, 255, 0.24); }
    .hp-mode-card.is-selected {
        border-color: rgba(var(--hp-primary-rgb), 0.85);
        background: rgba(var(--hp-primary-rgb), 0.08);
        box-shadow: 0 0 0 1px rgba(var(--hp-primary-rgb), 0.35);
    }
    .hp-mode-box {
        height: 56px;
        border-radius: 7px;
        background: #070708;
        border: 1px solid rgba(255, 255, 255, 0.06);
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
    }
    .hp-art-box {
        height: 86px;
        border-radius: 10px;
        background: #151518;
        border: 1px dashed rgba(255, 255, 255, 0.14);
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        padding: 8px;
        margin-bottom: 10px;
    }
    .hp-art-box img, .hp-art-box video { max-height: 100%; max-width: 100%; border-radius: 6px; object-fit: contain; }
    .hp-input-row { display: flex; gap: 8px; align-items: center; margin-bottom: 15px; min-width: 0; }
    .hp-adm-input {
        flex: 1;
        min-width: 0;
        width: 100%;
        height: 40px;
        padding: 0 12px;
        background: #09090b !important;
        border: 1px solid rgba(255, 255, 255, 0.12) !important;
        border-radius: 9px !important;
        color: #f4f4f5 !important;
        font-size: 13.5px !important;
    }
    textarea.hp-adm-input {
        height: auto;
        min-height: 88px;
        padding: 10px 12px;
        resize: vertical;
        font-size: 13px !important;
    }
    .hp-adm-sqbtn {
        width: 40px;
        height: 40px;
        border-radius: 9px;
        background: #18181b;
        border: 1px solid rgba(255, 255, 255, 0.12);
        color: #e4e4e7;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        font-size: 14px;
    }
    .hp-adm-sqbtn:hover { background: #232327; color: #fff; }
    .hp-swatches { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; margin-bottom: 16px; }
    .hp-swatch-btn {
        width: 100%;
        aspect-ratio: 1 / 1;
        max-height: 44px;
        border-radius: 9px;
        border: 2px solid transparent;
        cursor: pointer;
    }
    .hp-swatch-btn.is-selected { border-color: #fff; box-shadow: 0 0 0 2px rgba(var(--hp-primary-rgb), 0.85); }
    .hp-bg-preset-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-bottom: 14px; }
    .hp-bg-preset-btn {
        padding: 8px 10px;
        border-radius: 9px;
        border: 1px solid rgba(255, 255, 255, 0.11);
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
    .hp-bg-swatch-dot { width: 16px; height: 16px; border-radius: 4px; border: 1px solid rgba(255, 255, 255, 0.25); flex-shrink: 0; }
    .hp-font-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; margin-bottom: 16px; }
    .hp-font-card {
        padding: 11px 13px;
        border-radius: 10px;
        background: #151518;
        border: 1px solid rgba(255, 255, 255, 0.09);
        text-align: left;
        cursor: pointer;
    }
    .hp-font-card.is-selected {
        border-color: rgba(var(--hp-primary-rgb), 0.85);
        background: rgba(var(--hp-primary-rgb), 0.12);
    }
    .hp-toggle-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 11px 14px;
        border-radius: 10px;
        background: #151518;
        border: 1px solid rgba(255, 255, 255, 0.07);
        margin-bottom: 9px;
    }
    .hp-switch {
        position: relative;
        width: 44px;
        height: 24px;
        border-radius: 9999px;
        padding: 3px;
        border: 1px solid rgba(var(--hp-primary-rgb), 0.55);
        background: #1a1818;
        cursor: pointer;
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
        transition: background-color .14s, border-color .14s;
    }
    .hp-switch[data-on='true'] { background: var(--hp-primary); border-color: var(--hp-primary); }
    .hp-switch-thumb { width: 16px; height: 16px; border-radius: 9999px; background: #fff; transition: transform .14s ease; }
    .hp-switch[data-on='true'] .hp-switch-thumb { transform: translateX(20px); }
    .hp-range {
        -webkit-appearance: none;
        appearance: none;
        width: 100%;
        height: 6px;
        border-radius: 9999px;
        background: #27272a;
        outline: none;
        cursor: pointer;
        margin: 6px 0 15px;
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
    .hp-studio-footer {
        display: flex;
        gap: 9px;
        padding: 12px 14px;
        background: #0a0a0c;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
        align-items: center;
    }
    .hp-save-bar-btn {
        flex: 1;
        height: 40px;
        border-radius: 9px;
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
    .hp-color-mini {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 7px 10px;
        border-radius: 9px;
        background: #151518;
        border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .hp-color-mini input[type="color"] {
        width: 30px;
        height: 30px;
        border: none;
        background: transparent;
        cursor: pointer;
        flex-shrink: 0;
        padding: 0;
    }
    .hp-color-mini input[type="text"] {
        flex: 1;
        min-width: 0;
        background: transparent;
        border: none;
        color: #f4f4f5;
        font-family: monospace;
        font-size: 12.5px;
        outline: none;
    }

    /* Revamped Spacious Live Panel Preview Stage */
    .hp-preview-card {
        background: #0d0d0f;
        border: 1px solid rgba(255, 255, 255, 0.09);
        border-radius: 16px;
        padding: 18px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        min-width: 0;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.52);
    }
    .hp-pv-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
    }
    .hp-pv-tabs {
        display: inline-flex;
        gap: 4px;
        padding: 4px;
        border-radius: 9px;
        background: #151518;
        border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .hp-pv-tab {
        padding: 5px 12px;
        border-radius: 6px;
        border: none;
        background: transparent;
        color: #a1a1aa;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
    }
    .hp-pv-tab.is-active { background: var(--hp-primary); color: #fff; }
    .hp-pv-browser {
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 14px;
        overflow: hidden;
        background: var(--hp-bg, #0c0a09);
        min-width: 0;
    }
    .hp-pv-chrome {
        height: 36px;
        background: #141417;
        border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        padding: 0 12px;
        display: flex;
        align-items: center;
        gap: 10px;
    }
    .hp-pv-dots { display: inline-flex; gap: 6px; flex-shrink: 0; }
    .hp-pv-dots span { width: 10px; height: 10px; border-radius: 99px; display: inline-block; }
    .hp-pv-url {
        flex: 1;
        min-width: 0;
        height: 22px;
        border-radius: 6px;
        background: #0a0a0c;
        border: 1px solid rgba(255, 255, 255, 0.06);
        color: #a1a1aa;
        font-size: 11px;
        display: flex;
        align-items: center;
        padding: 0 10px;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        font-family: monospace;
    }
    .hp-pv-stage {
        position: relative;
        min-height: 410px;
        overflow: hidden;
        background: var(--hp-bg, #0c0a09);
        display: flex;
        flex-direction: column;
    }
    .hp-pv-bg-media {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        pointer-events: none;
        z-index: 0;
    }
    .hp-pv-aurora {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 0;
        background:
            radial-gradient(ellipse 65% 45% at 20% 0%, rgba(var(--hp-primary-rgb), 0.34), transparent 70%),
            radial-gradient(ellipse 55% 42% at 88% 100%, rgba(var(--hp-primary-rgb), 0.24), transparent 72%);
    }
    .hp-pv-stars {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 0;
        background-image:
            radial-gradient(1.5px 1.5px at 14% 22%, rgba(255,255,255,0.65), transparent),
            radial-gradient(1.2px 1.2px at 42% 16%, rgba(255,255,255,0.5), transparent),
            radial-gradient(1.5px 1.5px at 78% 28%, rgba(255,255,255,0.6), transparent),
            radial-gradient(1px 1px at 66% 52%, rgba(255,255,255,0.45), transparent),
            radial-gradient(1.4px 1.4px at 28% 72%, rgba(255,255,255,0.55), transparent),
            radial-gradient(1.2px 1.2px at 86% 68%, rgba(255,255,255,0.48), transparent);
    }
    .hp-pv-globe {
        position: absolute;
        left: 50%;
        bottom: -95px;
        transform: translateX(-50%);
        width: 340px;
        height: 180px;
        border-radius: 50%;
        pointer-events: none;
        z-index: 0;
        background-image: radial-gradient(rgba(var(--hp-primary-rgb), 0.55) 1.2px, transparent 1.2px);
        background-size: 9px 9px;
        opacity: 0.45;
        mask-image: radial-gradient(ellipse at center, #000 35%, transparent 72%);
        -webkit-mask-image: radial-gradient(ellipse at center, #000 35%, transparent 72%);
    }
    .hp-pv-shell {
        position: relative;
        z-index: 1;
        display: flex;
        flex: 1;
        min-width: 0;
        min-height: 410px;
    }
    .hp-pv-shell.is-topbar { flex-direction: column; }
    .hp-pv-sidebar {
        width: 162px;
        flex-shrink: 0;
        background: rgba(14, 13, 14, 0.92);
        border-right: 1px solid rgba(255, 255, 255, 0.08);
        padding: 13px 10px;
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
    }
    .hp-pv-shell.is-topbar .hp-pv-sidebar {
        width: 100%;
        flex-direction: row;
        align-items: center;
        border-right: none;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        padding: 10px 14px;
        gap: 10px;
        overflow-x: auto;
    }
    .hp-pv-nav-item {
        padding: 6px 9px;
        border-radius: 7px;
        font-size: 11.5px;
        color: #c4c4cc;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .hp-pv-nav-item.is-active {
        background: rgba(var(--hp-primary-rgb), 0.16);
        color: var(--hp-primary);
        font-weight: 600;
    }
    .hp-pv-main {
        flex: 1;
        min-width: 0;
        padding: 18px 20px;
        display: flex;
        flex-direction: column;
        gap: 14px;
    }
    .hp-pv-cards {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        min-width: 0;
    }
    .hp-pv-cards.is-list { grid-template-columns: 1fr; }
    .hp-pv-srv {
        min-width: 0;
        overflow: hidden;
        padding: 14px;
        border-radius: var(--hp-pv-radius, 12px);
        border: 1px solid rgba(var(--hp-primary-rgb), 0.55);
        background: linear-gradient(155deg, rgba(24, 22, 24, var(--hp-pv-alpha, 0.92)), rgba(12, 11, 12, var(--hp-pv-alpha, 0.95)));
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 14px;
    }
    .hp-pv-cards.is-list .hp-pv-srv {
        flex-direction: row;
        align-items: center;
        gap: 12px;
    }
    .hp-pv-pill-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        flex-wrap: wrap;
    }
    .hp-pv-badge {
        padding: 3px 8px;
        border-radius: 99px;
        font-size: 10px;
        font-weight: 700;
        white-space: nowrap;
        flex-shrink: 0;
    }
    .hp-pv-embed {
        border-radius: 10px;
        border-left: 4px solid var(--hp-primary);
        background: #141418;
        padding: 13px 15px;
        display: grid;
        gap: 5px;
        margin-top: 10px;
    }
    @media (max-width: 580px) {
        .hp-pv-shell { flex-direction: column; }
        .hp-pv-sidebar { width: 100%; border-right: none; border-bottom: 1px solid rgba(255, 255, 255, 0.08); flex-direction: row; align-items: center; overflow-x: auto; }
        .hp-pv-cards { grid-template-columns: 1fr; }
    }
</style>

<div id="hp-admin-theme-app" class="hp-studio-wrap">
    {{-- LEFT: STUDIO RAIL + CONTROLS --}}
    <div class="hp-studio">
        <nav class="hp-studio-rail">
            <button type="button" class="hp-rail-btn hp-rail-btn--brand is-active" data-tab="info"><i class="fa fa-info-circle"></i><span>Hyper Info</span></button>
            <button type="button" class="hp-rail-btn" data-tab="general"><i class="fa fa-cog"></i><span>General</span></button>
            <button type="button" class="hp-rail-btn" data-tab="theme"><i class="fa fa-paint-brush"></i><span>Theme</span></button>
            <button type="button" class="hp-rail-btn" data-tab="media"><i class="fa fa-picture-o"></i><span>Media</span></button>
            <button type="button" class="hp-rail-btn" data-tab="auth"><i class="fa fa-key"></i><span>Auth</span></button>
            <button type="button" class="hp-rail-btn" data-tab="layout"><i class="fa fa-th-large"></i><span>Layout</span></button>
            <button type="button" class="hp-rail-btn" data-tab="styling"><i class="fa fa-magic"></i><span>Styling</span></button>
            <button type="button" class="hp-rail-btn" data-tab="permissions"><i class="fa fa-users"></i><span>Permissions</span></button>
            <button type="button" class="hp-rail-btn" data-tab="server"><i class="fa fa-server"></i><span>Server</span></button>
            <button type="button" class="hp-rail-btn" data-tab="announce"><i class="fa fa-bullhorn"></i><span>Announce</span></button>
            <button type="button" class="hp-rail-btn" data-tab="email"><i class="fa fa-envelope-o"></i><span>Email</span></button>
            <button type="button" class="hp-rail-btn" data-tab="seo"><i class="fa fa-globe"></i><span>SEO</span></button>

            <div class="hp-rail-spacer"></div>
            <a href="{{ route('admin.addons') }}" class="hp-rail-btn hp-wave-preview-btn" style="padding:0 12px !important;font-size:13px !important;">
                <span class="hp-wave-layer hp-wave-layer--back"></span>
                <span class="hp-wave-layer hp-wave-layer--front"></span>
                <i class="fa fa-cube" style="color:#fff;"></i><span>Addon Manager</span>
            </a>
            <a href="{{ route('index') }}" class="hp-rail-btn"><i class="fa fa-external-link"></i><span>Dashboard</span></a>
        </nav>

        <div class="hp-studio-pane">
            <div class="hp-studio-scroll">
                {{-- 1. HYPER INFO --}}
                <div class="hp-tab-panel" data-panel="info">
                    <div class="hp-sec-head"><span>Hyper V1 Studio</span><i></i></div>
                    <p class="hp-field-sub">Control every visual, layout, auth, server, addon, notice, email, and SEO option in one place. All edits preview live — press <strong>Save changes</strong> to publish database-wide.</p>
                    <div class="hp-grid-2" style="margin-bottom:16px;">
                        <div class="hp-info-card">
                            <span style="font-size:11px;color:#a1a1aa;text-transform:uppercase;letter-spacing:.08em;">Panel Name</span>
                            <strong style="font-size:15.5px;color:#fff;">{{ $siteName }}</strong>
                        </div>
                        <div class="hp-info-card">
                            <span style="font-size:11px;color:#a1a1aa;text-transform:uppercase;letter-spacing:.08em;">Active Accent</span>
                            <strong id="hp-info-color" style="font-size:15.5px;color:var(--hp-primary);font-family:monospace;">#f43f5e</strong>
                        </div>
                        <div class="hp-info-card">
                            <span style="font-size:11px;color:#a1a1aa;text-transform:uppercase;letter-spacing:.08em;">Typography</span>
                            <strong id="hp-info-font" style="font-size:15.5px;color:#fff;">Poppins</strong>
                        </div>
                        <div class="hp-info-card">
                            <span style="font-size:11px;color:#a1a1aa;text-transform:uppercase;letter-spacing:.08em;">Layout Mode</span>
                            <strong id="hp-info-layout" style="font-size:15.5px;color:#fff;">Grid &bull; Sidebar</strong>
                        </div>
                    </div>
                    <div class="hp-grid-2">
                        <a href="{{ route('admin.addons') }}" class="btn btn-primary" style="font-weight:600;padding:10px 14px;border-radius:9px;"><i class="fa fa-cube"></i> Open Addon Manager</a>
                        <a href="{{ route('admin.update') }}" class="btn btn-default" style="font-weight:600;padding:10px 14px;border-radius:9px;"><i class="fa fa-cloud-download"></i> Check PANEL-UPDATE</a>
                        <a href="{{ route('admin.servers.new') }}" class="btn btn-default" style="font-weight:600;padding:10px 14px;border-radius:9px;"><i class="fa fa-plus"></i> Create Server</a>
                        <a href="{{ route('admin.settings') }}" class="btn btn-default" style="font-weight:600;padding:10px 14px;border-radius:9px;"><i class="fa fa-wrench"></i> Core Settings</a>
                    </div>
                </div>

                {{-- 2. GENERAL (Brand, Logo, Favicon, Links, Copyright) --}}
                <div class="hp-tab-panel" data-panel="general" style="display:none;">
                    <div class="hp-sec-head"><span>General &amp; Brand</span><i></i></div>

                    <p class="hp-field-title">Logo Mode</p>
                    <p class="hp-field-sub">Choose what the sidebar shows at the top of the panel.</p>
                    <div class="hp-mode-grid">
                        <button type="button" class="hp-mode-card" data-logo-mode="artwork">
                            <div class="hp-mode-box"><span style="width:24px;height:24px;border-radius:6px;background:#fff;display:inline-block;"></span></div>
                            <span style="font-size:12.5px;font-weight:500;">Artwork only</span>
                        </button>
                        <button type="button" class="hp-mode-card" data-logo-mode="text">
                            <div class="hp-mode-box"><span style="display:grid;gap:4px;"><span style="width:42px;height:5px;border-radius:99px;background:#71717a;display:block;"></span><span style="width:26px;height:4px;border-radius:99px;background:#52525b;display:block;"></span></span></div>
                            <span style="font-size:12.5px;font-weight:500;">Text only</span>
                        </button>
                        <button type="button" class="hp-mode-card" data-logo-mode="both">
                            <div class="hp-mode-box"><span style="width:20px;height:20px;border-radius:5px;background:#fff;display:inline-block;"></span><span style="display:grid;gap:4px;"><span style="width:32px;height:4px;border-radius:99px;background:#71717a;display:block;"></span><span style="width:20px;height:4px;border-radius:99px;background:#52525b;display:block;"></span></span></div>
                            <span style="font-size:12.5px;font-weight:500;">Both</span>
                        </button>
                    </div>

                    <p class="hp-field-title">Artwork (Dark Theme)</p>
                    <div class="hp-art-box" id="hp-preview-dark-logo"><span style="color:#71717a;font-size:12.5px;">No artwork set</span></div>
                    <div class="hp-input-row">
                        <input type="text" id="hp-logo-url" class="hp-adm-input" placeholder="/themes/thundercloud/uploads/logo.gif or https://...">
                        <input type="file" id="hp-logo-file" accept="image/*" style="display:none">
                        <button type="button" class="hp-adm-sqbtn" id="hp-logo-upload" title="Upload Logo"><i class="fa fa-upload"></i></button>
                        <button type="button" class="hp-adm-sqbtn" id="hp-logo-clear" title="Clear"><i class="fa fa-trash"></i></button>
                    </div>

                    <p class="hp-field-title">Artwork (Light Theme Optional)</p>
                    <div class="hp-art-box" id="hp-preview-light-logo"><span style="color:#71717a;font-size:12.5px;">No artwork set</span></div>
                    <div class="hp-input-row">
                        <input type="text" id="hp-logo-light-url" class="hp-adm-input" placeholder="/themes/thundercloud/uploads/logo-light.png">
                        <input type="file" id="hp-logo-light-file" accept="image/*" style="display:none">
                        <button type="button" class="hp-adm-sqbtn" id="hp-logo-light-upload" title="Upload"><i class="fa fa-upload"></i></button>
                        <button type="button" class="hp-adm-sqbtn" id="hp-logo-light-clear" title="Clear"><i class="fa fa-trash"></i></button>
                    </div>

                    <p class="hp-field-title">Custom Favicon URL</p>
                    <div class="hp-input-row">
                        <input type="text" id="hp-favicon-url" class="hp-adm-input" placeholder="/themes/thundercloud/uploads/favicon.png or https://...">
                        <input type="file" id="hp-favicon-file" accept="image/png,image/x-icon,image/webp,image/gif" style="display:none">
                        <button type="button" class="hp-adm-sqbtn" id="hp-favicon-upload" title="Upload Favicon"><i class="fa fa-upload"></i></button>
                        <button type="button" class="hp-adm-sqbtn" id="hp-favicon-clear" title="Clear"><i class="fa fa-trash"></i></button>
                    </div>

                    <p class="hp-field-title">Footer Copyright Name</p>
                    <div class="hp-input-row"><input type="text" id="hp-copyright" class="hp-adm-input" placeholder="{{ $siteName }}"></div>

                    <div class="hp-sec-head" style="margin-top:8px;"><span>Sidebar Links</span><i></i></div>
                    <div class="hp-grid-2">
                        <div><p class="hp-field-title">Order Servers</p><div class="hp-input-row"><input type="text" id="hp-order-url" class="hp-adm-input" placeholder="https://store..."></div></div>
                        <div><p class="hp-field-title">Billing &amp; Payments</p><div class="hp-input-row"><input type="text" id="hp-billing-url" class="hp-adm-input" placeholder="https://billing..."></div></div>
                        <div><p class="hp-field-title">Support Tickets</p><div class="hp-input-row"><input type="text" id="hp-support-url" class="hp-adm-input" placeholder="https://support..."></div></div>
                        <div><p class="hp-field-title">Knowledgebase</p><div class="hp-input-row"><input type="text" id="hp-kb-url" class="hp-adm-input" placeholder="https://docs..."></div></div>
                        <div><p class="hp-field-title">Announcements</p><div class="hp-input-row"><input type="text" id="hp-announcements-url" class="hp-adm-input" placeholder="https://news..."></div></div>
                        <div><p class="hp-field-title">Server Status</p><div class="hp-input-row"><input type="text" id="hp-status-url" class="hp-adm-input" placeholder="https://status..."></div></div>
                    </div>
                    <p class="hp-field-title">Community / Discord URL</p>
                    <div class="hp-input-row"><input type="text" id="hp-discord-url" class="hp-adm-input" placeholder="https://discord.gg/..."></div>
                </div>

                {{-- 3. THEME (Colors & Presets) --}}
                <div class="hp-tab-panel" data-panel="theme" style="display:none;">
                    <div class="hp-sec-head"><span>Color Presets</span><i></i></div>
                    <p class="hp-field-sub">17 Hyper presets — accent buttons, aurora, globe, scrollbar, and liquid wave nav update together.</p>
                    <div class="hp-swatches" id="hp-swatch-grid"></div>

                    <div class="hp-grid-2" style="margin-bottom:14px;">
                        <div>
                            <p class="hp-field-title">Primary Color</p>
                            <div class="hp-color-mini">
                                <input type="color" id="hp-primary-picker">
                                <input type="text" id="hp-primary-hex" placeholder="#f43f5e">
                            </div>
                        </div>
                        <div>
                            <p class="hp-field-title">Canvas Background</p>
                            <div class="hp-color-mini">
                                <input type="color" id="hp-bg-picker">
                                <input type="text" id="hp-bg-hex" placeholder="#0c0a09">
                            </div>
                        </div>
                        <div>
                            <p class="hp-field-title">Primary Text</p>
                            <div class="hp-color-mini">
                                <input type="color" id="hp-text-picker">
                                <input type="text" id="hp-text-hex" placeholder="#ffffff">
                            </div>
                        </div>
                        <div>
                            <p class="hp-field-title">Muted Text</p>
                            <div class="hp-color-mini">
                                <input type="color" id="hp-muted-picker">
                                <input type="text" id="hp-muted-hex" placeholder="#a1a1aa">
                            </div>
                        </div>
                        <div>
                            <p class="hp-field-title">Accent Surface</p>
                            <div class="hp-color-mini">
                                <input type="color" id="hp-accent-picker">
                                <input type="text" id="hp-accent-hex" placeholder="#292524">
                            </div>
                        </div>
                        <div>
                            <p class="hp-field-title">Destructive / Danger</p>
                            <div class="hp-color-mini">
                                <input type="color" id="hp-danger-picker">
                                <input type="text" id="hp-danger-hex" placeholder="#7f1d1d">
                            </div>
                        </div>
                    </div>

                    <p class="hp-field-title">Dark Surface Presets</p>
                    <div class="hp-bg-preset-grid" id="hp-bg-preset-grid"></div>

                    <div class="hp-toggle-row">
                        <div><div class="hp-field-title">Enforce Theme Panel-Wide</div><div class="hp-field-sub" style="margin:0;">Always override local user colors with this admin theme.</div></div>
                        <button type="button" class="hp-switch" data-bool="enforceTheme"><span class="hp-switch-thumb"></span></button>
                    </div>
                </div>

                {{-- 4. MEDIA (Wallpapers & Effects) --}}
                <div class="hp-tab-panel" data-panel="media" style="display:none;">
                    <div class="hp-sec-head"><span>Wallpaper &amp; Effects</span><i></i></div>

                    <div class="hp-toggle-row">
                        <div><div class="hp-field-title">Custom Background Wallpaper</div><div class="hp-field-sub" style="margin:0;">Image, GIF, or looping MP4/WebM behind the panel.</div></div>
                        <button type="button" class="hp-switch" data-bool="showCustomBg"><span class="hp-switch-thumb"></span></button>
                    </div>
                    <div class="hp-art-box" id="hp-preview-bg-box" style="height:112px;margin-top:10px;"><span style="color:#71717a;font-size:12.5px;">No custom background set</span></div>
                    <div class="hp-input-row" style="margin-bottom:10px;">
                        <input type="text" id="hp-custom-bg-url" class="hp-adm-input" placeholder="/themes/thundercloud/uploads/bg.jpg or https://...">
                        <input type="file" id="hp-bg-file" accept="image/*,video/mp4,video/webm" style="display:none">
                        <button type="button" class="hp-adm-sqbtn" id="hp-bg-upload" title="Upload Background"><i class="fa fa-upload"></i></button>
                        <button type="button" class="hp-adm-sqbtn" id="hp-bg-clear" title="Clear"><i class="fa fa-trash"></i></button>
                    </div>
                    <div class="hp-input-row">
                        <select id="hp-custom-bg-type" class="hp-adm-input">
                            <option value="image">Image / GIF</option>
                            <option value="video">Video (MP4 / WebM)</option>
                        </select>
                    </div>

                    <div style="display:flex;justify-content:space-between;"><span class="hp-field-title">Wallpaper Opacity</span><span id="hp-bg-opacity-label" style="color:var(--hp-primary);font-weight:600;font-size:13px;">65%</span></div>
                    <input type="range" min="0" max="100" step="1" id="hp-bg-opacity" class="hp-range">

                    <div style="display:flex;justify-content:space-between;"><span class="hp-field-title">Wallpaper Blur</span><span id="hp-bg-blur-label" style="color:var(--hp-primary);font-weight:600;font-size:13px;">0px</span></div>
                    <input type="range" min="0" max="24" step="1" id="hp-bg-blur" class="hp-range">

                    <p class="hp-field-title">Login Screen Background Override (Optional)</p>
                    <div class="hp-input-row"><input type="text" id="hp-login-bg-url" class="hp-adm-input" placeholder="Leave blank to reuse panel wallpaper"></div>

                    <div class="hp-sec-head" style="margin-top:6px;"><span>Ambient Effects</span><i></i></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Aurora Effect</div><div class="hp-field-sub" style="margin:0;">Theme-colored top aurora ribbons</div></div><button type="button" class="hp-switch" data-bool="showEffect"><span class="hp-switch-thumb"></span></button></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Animate Aurora</div><div class="hp-field-sub" style="margin:0;">Smooth drifting aurora motion</div></div><button type="button" class="hp-switch" data-bool="animateEffect"><span class="hp-switch-thumb"></span></button></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Twinkling Stars</div><div class="hp-field-sub" style="margin:0;">Floating starfield background layer</div></div><button type="button" class="hp-switch" data-bool="showStars"><span class="hp-switch-thumb"></span></button></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">3D Dotted Globe</div><div class="hp-field-sub" style="margin:0;">Bottom-center rotating earth hemisphere</div></div><button type="button" class="hp-switch" data-bool="showGlobe"><span class="hp-switch-thumb"></span></button></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Animate Globe</div><div class="hp-field-sub" style="margin:0;">Continuous globe rotation</div></div><button type="button" class="hp-switch" data-bool="animateGlobe"><span class="hp-switch-thumb"></span></button></div>
                </div>

                {{-- 5. AUTH (Login Page Designer) --}}
                <div class="hp-tab-panel" data-panel="auth" style="display:none;">
                    <div class="hp-sec-head"><span>Login Page Designer</span><i></i></div>
                    <p class="hp-field-title">Card Alignment</p>
                    <div class="hp-input-row">
                        <select id="hp-auth-align" class="hp-adm-input">
                            <option value="center">Center</option>
                            <option value="left">Left</option>
                            <option value="right">Right</option>
                        </select>
                    </div>
                    <p class="hp-field-title">Login Card Heading</p>
                    <div class="hp-input-row"><input type="text" id="hp-auth-title" class="hp-adm-input" placeholder="Login"></div>
                    <p class="hp-field-title">Login Card Subtitle</p>
                    <div class="hp-input-row"><input type="text" id="hp-auth-subtitle" class="hp-adm-input" placeholder="Sign in to your account"></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Show Discord Button</div><div class="hp-field-sub" style="margin:0;">Display Discord link button on login topbar</div></div><button type="button" class="hp-switch" data-bool="authShowDiscord"><span class="hp-switch-thumb"></span></button></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Show Billing Icon</div><div class="hp-field-sub" style="margin:0;">Display billing card icon on login topbar</div></div><button type="button" class="hp-switch" data-bool="authShowBilling"><span class="hp-switch-thumb"></span></button></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Allow Account Registration</div><div class="hp-field-sub" style="margin:0;">Shows Register button &amp; enables /auth/register</div></div><button type="button" class="hp-switch" data-addon="allowUserRegistration"><span class="hp-switch-thumb"></span></button></div>
                </div>

                {{-- 6. LAYOUT --}}
                <div class="hp-tab-panel" data-panel="layout" style="display:none;">
                    <div class="hp-sec-head"><span>Layout &amp; Navigation</span><i></i></div>
                    <p class="hp-field-title">Default Dashboard View</p>
                    <div class="hp-input-row">
                        <select id="hp-dashboard-view" class="hp-adm-input">
                            <option value="grid">Vertical 3D Flip Cards (Grid)</option>
                            <option value="wide">Wide Cards</option>
                            <option value="list">Horizontal List Rows</option>
                        </select>
                    </div>
                    <p class="hp-field-title">Navbar Layout</p>
                    <div class="hp-input-row">
                        <select id="hp-navbar-layout" class="hp-adm-input">
                            <option value="sidebar">Side Navigation (Hyper V1 Default)</option>
                            <option value="topbar">Top Horizontal Bar</option>
                        </select>
                    </div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Collapse Sidebar by Default</div><div class="hp-field-sub" style="margin:0;">Start compact for new sessions</div></div><button type="button" class="hp-switch" data-bool="defaultSidebarCollapsed"><span class="hp-switch-thumb"></span></button></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">3D Flip Server Cards</div><div class="hp-field-sub" style="margin:0;">Flip cards on hover to reveal live stats &amp; power</div></div><button type="button" class="hp-switch" data-addon="flipCards"><span class="hp-switch-thumb"></span></button></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Server Sorter Bar</div><div class="hp-field-sub" style="margin:0;">Status filter, sort &amp; view switcher card</div></div><button type="button" class="hp-switch" data-addon="serverSorter"><span class="hp-switch-thumb"></span></button></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Server Search (Ctrl+K)</div><div class="hp-field-sub" style="margin:0;">Quick modal search button in topbar</div></div><button type="button" class="hp-switch" data-addon="serverSearch"><span class="hp-switch-thumb"></span></button></div>
                </div>

                {{-- 7. STYLING (Fonts, Radius, Opacity, Custom CSS) --}}
                <div class="hp-tab-panel" data-panel="styling" style="display:none;">
                    <div class="hp-sec-head"><span>Typography &amp; Styling</span><i></i></div>
                    <p class="hp-field-title">Google Font</p>
                    <div class="hp-font-grid" id="hp-font-grid"></div>

                    <div style="display:flex;justify-content:space-between;"><span class="hp-field-title">Card Border Radius</span><span id="hp-radius-label" style="color:var(--hp-primary);font-weight:600;font-size:13px;">12px</span></div>
                    <input type="range" min="4" max="20" step="1" id="hp-border-radius" class="hp-range">

                    <div style="display:flex;justify-content:space-between;"><span class="hp-field-title">Card Surface Opacity</span><span id="hp-surf-label" style="color:var(--hp-primary);font-weight:600;font-size:13px;">92%</span></div>
                    <input type="range" min="55" max="100" step="1" id="hp-surface-opacity" class="hp-range">

                    <p class="hp-field-title">Custom CSS Override (Advanced)</p>
                    <p class="hp-field-sub">Injected cleanly across the client panel (script/style tags are stripped).</p>
                    <div class="hp-input-row"><textarea id="hp-custom-css" class="hp-adm-input" style="font-family:monospace;min-height:110px;" placeholder="/* Example: .hp-card { box-shadow: none; } */"></textarea></div>
                </div>

                {{-- 8. PERMISSIONS --}}
                <div class="hp-tab-panel" data-panel="permissions" style="display:none;">
                    <div class="hp-sec-head"><span>Permissions &amp; Access</span><i></i></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Allow Username Change</div><div class="hp-field-sub" style="margin:0;">Allow clients to edit account username</div></div><button type="button" class="hp-switch" data-addon="allowUsernameChange"><span class="hp-switch-thumb"></span></button></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Allow Email Change</div><div class="hp-field-sub" style="margin:0;">Enforced server-side on /api/client/account/email</div></div><button type="button" class="hp-switch" data-addon="allowEmailChange"><span class="hp-switch-thumb"></span></button></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Allow Self Registration</div><div class="hp-field-sub" style="margin:0;">Enforced server-side on /auth/register</div></div><button type="button" class="hp-switch" data-addon="allowUserRegistration"><span class="hp-switch-thumb"></span></button></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Privacy Mode Button</div><div class="hp-field-sub" style="margin:0;">Blur IPs and ports before sharing screenshots</div></div><button type="button" class="hp-switch" data-addon="privacyModeAddon"><span class="hp-switch-thumb"></span></button></div>
                    <div style="display:flex;justify-content:space-between;margin-top:8px;"><span class="hp-field-title">Default Privacy Blur</span><span id="hp-priv-label" style="color:var(--hp-primary);font-weight:600;font-size:13px;">6px</span></div>
                    <input type="range" min="3" max="16" step="1" id="hp-privacy-blur" class="hp-range">
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Demo Mode</div><div class="hp-field-sub" style="margin:0;">Flag UI preview mode for demonstrations</div></div><button type="button" class="hp-switch" data-addon="demoMode"><span class="hp-switch-thumb"></span></button></div>
                </div>

                {{-- 9. SERVER --}}
                <div class="hp-tab-panel" data-panel="server" style="display:none;">
                    <div class="hp-sec-head"><span>Server &amp; Mc Utils</span><i></i></div>
                    <div style="display:flex;justify-content:space-between;"><span class="hp-field-title">Console Terminal Font Size</span><span id="hp-console-fs-label" style="color:var(--hp-primary);font-weight:600;font-size:13px;">14px</span></div>
                    <input type="range" min="11" max="20" step="1" id="hp-console-fs" class="hp-range">

                    <div class="hp-toggle-row"><div><div class="hp-field-title">Mc Utils Server Tab</div><div class="hp-field-sub" style="margin:0;">Master toggle for Minecraft server utilities</div></div><button type="button" class="hp-switch" data-addon="mcUtilsEnabled"><span class="hp-switch-thumb"></span></button></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Player Manager</div><div class="hp-field-sub" style="margin:0;">Online actions, whitelist, OP, bans &amp; NBT inventory</div></div><button type="button" class="hp-switch" data-addon="playerManager"><span class="hp-switch-thumb"></span></button></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Plugin &amp; Mod Managers</div><div class="hp-field-sub" style="margin:0;">Direct Modrinth install &amp; JAR toggles</div></div><div style="display:flex;gap:8px;"><button type="button" class="hp-switch" title="Plugins" data-addon="pluginManager"><span class="hp-switch-thumb"></span></button><button type="button" class="hp-switch" title="Mods" data-addon="modManager"><span class="hp-switch-thumb"></span></button></div></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Version Manager &amp; Properties</div><div class="hp-field-sub" style="margin:0;">mcjars.app builds &amp; server.properties form</div></div><div style="display:flex;gap:8px;"><button type="button" class="hp-switch" title="Versions" data-addon="versionManager"><span class="hp-switch-thumb"></span></button><button type="button" class="hp-switch" title="Properties" data-addon="propertiesEditor"><span class="hp-switch-thumb"></span></button></div></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Console Filters &amp; Copy Log</div><div class="hp-field-sub" style="margin:0;">Hide noise lines &amp; copy logs quickly</div></div><div style="display:flex;gap:8px;"><button type="button" class="hp-switch" title="Filters" data-addon="consoleFilters"><span class="hp-switch-thumb"></span></button><button type="button" class="hp-switch" title="Copy Log" data-addon="pasteRsSharing"><span class="hp-switch-thumb"></span></button></div></div>
                </div>

                {{-- 10. ANNOUNCE --}}
                <div class="hp-tab-panel" data-panel="announce" style="display:none;">
                    <div class="hp-sec-head"><span>Announcements &amp; Notices</span><i></i></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Show Dashboard Banner</div><div class="hp-field-sub" style="margin:0;">Displays above the server list for all clients</div></div><button type="button" class="hp-switch" data-bool="noticeEnabled"><span class="hp-switch-thumb"></span></button></div>
                    <div class="hp-toggle-row"><div><div class="hp-field-title">Allow Users to Dismiss</div><div class="hp-field-sub" style="margin:0;">Adds an &times; close button on the banner</div></div><button type="button" class="hp-switch" data-bool="noticeDismissible"><span class="hp-switch-thumb"></span></button></div>
                    <p class="hp-field-title" style="margin-top:10px;">Notice Style</p>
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
                    <div class="hp-input-row"><textarea id="hp-notice-body" class="hp-adm-input" placeholder="Upgrading Node EU-1 on Sunday at 02:00 UTC."></textarea></div>
                </div>

                {{-- 11. EMAIL --}}
                <div class="hp-tab-panel" data-panel="email" style="display:none;">
                    <div class="hp-sec-head"><span>Email Branding</span><i></i></div>
                    <p class="hp-field-sub">Customize brand accent &amp; signature saved with your panel theme, or configure SMTP inside core settings.</p>
                    <p class="hp-field-title">Email Accent Color</p>
                    <div class="hp-color-mini" style="margin-bottom:15px;">
                        <input type="color" id="hp-mail-accent-picker">
                        <input type="text" id="hp-mail-accent-hex" placeholder="#f43f5e">
                    </div>
                    <p class="hp-field-title">Email Footer Signature</p>
                    <div class="hp-input-row"><textarea id="hp-mail-footer" class="hp-adm-input" placeholder="Sent by {{ $siteName }} Hosting"></textarea></div>
                    <a href="{{ route('admin.settings.mail') }}" class="btn btn-default" style="font-weight:600;border-radius:9px;padding:9px 14px;"><i class="fa fa-envelope"></i> Configure SMTP Settings &rarr;</a>
                </div>

                {{-- 12. SEO --}}
                <div class="hp-tab-panel" data-panel="seo" style="display:none;">
                    <div class="hp-sec-head"><span>SEO &amp; Social Embeds</span><i></i></div>
                    <p class="hp-field-title">Browser Tab Title</p>
                    <div class="hp-input-row"><input type="text" id="hp-seo-title" class="hp-adm-input" placeholder="{{ $siteName }} | Game Panel"></div>
                    <p class="hp-field-title">Meta Description</p>
                    <div class="hp-input-row"><textarea id="hp-seo-desc" class="hp-adm-input" placeholder="High-performance Minecraft &amp; game server panel."></textarea></div>
                    <p class="hp-field-title">Open Graph Social Image URL</p>
                    <div class="hp-input-row"><input type="text" id="hp-seo-og" class="hp-adm-input" placeholder="https://example.com/banner.png"></div>
                    <div class="hp-pv-embed">
                        <span style="font-size:11px;color:#a1a1aa;">Embed Preview</span>
                        <strong id="hp-seo-pv-title" style="color:#60a5fa;font-size:14.5px;">{{ $siteName }} I Dashboard</strong>
                        <span id="hp-seo-pv-desc" style="color:#d4d4d8;font-size:12.5px;">Game server control panel powered by ThunderCloud.</span>
                    </div>
                </div>
            </div>

            <div class="hp-studio-footer">
                <button type="button" id="hp-reset-btn" class="hp-adm-sqbtn" style="width:auto;padding:0 14px;gap:6px;font-size:13px;"><i class="fa fa-undo"></i> Reset</button>
                <button type="button" id="hp-export-btn" class="hp-adm-sqbtn" title="Export JSON"><i class="fa fa-download"></i></button>
                <input type="file" id="hp-import-file" accept=".json,application/json" style="display:none;">
                <button type="button" id="hp-import-btn" class="hp-adm-sqbtn" title="Import JSON"><i class="fa fa-upload"></i></button>
                <button type="button" id="hp-save-btn" class="hp-save-bar-btn"><i class="fa fa-save"></i> <span id="hp-save-label">Saved</span></button>
            </div>
        </div>
    </div>

    {{-- RIGHT / FULL-WIDTH: SPACIOUS LIVE PANEL PREVIEW --}}
    <div class="hp-preview-card">
        <div class="hp-pv-head">
            <div>
                <div style="font-size:16.5px;font-weight:700;color:#fff;">Live Panel Preview</div>
                <div style="font-size:12.5px;color:#a1a1aa;">Every control updates live — click <strong style="color:#fff;">Save changes</strong> to publish.</div>
            </div>
            <div class="hp-pv-tabs">
                <button type="button" class="hp-pv-tab is-active" data-pv="dashboard">Dashboard</button>
                <button type="button" class="hp-pv-tab" data-pv="login">Login</button>
                <button type="button" class="hp-pv-tab" data-pv="console">Console</button>
            </div>
        </div>

        <div class="hp-pv-browser">
            <div class="hp-pv-chrome">
                <span class="hp-pv-dots">
                    <span style="background:#ef4444;"></span>
                    <span style="background:#f59e0b;"></span>
                    <span style="background:#22c55e;"></span>
                </span>
                <span class="hp-pv-url" id="hp-pv-url">https://panel.thundercloud.local/</span>
                <span id="hp-status-msg" style="font-size:11.5px;color:#a1a1aa;white-space:nowrap;">Ready.</span>
            </div>

            <div class="hp-pv-stage" id="hp-pv-stage">
                <div id="hp-live-bg-layer" style="display:none;"></div>
                <div class="hp-pv-aurora" id="hp-pv-aurora"></div>
                <div class="hp-pv-stars" id="hp-pv-stars"></div>
                <div class="hp-pv-globe" id="hp-pv-globe"></div>

                {{-- PREVIEW 1: DASHBOARD --}}
                <div class="hp-pv-shell" id="hp-pv-dashboard">
                    <div class="hp-pv-sidebar">
                        <div id="hp-live-brand" style="min-height:32px;display:flex;align-items:center;gap:8px;margin-bottom:6px;font-weight:700;font-size:14px;color:#fff;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">{{ $siteName }}</div>
                        <div class="hp-pv-nav-item is-active">My Servers</div>
                        <div class="hp-pv-nav-item">Order Servers</div>
                        <div class="hp-pv-nav-item">Billing</div>
                        <div class="hp-pv-nav-item">Support</div>
                        <div class="hp-pv-nav-item">Discord</div>
                        <div style="margin-top:auto;padding-top:8px;">
                            <div class="hp-wave-preview-btn" style="padding:8px 10px !important;font-size:11.5px !important;">
                                <span class="hp-wave-layer hp-wave-layer--back"></span>
                                <span class="hp-wave-layer hp-wave-layer--front"></span>
                                <span>Addon Manager</span>
                            </div>
                        </div>
                    </div>

                    <div class="hp-pv-main">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                            <div style="min-width:0;">
                                <div id="hp-pv-dash-title" style="font-size:18px;font-weight:700;color:#fff;line-height:1.2;">Dashboard</div>
                                <div style="font-size:12px;color:var(--hp-primary);">Manage your game servers</div>
                            </div>
                            <span style="background:var(--hp-primary);color:#fff;padding:7px 14px;border-radius:var(--hp-pv-radius, 8px);font-size:11.5px;font-weight:700;white-space:nowrap;">MANAGE SERVER</span>
                        </div>

                        <div id="hp-live-notice" style="display:none;position:relative;padding:10px 14px;border-radius:var(--hp-pv-radius, 10px);border:1px solid rgba(var(--hp-primary-rgb),0.45);background:rgba(var(--hp-primary-rgb),0.14);">
                            <div id="hp-live-notice-title" style="font-size:13px;font-weight:700;color:#fff;"></div>
                            <div id="hp-live-notice-body" style="font-size:12px;color:#e4e4e7;margin-top:2px;"></div>
                            <span id="hp-live-notice-x" style="display:none;position:absolute;right:10px;top:8px;color:#e4e4e7;font-size:15px;">&times;</span>
                        </div>

                        <div class="hp-pv-cards" id="hp-pv-cards">
                            <div class="hp-pv-srv">
                                <div class="hp-pv-pill-row">
                                    <span class="hp-pv-badge" style="background:rgba(0,0,0,0.65);color:#fff;">PAPER</span>
                                    <span class="hp-pv-badge" style="background:rgba(34,197,94,0.18);color:#4ade80;">&#9679; ONLINE</span>
                                </div>
                                <div style="min-width:0;">
                                    <div style="font-size:15px;font-weight:700;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Survival SMP</div>
                                    <div style="font-size:11.5px;color:#a1a1aa;margin-top:2px;">Minecraft 1.21.4 &middot; 12/50 players</div>
                                </div>
                            </div>
                            <div class="hp-pv-srv">
                                <div class="hp-pv-pill-row">
                                    <span class="hp-pv-badge" style="background:rgba(0,0,0,0.65);color:#fff;">PROXY</span>
                                    <span class="hp-pv-badge" style="background:rgba(239,68,68,0.18);color:#f87171;">&#9679; OFFLINE</span>
                                </div>
                                <div style="min-width:0;">
                                    <div style="font-size:15px;font-weight:700;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Velocity Net</div>
                                    <div style="font-size:11.5px;color:#a1a1aa;margin-top:2px;">Network Proxy &middot; EU-West</div>
                                </div>
                            </div>
                        </div>

                        <div style="margin-top:auto;display:flex;justify-content:center;padding-top:8px;">
                            <span id="hp-live-footer" style="padding:5px 13px;border-radius:8px;background:rgba(24,24,27,0.88);border:1px solid rgba(255,255,255,0.1);font-size:11.5px;">
                                <span style="color:var(--hp-primary);font-weight:600;">{{ $siteName }}&reg;</span> <strong style="color:#fff;">{{ date('Y') }}</strong>
                            </span>
                        </div>
                    </div>
                </div>

                {{-- PREVIEW 2: LOGIN --}}
                <div id="hp-pv-login" style="display:none;position:relative;z-index:1;flex:1;padding:24px;flex-direction:column;justify-content:space-between;min-height:410px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <strong style="color:#fff;font-size:14px;text-transform:uppercase;">{{ $siteName }}</strong>
                        <div style="display:flex;gap:8px;align-items:center;">
                            <span id="hp-pv-auth-billing" style="color:#d4d4d8;font-size:13px;"><i class="fa fa-credit-card"></i></span>
                            <span id="hp-pv-auth-discord" style="background:var(--hp-primary);color:#fff;padding:5px 11px;border-radius:6px;font-size:11.5px;font-weight:600;">Discord</span>
                        </div>
                    </div>
                    <div id="hp-pv-auth-align-box" style="display:flex;justify-content:center;width:100%;">
                        <div style="width:100%;max-width:300px;background:rgba(19,17,17,var(--hp-pv-alpha, 0.90));border:1px solid rgba(255,255,255,0.09);border-radius:var(--hp-pv-radius, 12px);padding:20px;display:grid;gap:10px;">
                            <div>
                                <div id="hp-pv-auth-title" style="font-size:18px;font-weight:700;color:#fff;">Login</div>
                                <div id="hp-pv-auth-sub" style="font-size:12px;color:var(--hp-primary);">Sign in to your account</div>
                            </div>
                            <div style="height:34px;border-radius:7px;background:#0a0909;border:1px solid rgba(255,255,255,0.1);padding:0 10px;display:flex;align-items:center;color:#71717a;font-size:11.5px;">Username or email</div>
                            <div style="height:34px;border-radius:7px;background:#0a0909;border:1px solid rgba(255,255,255,0.1);padding:0 10px;display:flex;align-items:center;color:#71717a;font-size:11.5px;">&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;</div>
                            <div style="height:35px;border-radius:7px;background:var(--hp-primary);color:#fff;font-weight:700;font-size:12.5px;display:flex;align-items:center;justify-content:center;">Login</div>
                            <div id="hp-pv-auth-reg" style="height:33px;border-radius:7px;background:#f4f4f5;color:#111;font-weight:700;font-size:12px;display:flex;align-items:center;justify-content:center;">Register</div>
                        </div>
                    </div>
                    <div style="height:12px;"></div>
                </div>

                {{-- PREVIEW 3: CONSOLE --}}
                <div id="hp-pv-console" style="display:none;position:relative;z-index:1;flex:1;padding:20px;flex-direction:column;gap:12px;min-height:410px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <strong style="color:#fff;font-size:15px;">Survival SMP &mdash; Console Preview</strong>
                        <span class="hp-pv-badge" style="background:rgba(34,197,94,0.18);color:#4ade80;">&#9679; RUNNING</span>
                    </div>
                    <div id="hp-pv-term" style="flex:1;background:rgba(10,9,9,0.95);border:1px solid rgba(255,255,255,0.09);border-radius:var(--hp-pv-radius, 12px);padding:14px;font-family:monospace;font-size:14px;line-height:1.45;color:#e4e4e7;">
                        <div><span style="color:#facc15;">container@panel~</span> java -Xms128M -Xmx4096M -jar server.jar</div>
                        <div style="color:#a1a1aa;">[12:00:01 INFO]: Starting minecraft server version 1.21.4</div>
                        <div style="color:#4ade80;">[12:00:04 INFO]: Done (3.124s)! For help, type "help"</div>
                        <div><span style="color:var(--hp-primary);">[PlayerManager]</span> Alice joined the game</div>
                    </div>
                    <div style="display:flex;gap:8px;justify-content:center;">
                        <span style="padding:7px 16px;border-radius:6px;background:var(--hp-primary);color:#fff;font-size:12px;font-weight:700;">START</span>
                        <span style="padding:7px 16px;border-radius:6px;background:#dc2626;color:#fff;font-size:12px;font-weight:700;">STOP</span>
                        <span style="padding:7px 16px;border-radius:6px;background:#fff;color:#111;font-size:12px;font-weight:700;">RESTART</span>
                    </div>
                </div>
            </div>
        </div>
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
    var ACTIVE_PV = 'dashboard';
    var PRESETS = [
        ['#ef4444','#dc2626'],['#f97316','#ea580c'],['#f59e0b','#d97706'],['#eab308','#ca8a04'],['#84cc16','#65a30d'],['#22c55e','#16a34a'],
        ['#10b981','#059669'],['#14b8a6','#0d9488'],['#06b6d4','#0891b2'],['#0ea5e9','#0284c7'],['#3b82f6','#2563eb'],['#6366f1','#4f46e5'],
        ['#8b5cf6','#7c3aed'],['#a855f7','#9333ea'],['#d946ef','#c026d3'],['#ec4899','#db2777'],['#f43f5e','#e44b63']
    ];
    var BG_PRESETS = [
        ['Obsidian', '#0c0a09'],['Pure Black', '#050505'],['Slate', '#0f172a'],
        ['Midnight', '#0b1120'],['Plum', '#140b18'],['Forest', '#07130e']
    ];
    PREFS.colors = PREFS.colors || {};
    PREFS.addons = PREFS.addons || {};
    if (typeof PREFS.customBgOpacity !== 'number') PREFS.customBgOpacity = 65;
    if (typeof PREFS.customBgBlur !== 'number') PREFS.customBgBlur = 0;
    if (typeof PREFS.borderRadius !== 'number') PREFS.borderRadius = 12;
    if (typeof PREFS.surfaceOpacity !== 'number') PREFS.surfaceOpacity = 92;
    if (typeof PREFS.consoleFontSize !== 'number') PREFS.consoleFontSize = 14;
    if (typeof PREFS.defaultPrivacyBlur !== 'number') PREFS.defaultPrivacyBlur = 6;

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
    function setInput(id, val) {
        var el = document.getElementById(id);
        if (!el || document.activeElement === el) return;
        el.value = val == null ? '' : String(val);
    }
    function applyFont(fontName) {
        var name = (typeof fontName === 'string' && /^[A-Za-z0-9 ]{1,40}$/.test(fontName)) ? fontName : 'Poppins';
        document.documentElement.style.setProperty('--hp-font', "'" + name + "', 'Poppins', system-ui, sans-serif");
        var stage = document.getElementById('hp-pv-stage');
        if (stage) stage.style.fontFamily = "'" + name + "', 'Poppins', system-ui, sans-serif";
        if (name !== 'Poppins') {
            var id = 'hp-preview-google-font';
            var el = document.getElementById(id);
            if (!el) { el = document.createElement('link'); el.id = id; el.rel = 'stylesheet'; document.head.appendChild(el); }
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
        var stage = document.getElementById('hp-pv-stage');
        if (stage) {
            stage.style.setProperty('--hp-pv-radius', (PREFS.borderRadius || 12) + 'px');
            stage.style.setProperty('--hp-pv-alpha', (Math.max(55, Math.min(100, PREFS.surfaceOpacity || 92)) / 100).toFixed(2));
        }
        applyFont(PREFS.fontFamily || 'Poppins');
    }

    function render() {
        applyCss();
        // Info tab stats
        document.getElementById('hp-info-color').textContent = PREFS.colors.primary || '#f43f5e';
        document.getElementById('hp-info-font').textContent = PREFS.fontFamily || 'Poppins';
        document.getElementById('hp-info-layout').textContent = (PREFS.dashboardView || 'grid').toUpperCase() + ' • ' + (PREFS.navbarLayout === 'topbar' ? 'TOPBAR' : 'SIDEBAR');

        // Form controls (skip overwriting focused hex inputs)
        document.querySelectorAll('[data-logo-mode]').forEach(function (el) { el.classList.toggle('is-selected', el.getAttribute('data-logo-mode') === PREFS.logoMode); });
        setInput('hp-logo-url', PREFS.logoUrl || '');
        setInput('hp-logo-light-url', PREFS.logoLightUrl || '');
        setInput('hp-favicon-url', PREFS.faviconUrl || '');
        setInput('hp-copyright', PREFS.copyrightText || '');
        setInput('hp-order-url', PREFS.orderServersUrl || '');
        setInput('hp-billing-url', PREFS.billingUrl || '');
        setInput('hp-support-url', PREFS.supportUrl || '');
        setInput('hp-kb-url', PREFS.knowledgebaseUrl || '');
        setInput('hp-announcements-url', PREFS.announcementsUrl || '');
        setInput('hp-status-url', PREFS.statusUrl || '');
        setInput('hp-discord-url', PREFS.discordUrl || '');

        setInput('hp-primary-hex', PREFS.colors.primary || '#f43f5e');
        setInput('hp-primary-picker', PREFS.colors.primary || '#f43f5e');
        setInput('hp-bg-hex', PREFS.colors.background || '#0c0a09');
        setInput('hp-bg-picker', PREFS.colors.background || '#0c0a09');
        setInput('hp-text-hex', PREFS.colors.textPrimary || '#ffffff');
        setInput('hp-text-picker', PREFS.colors.textPrimary || '#ffffff');
        setInput('hp-muted-hex', PREFS.colors.textMuted || '#a1a1aa');
        setInput('hp-muted-picker', PREFS.colors.textMuted || '#a1a1aa');
        setInput('hp-accent-hex', PREFS.colors.accent || '#292524');
        setInput('hp-accent-picker', PREFS.colors.accent || '#292524');
        setInput('hp-danger-hex', PREFS.colors.destructive || '#7f1d1d');
        setInput('hp-danger-picker', PREFS.colors.destructive || '#7f1d1d');

        setInput('hp-custom-bg-url', PREFS.customBgUrl || '');
        setInput('hp-custom-bg-type', PREFS.customBgType || 'image');
        setInput('hp-login-bg-url', PREFS.loginBgUrl || '');
        var bgOp = Math.max(0, Math.min(100, Number(PREFS.customBgOpacity ?? 65)));
        var bgBl = Math.max(0, Math.min(24, Number(PREFS.customBgBlur ?? 0)));
        document.getElementById('hp-bg-opacity').value = bgOp;
        document.getElementById('hp-bg-opacity-label').textContent = bgOp + '%';
        document.getElementById('hp-bg-blur').value = bgBl;
        document.getElementById('hp-bg-blur-label').textContent = bgBl + 'px';

        setInput('hp-auth-align', PREFS.authAlign || 'center');
        setInput('hp-auth-title', PREFS.authTitle || 'Login');
        setInput('hp-auth-subtitle', PREFS.authSubtitle || 'Sign in to your account');
        setInput('hp-dashboard-view', PREFS.dashboardView || 'grid');
        setInput('hp-navbar-layout', PREFS.navbarLayout || 'sidebar');
        setInput('hp-custom-css', PREFS.customCss || '');
        setInput('hp-notice-type', PREFS.noticeType || 'info');
        setInput('hp-notice-title', PREFS.noticeTitle || '');
        setInput('hp-notice-body', PREFS.noticeBody || '');
        setInput('hp-mail-accent-hex', PREFS.mailAccentColor || PREFS.colors.primary || '#f43f5e');
        setInput('hp-mail-accent-picker', PREFS.mailAccentColor || PREFS.colors.primary || '#f43f5e');
        setInput('hp-mail-footer', PREFS.mailFooterText || '');
        setInput('hp-seo-title', PREFS.seoTitle || '');
        setInput('hp-seo-desc', PREFS.seoDescription || '');
        setInput('hp-seo-og', PREFS.seoOgImage || '');

        document.getElementById('hp-border-radius').value = PREFS.borderRadius;
        document.getElementById('hp-radius-label').textContent = PREFS.borderRadius + 'px';
        document.getElementById('hp-surface-opacity').value = PREFS.surfaceOpacity;
        document.getElementById('hp-surf-label').textContent = PREFS.surfaceOpacity + '%';
        document.getElementById('hp-console-fs').value = PREFS.consoleFontSize;
        document.getElementById('hp-console-fs-label').textContent = PREFS.consoleFontSize + 'px';
        document.getElementById('hp-privacy-blur').value = PREFS.defaultPrivacyBlur;
        document.getElementById('hp-priv-label').textContent = PREFS.defaultPrivacyBlur + 'px';

        document.querySelectorAll('[data-bool]').forEach(function (b) { b.setAttribute('data-on', PREFS[b.getAttribute('data-bool')] ? 'true' : 'false'); });
        document.querySelectorAll('[data-addon]').forEach(function (b) { b.setAttribute('data-on', PREFS.addons[b.getAttribute('data-addon')] ? 'true' : 'false'); });
        document.querySelectorAll('.hp-swatch-btn').forEach(function (s) { s.classList.toggle('is-selected', s.getAttribute('data-hex').toLowerCase() === (PREFS.colors.primary || '').toLowerCase()); });
        document.querySelectorAll('.hp-font-card').forEach(function (f) { f.classList.toggle('is-selected', f.getAttribute('data-font') === (PREFS.fontFamily || 'Poppins')); });

        // Logo previews
        var darkSrc = safeImgUrl(PREFS.logoUrl);
        var lightSrc = safeImgUrl(PREFS.logoLightUrl);
        document.getElementById('hp-preview-dark-logo').innerHTML = darkSrc ? '<img src="' + esc(darkSrc) + '" alt="Dark Logo">' : '<span style="color:#71717a;font-size:12.5px;">No artwork set</span>';
        document.getElementById('hp-preview-light-logo').innerHTML = lightSrc ? '<img src="' + esc(lightSrc) + '" alt="Light Logo">' : '<span style="color:#71717a;font-size:12.5px;">No artwork set</span>';

        // Background preview media (properly contained inside .hp-pv-stage)
        var rawBg = (ACTIVE_PV === 'login' && PREFS.loginBgUrl) ? PREFS.loginBgUrl : PREFS.customBgUrl;
        var bgSrc = safeImgUrl(rawBg);
        var uploadBgSrc = safeImgUrl(PREFS.customBgUrl);
        var bgBox = document.getElementById('hp-preview-bg-box');
        if (uploadBgSrc) {
            bgBox.innerHTML = PREFS.customBgType === 'video'
                ? '<video src="' + esc(uploadBgSrc) + '" muted loop autoplay playsinline style="width:100%;height:100%;object-fit:cover;"></video>'
                : '<img src="' + esc(uploadBgSrc) + '" alt="Background" style="width:100%;height:100%;object-fit:cover;">';
        } else {
            bgBox.innerHTML = '<span style="color:#71717a;font-size:12.5px;">No custom background set</span>';
        }
        var liveBg = document.getElementById('hp-live-bg-layer');
        if (bgSrc && (PREFS.showCustomBg || (ACTIVE_PV === 'login' && PREFS.loginBgUrl))) {
            var blurStyle = bgBl > 0 ? 'filter:blur(' + bgBl + 'px);transform:scale(1.06);' : '';
            liveBg.style.display = 'block';
            liveBg.innerHTML = PREFS.customBgType === 'video'
                ? '<video class="hp-pv-bg-media" src="' + esc(bgSrc) + '" muted loop autoplay playsinline style="opacity:' + (bgOp / 100) + ';' + blurStyle + '"></video>'
                : '<img class="hp-pv-bg-media" src="' + esc(bgSrc) + '" alt="" style="opacity:' + (bgOp / 100) + ';' + blurStyle + '">';
        } else {
            liveBg.style.display = 'none';
            liveBg.innerHTML = '';
        }

        // Ambient effects
        document.getElementById('hp-pv-aurora').style.display = PREFS.showEffect !== false ? 'block' : 'none';
        document.getElementById('hp-pv-stars').style.display = PREFS.showStars !== false ? 'block' : 'none';
        document.getElementById('hp-pv-globe').style.display = PREFS.showGlobe !== false ? 'block' : 'none';

        // Brand inside preview
        var brand = document.getElementById('hp-live-brand');
        var bSrc = darkSrc || lightSrc;
        if (PREFS.logoMode === 'artwork' && bSrc) {
            brand.innerHTML = '<img src="' + esc(bSrc) + '" style="height:26px;max-width:128px;object-fit:contain;border-radius:5px;">';
        } else if (PREFS.logoMode === 'both' && bSrc) {
            brand.innerHTML = '<img src="' + esc(bSrc) + '" style="width:24px;height:24px;object-fit:cover;border-radius:5px;"><span>' + esc(SITE_NAME) + '</span>';
        } else {
            brand.textContent = SITE_NAME;
        }
        var cLabel = (PREFS.copyrightText || '').trim() || SITE_NAME;
        document.getElementById('hp-live-footer').innerHTML = '<span style="color:var(--hp-primary);font-weight:600;">' + esc(cLabel) + '&reg;</span> <strong style="color:#fff;">{{ date('Y') }}</strong>';

        // Navbar & Cards view mode inside preview
        document.getElementById('hp-pv-dashboard').classList.toggle('is-topbar', PREFS.navbarLayout === 'topbar');
        document.getElementById('hp-pv-cards').classList.toggle('is-list', PREFS.dashboardView === 'list');
        document.getElementById('hp-pv-dash-title').style.color = PREFS.colors.textPrimary || '#fff';

        // Notice preview
        var nBox = document.getElementById('hp-live-notice');
        if (PREFS.noticeEnabled && (PREFS.noticeTitle || PREFS.noticeBody)) {
            nBox.style.display = 'block';
            document.getElementById('hp-live-notice-title').textContent = PREFS.noticeTitle || 'Announcement';
            document.getElementById('hp-live-notice-body').textContent = PREFS.noticeBody || '';
            document.getElementById('hp-live-notice-x').style.display = PREFS.noticeDismissible ? 'inline' : 'none';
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

        // Auth preview
        document.getElementById('hp-pv-auth-title').textContent = PREFS.authTitle || 'Login';
        document.getElementById('hp-pv-auth-sub').textContent = PREFS.authSubtitle || 'Sign in to your account';
        document.getElementById('hp-pv-auth-discord').style.display = PREFS.authShowDiscord !== false ? 'inline-block' : 'none';
        document.getElementById('hp-pv-auth-billing').style.display = PREFS.authShowBilling !== false ? 'inline-block' : 'none';
        document.getElementById('hp-pv-auth-reg').style.display = PREFS.addons.allowUserRegistration !== false ? 'flex' : 'none';
        document.getElementById('hp-pv-auth-align-box').style.justifyContent = PREFS.authAlign === 'left' ? 'flex-start' : (PREFS.authAlign === 'right' ? 'flex-end' : 'center');

        // Console preview
        document.getElementById('hp-pv-term').style.fontSize = (PREFS.consoleFontSize || 14) + 'px';

        // SEO preview
        document.getElementById('hp-seo-pv-title').textContent = (PREFS.seoTitle || '').trim() || (SITE_NAME + ' I Dashboard');
        document.getElementById('hp-seo-pv-desc').textContent = (PREFS.seoDescription || '').trim() || 'Game server control panel powered by ThunderCloud.';

        // Switch visible preview pane
        document.getElementById('hp-pv-dashboard').style.display = ACTIVE_PV === 'dashboard' ? 'flex' : 'none';
        document.getElementById('hp-pv-login').style.display = ACTIVE_PV === 'login' ? 'flex' : 'none';
        document.getElementById('hp-pv-console').style.display = ACTIVE_PV === 'console' ? 'flex' : 'none';
        document.getElementById('hp-pv-url').textContent = 'https://panel.thundercloud.local' + (ACTIVE_PV === 'login' ? '/auth/login' : ACTIVE_PV === 'console' ? '/server/smp01' : '/');
    }

    // Build swatches, bg presets, font cards
    PRESETS.forEach(function (pair) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'hp-swatch-btn';
        b.setAttribute('data-hex', pair[0]);
        b.style.backgroundColor = pair[0];
        b.onclick = function () { PREFS.colors.primary = pair[0]; PREFS.colors.primaryHover = pair[1]; setDirty(true); render(); };
        document.getElementById('hp-swatch-grid').appendChild(b);
    });
    BG_PRESETS.forEach(function (pair) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'hp-bg-preset-btn';
        b.innerHTML = '<span class="hp-bg-swatch-dot" style="background:' + esc(pair[1]) + ';"></span><span>' + esc(pair[0]) + '</span>';
        b.onclick = function () { PREFS.colors.background = pair[1]; setDirty(true); render(); };
        document.getElementById('hp-bg-preset-grid').appendChild(b);
    });
    FONTS.forEach(function (name) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'hp-font-card';
        b.setAttribute('data-font', name);
        b.innerHTML = '<div style="font-size:14px;font-weight:700;color:#fff;">' + esc(name) + '</div><div style="font-size:12px;color:#a1a1aa;margin-top:2px;">Aa Bb Cc 123</div>';
        b.onclick = function () { PREFS.fontFamily = name; setDirty(true); render(); };
        document.getElementById('hp-font-grid').appendChild(b);
    });

    // Tabs
    document.querySelectorAll('.hp-rail-btn[data-tab]').forEach(function (btn) {
        btn.onclick = function () {
            var target = btn.getAttribute('data-tab');
            document.querySelectorAll('.hp-rail-btn[data-tab]').forEach(function (x) { x.classList.toggle('is-active', x === btn); });
            document.querySelectorAll('.hp-tab-panel').forEach(function (p) { p.style.display = p.getAttribute('data-panel') === target ? 'block' : 'none'; });
            if (target === 'auth') { ACTIVE_PV = 'login'; }
            else if (target === 'server') { ACTIVE_PV = 'console'; }
            else if (target === 'general' || target === 'theme' || target === 'layout' || target === 'announce' || target === 'styling') { ACTIVE_PV = 'dashboard'; }
            document.querySelectorAll('.hp-pv-tab').forEach(function (x) { x.classList.toggle('is-active', x.getAttribute('data-pv') === ACTIVE_PV); });
            render();
        };
    });
    document.querySelectorAll('.hp-pv-tab').forEach(function (btn) {
        btn.onclick = function () {
            ACTIVE_PV = btn.getAttribute('data-pv');
            document.querySelectorAll('.hp-pv-tab').forEach(function (x) { x.classList.toggle('is-active', x === btn); });
            render();
        };
    });
    try {
        var qt = new URLSearchParams(window.location.search).get('tab');
        if (qt) {
            var qbtn = document.querySelector('.hp-rail-btn[data-tab="' + qt.replace(/[^a-z]/gi, '') + '"]');
            if (qbtn) qbtn.click();
        }
    } catch (e) {}

    document.querySelectorAll('[data-logo-mode]').forEach(function (btn) {
        btn.onclick = function () { PREFS.logoMode = btn.getAttribute('data-logo-mode'); setDirty(true); render(); };
    });
    document.querySelectorAll('[data-bool]').forEach(function (btn) {
        btn.onclick = function () { var k = btn.getAttribute('data-bool'); PREFS[k] = !PREFS[k]; setDirty(true); render(); };
    });
    document.querySelectorAll('[data-addon]').forEach(function (btn) {
        btn.onclick = function () { var k = btn.getAttribute('data-addon'); PREFS.addons[k] = !PREFS.addons[k]; setDirty(true); render(); };
    });

    function bindInput(id, fn, evt) {
        var el = document.getElementById(id);
        if (!el) return;
        el.addEventListener(evt || 'input', function (e) { fn(e.target.value); setDirty(true); render(); });
    }
    function bindHexPair(pickerId, hexId, fn) {
        bindInput(pickerId, function (v) { fn(v.toLowerCase()); });
        bindInput(hexId, function (v) { if (/^#[0-9a-fA-F]{6}$/.test(v)) fn(v.toLowerCase()); });
        var el = document.getElementById(hexId);
        if (el) el.addEventListener('blur', render);
    }

    bindInput('hp-logo-url', function (v) { PREFS.logoUrl = v; });
    bindInput('hp-logo-light-url', function (v) { PREFS.logoLightUrl = v; });
    bindInput('hp-favicon-url', function (v) { PREFS.faviconUrl = v; });
    bindInput('hp-copyright', function (v) { PREFS.copyrightText = v; });
    bindInput('hp-order-url', function (v) { PREFS.orderServersUrl = v; });
    bindInput('hp-billing-url', function (v) { PREFS.billingUrl = v; });
    bindInput('hp-support-url', function (v) { PREFS.supportUrl = v; });
    bindInput('hp-kb-url', function (v) { PREFS.knowledgebaseUrl = v; });
    bindInput('hp-announcements-url', function (v) { PREFS.announcementsUrl = v; });
    bindInput('hp-status-url', function (v) { PREFS.statusUrl = v; });
    bindInput('hp-discord-url', function (v) { PREFS.discordUrl = v; });

    bindHexPair('hp-primary-picker', 'hp-primary-hex', function (v) { PREFS.colors.primary = v; PREFS.colors.primaryHover = v; });
    bindHexPair('hp-bg-picker', 'hp-bg-hex', function (v) { PREFS.colors.background = v; });
    bindHexPair('hp-text-picker', 'hp-text-hex', function (v) { PREFS.colors.textPrimary = v; });
    bindHexPair('hp-muted-picker', 'hp-muted-hex', function (v) { PREFS.colors.textMuted = v; });
    bindHexPair('hp-accent-picker', 'hp-accent-hex', function (v) { PREFS.colors.accent = v; });
    bindHexPair('hp-danger-picker', 'hp-danger-hex', function (v) { PREFS.colors.destructive = v; });
    bindHexPair('hp-mail-accent-picker', 'hp-mail-accent-hex', function (v) { PREFS.mailAccentColor = v; });

    bindInput('hp-custom-bg-url', function (v) { PREFS.customBgUrl = v; });
    bindInput('hp-custom-bg-type', function (v) { PREFS.customBgType = v; }, 'change');
    bindInput('hp-login-bg-url', function (v) { PREFS.loginBgUrl = v; });
    bindInput('hp-bg-opacity', function (v) { PREFS.customBgOpacity = Number(v); });
    bindInput('hp-bg-blur', function (v) { PREFS.customBgBlur = Number(v); });
    bindInput('hp-auth-align', function (v) { PREFS.authAlign = v; }, 'change');
    bindInput('hp-auth-title', function (v) { PREFS.authTitle = v; });
    bindInput('hp-auth-subtitle', function (v) { PREFS.authSubtitle = v; });
    bindInput('hp-dashboard-view', function (v) { PREFS.dashboardView = v; }, 'change');
    bindInput('hp-navbar-layout', function (v) { PREFS.navbarLayout = v; }, 'change');
    bindInput('hp-border-radius', function (v) { PREFS.borderRadius = Number(v); });
    bindInput('hp-surface-opacity', function (v) { PREFS.surfaceOpacity = Number(v); });
    bindInput('hp-custom-css', function (v) { PREFS.customCss = v; });
    bindInput('hp-privacy-blur', function (v) { PREFS.defaultPrivacyBlur = Number(v); });
    bindInput('hp-console-fs', function (v) { PREFS.consoleFontSize = Number(v); });
    bindInput('hp-notice-type', function (v) { PREFS.noticeType = v; }, 'change');
    bindInput('hp-notice-title', function (v) { PREFS.noticeTitle = v; });
    bindInput('hp-notice-body', function (v) { PREFS.noticeBody = v; });
    bindInput('hp-mail-footer', function (v) { PREFS.mailFooterText = v; });
    bindInput('hp-seo-title', function (v) { PREFS.seoTitle = v; });
    bindInput('hp-seo-desc', function (v) { PREFS.seoDescription = v; });
    bindInput('hp-seo-og', function (v) { PREFS.seoOgImage = v; });

    function setupUpload(btnId, fileId, clearId, key, endpoint, isBg) {
        var inp = document.getElementById(fileId);
        document.getElementById(btnId).onclick = function () { inp.click(); };
        document.getElementById(clearId).onclick = function () { PREFS[key] = ''; if (isBg) PREFS.showCustomBg = false; setDirty(true); render(); };
        inp.onchange = function () {
            if (!inp.files || !inp.files[0]) return;
            var fd = new FormData();
            fd.append('file', inp.files[0]);
            inp.value = '';
            document.getElementById('hp-status-msg').textContent = 'Uploading...';
            fetch(endpoint, { method: 'POST', headers: { 'X-CSRF-TOKEN': CSRF, 'Accept': 'application/json' }, body: fd })
                .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error((d && d.message) || 'Upload failed.'); return d; }); })
                .then(function (data) {
                    if (data && data.url) {
                        PREFS[key] = data.url;
                        if (isBg) { PREFS.customBgType = data.type === 'video' ? 'video' : 'image'; PREFS.showCustomBg = true; }
                        setDirty(true); render();
                        document.getElementById('hp-status-msg').textContent = 'Uploaded! Click Save changes.';
                    }
                })
                .catch(function (err) { document.getElementById('hp-status-msg').textContent = (err && err.message) || 'Upload failed.'; });
        };
    }
    setupUpload('hp-logo-upload', 'hp-logo-file', 'hp-logo-clear', 'logoUrl', @json(route('admin.theme.upload')), false);
    setupUpload('hp-logo-light-upload', 'hp-logo-light-file', 'hp-logo-light-clear', 'logoLightUrl', @json(route('admin.theme.upload')), false);
    setupUpload('hp-favicon-upload', 'hp-favicon-file', 'hp-favicon-clear', 'faviconUrl', @json(route('admin.theme.upload')), false);
    setupUpload('hp-bg-upload', 'hp-bg-file', 'hp-bg-clear', 'customBgUrl', @json(route('admin.theme.uploadBg')), true);

    function persist(bodyPayload, msgOk) {
        document.getElementById('hp-status-msg').textContent = 'Saving...';
        fetch(@json(route('admin.theme.save')), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': CSRF, 'Accept': 'application/json' },
            body: JSON.stringify(bodyPayload)
        }).then(function (r) {
            return r.json().catch(function () { return {}; }).then(function (d) {
                if (!r.ok) throw new Error((d && d.message) || ('Save failed (HTTP ' + r.status + ').'));
                return d;
            });
        }).then(function (data) {
            if (data && data.prefs) {
                PREFS = data.prefs;
                try { localStorage.setItem('hyper-v1-prefs', JSON.stringify(PREFS)); } catch (e) {}
                setDirty(false); render();
                document.getElementById('hp-status-msg').textContent = msgOk;
            }
        }).catch(function (err) {
            document.getElementById('hp-status-msg').textContent = (err && err.message) || 'Save failed.';
        });
    }

    document.getElementById('hp-save-btn').onclick = function () { persist({ prefs: PREFS }, 'Saved!'); };
    document.getElementById('hp-reset-btn').onclick = function () { persist({ reset: true }, 'Defaults restored.'); };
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
                    document.getElementById('hp-status-msg').textContent = 'Imported — click Save changes.';
                }
            } catch (err) { document.getElementById('hp-status-msg').textContent = 'Invalid JSON.'; }
        };
        r.readAsText(f);
    };

    render();
})();
</script>
@endsection
