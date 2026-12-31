@extends('layouts.admin')

@section('title')
    Addon Manager
@endsection

@section('content-header')
    <h1 style="font-size:26px;font-weight:700;">Addon Manager</h1>
    <ol class="breadcrumb" style="font-size:13px;">
        <li><a href="{{ route('admin.index') }}">Admin</a></li>
        <li class="active">Addon Manager</li>
    </ol>
@endsection

@section('content')
<style>
    .hp-am-hero {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 14px;
        margin-bottom: 22px;
    }
    @media (max-width: 1120px) { .hp-am-hero { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 680px) { .hp-am-hero { grid-template-columns: 1fr; } }
    .hp-am-tile {
        display: flex;
        align-items: flex-start;
        gap: 14px;
        padding: 16px;
        border-radius: 13px;
        background: #121112;
        border: 1px solid rgba(255, 255, 255, 0.08);
        color: #f4f4f5 !important;
        text-decoration: none !important;
        transition: border-color .15s, transform .15s, box-shadow .15s;
    }
    .hp-am-tile:hover {
        border-color: rgba(var(--hp-primary-rgb), 0.65);
        transform: translateY(-2px);
        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45), 0 0 18px rgba(var(--hp-primary-rgb), 0.14);
    }
    .hp-am-tile-icon {
        width: 44px;
        height: 44px;
        border-radius: 11px;
        background: var(--hp-primary);
        color: #fff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        flex-shrink: 0;
        box-shadow: 0 6px 16px rgba(var(--hp-primary-rgb), 0.32);
    }
    .hp-am-tile-title { font-size: 15px; font-weight: 700; color: #fff; line-height: 1.25; }
    .hp-am-tile-desc { font-size: 12.5px; color: #a1a1aa; margin-top: 3px; line-height: 1.4; }
    .hp-am-cfg-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(265px, 1fr));
        gap: 14px;
        margin-bottom: 22px;
    }
    .hp-am-cfg-card {
        background: #121112;
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 13px;
        padding: 16px;
        display: grid;
        gap: 10px;
    }
    .hp-am-cfg-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 12px;
        border-radius: 10px;
        background: rgba(10, 9, 9, 0.78);
        border: 1px solid rgba(255, 255, 255, 0.06);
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
    }
    .hp-switch[data-on='true'] { background: var(--hp-primary); border-color: var(--hp-primary); }
    .hp-switch-thumb { width: 16px; height: 16px; border-radius: 9999px; background: #fff; transition: transform .15s; }
    .hp-switch[data-on='true'] .hp-switch-thumb { transform: translateX(20px); }
    .hp-am-panel {
        background: #111011;
        border: 1px solid rgba(255, 255, 255, 0.09);
        border-radius: 14px;
        overflow: hidden;
    }
    .hp-am-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        flex-wrap: wrap;
        padding: 18px 20px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .hp-am-search {
        width: min(320px, 100%);
        height: 40px;
        padding: 0 14px 0 36px;
        border-radius: 10px;
        background: #0a0909 !important;
        border: 1px solid rgba(255, 255, 255, 0.12) !important;
        color: #fff !important;
        font-size: 13.5px;
    }
    .hp-am-tabs {
        display: flex;
        gap: 7px;
        flex-wrap: wrap;
        padding: 12px 20px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        background: rgba(8, 8, 9, 0.55);
    }
    .hp-am-tab {
        padding: 6px 13px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.10);
        background: #181717;
        color: #d4d4d8;
        font-size: 12.5px;
        font-weight: 500;
        cursor: pointer;
    }
    .hp-am-tab.is-active {
        background: var(--hp-primary);
        border-color: var(--hp-primary);
        color: #fff;
        font-weight: 600;
    }
    .hp-am-table {
        width: 100%;
        border-collapse: collapse;
    }
    .hp-am-table th {
        padding: 12px 18px;
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: #a1a1aa;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        text-align: left;
    }
    .hp-am-table td {
        padding: 15px 18px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.06);
        vertical-align: middle;
    }
    .hp-am-table tr:hover td {
        background: rgba(var(--hp-primary-rgb), 0.05);
    }
    .hp-addon-icon {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        background: rgba(var(--hp-primary-rgb), 0.14);
        border: 1px solid rgba(var(--hp-primary-rgb), 0.30);
        color: var(--hp-primary);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        flex-shrink: 0;
    }
    .hp-flagship-pill {
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: 999px;
        background: rgba(var(--hp-primary-rgb), 0.18);
        border: 1px solid rgba(var(--hp-primary-rgb), 0.45);
        color: var(--hp-primary);
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.05em;
    }
    .hp-kind-pill {
        display: inline-flex;
        align-items: center;
        padding: 2px 7px;
        border-radius: 5px;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.04em;
    }
    .hp-kind-live { background: rgba(34, 197, 94, 0.15); color: #4ade80; border: 1px solid rgba(34, 197, 94, 0.35); }
    .hp-kind-companion { background: rgba(161, 161, 170, 0.12); color: #a1a1aa; border: 1px solid rgba(161, 161, 170, 0.25); }
    .hp-state-btn {
        min-width: 96px;
        padding: 6px 12px;
        border-radius: 7px;
        font-size: 11.5px;
        font-weight: 700;
        letter-spacing: 0.05em;
        border: 1px solid transparent;
        cursor: pointer;
        transition: transform .1s, filter .12s;
    }
    .hp-state-btn:hover { filter: brightness(1.08); }
    .hp-state-btn[data-on='true'] {
        background: rgba(34, 197, 94, 0.18);
        border-color: rgba(34, 197, 94, 0.50);
        color: #4ade80;
    }
    .hp-state-btn[data-on='false'] {
        background: rgba(63, 63, 70, 0.38);
        border-color: rgba(161, 161, 170, 0.25);
        color: #a1a1aa;
    }
    .hp-addons-bar {
        margin-top: 18px;
        padding: 15px 20px;
        background: #121112;
        border: 1px solid rgba(255, 255, 255, 0.10);
        border-radius: 13px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        position: sticky;
        bottom: 12px;
        z-index: 20;
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.65);
    }
    .hp-cfg-btn {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 9px;
        border-radius: 9999px;
        background: rgba(var(--hp-primary-rgb), 0.12);
        border: 1px solid rgba(var(--hp-primary-rgb), 0.34);
        color: var(--hp-primary) !important;
        font-size: 11px;
        font-weight: 600;
        text-decoration: none !important;
        cursor: pointer;
        transition: background-color .14s, color .14s, border-color .14s;
    }
    .hp-cfg-btn:hover {
        background: var(--hp-primary);
        border-color: var(--hp-primary);
        color: #fff !important;
    }
    .hp-kind-configured {
        background: rgba(var(--hp-primary-rgb), 0.16);
        color: var(--hp-primary);
        border: 1px solid rgba(var(--hp-primary-rgb), 0.38);
    }
    .hp-kind-setup {
        background: rgba(245, 158, 11, 0.14);
        color: #fbbf24;
        border: 1px solid rgba(245, 158, 11, 0.36);
    }
    .hp-cfg-backdrop {
        display: none;
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.68);
        backdrop-filter: blur(4px);
        z-index: 1090;
    }
    .hp-cfg-backdrop.is-open { display: block; }
    .hp-cfg-drawer {
        position: fixed;
        top: 0;
        right: 0;
        bottom: 0;
        width: min(470px, 100vw);
        background: #101012;
        border-left: 1px solid rgba(255, 255, 255, 0.10);
        box-shadow: -24px 0 70px rgba(0, 0, 0, 0.72);
        z-index: 1100;
        display: flex;
        flex-direction: column;
        transform: translateX(100%);
        transition: transform .22s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .hp-cfg-drawer.is-open { transform: translateX(0); }
    .hp-cfg-head {
        padding: 18px 20px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        background: #0c0c0e;
    }
    .hp-cfg-body {
        flex: 1;
        overflow-y: auto;
        padding: 20px;
        display: flex;
        flex-direction: column;
        gap: 16px;
    }
    .hp-cfg-field { display: grid; gap: 6px; }
    .hp-cfg-label { font-size: 13.5px; font-weight: 600; color: #f4f4f5; }
    .hp-cfg-help { font-size: 12px; color: #a1a1aa; line-height: 1.4; }
    .hp-cfg-input {
        width: 100%;
        height: 40px;
        padding: 0 12px;
        border-radius: 9px;
        background: #09090a !important;
        border: 1px solid rgba(255, 255, 255, 0.12) !important;
        color: #fff !important;
        font-size: 13.5px;
    }
    textarea.hp-cfg-input {
        height: auto;
        min-height: 88px;
        padding: 10px 12px;
        resize: vertical;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 12.5px;
    }
    .hp-cfg-foot {
        padding: 14px 20px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
        background: #0c0c0e;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
    }
</style>

{{-- Top Quick Module Cards (matching Stark Addons Manager layout) --}}
<div class="hp-am-hero">
    <a href="{{ route('admin.theme') }}" class="hp-am-tile">
        <span class="hp-am-tile-icon"><i class="fa fa-paint-brush"></i></span>
        <div>
            <div class="hp-am-tile-title">Admin Theme</div>
            <div class="hp-am-tile-desc">Colors, custom Google Fonts, logo artwork, aurora, stars &amp; globe.</div>
        </div>
    </a>
    <a href="{{ route('admin.overloads') }}" class="hp-am-tile">
        <span class="hp-am-tile-icon"><i class="fa fa-heartbeat"></i></span>
        <div>
            <div class="hp-am-tile-title">Resource Monitor</div>
            <div class="hp-am-tile-desc">Spot overloading servers across every node in real time.</div>
        </div>
    </a>
    <a href="{{ route('admin.logs.admin') }}" class="hp-am-tile">
        <span class="hp-am-tile-icon"><i class="fa fa-history"></i></span>
        <div>
            <div class="hp-am-tile-title">Admin Logs</div>
            <div class="hp-am-tile-desc">Filterable audit stream of theme, addon, and admin changes.</div>
        </div>
    </a>
    <a href="{{ route('admin.logs.servers') }}" class="hp-am-tile">
        <span class="hp-am-tile-icon"><i class="fa fa-plus-square"></i></span>
        <div>
            <div class="hp-am-tile-title">Server Create Logs</div>
            <div class="hp-am-tile-desc">Track every server created, creator metadata, and limits.</div>
        </div>
    </a>
    <a href="{{ route('admin.settings') }}" class="hp-am-tile">
        <span class="hp-am-tile-icon"><i class="fa fa-wrench"></i></span>
        <div>
            <div class="hp-am-tile-title">Panel Settings</div>
            <div class="hp-am-tile-desc">Company name, 2FA policy, SMTP mail, and reCAPTCHA keys.</div>
        </div>
    </a>
    <a href="{{ route('admin.api.index') }}" class="hp-am-tile">
        <span class="hp-am-tile-icon"><i class="fa fa-gamepad"></i></span>
        <div>
            <div class="hp-am-tile-title">Application API</div>
            <div class="hp-am-tile-desc">API keys for Discord bots, billing panels, and automation.</div>
        </div>
    </a>
    <a href="{{ route('admin.databases') }}" class="hp-am-tile">
        <span class="hp-am-tile-icon"><i class="fa fa-database"></i></span>
        <div>
            <div class="hp-am-tile-title">Databases</div>
            <div class="hp-am-tile-desc">Manage database hosts for game servers and imports.</div>
        </div>
    </a>
    <a href="{{ route('admin.nodes') }}" class="hp-am-tile">
        <span class="hp-am-tile-icon"><i class="fa fa-sitemap"></i></span>
        <div>
            <div class="hp-am-tile-title">Nodes &amp; Allocations</div>
            <div class="hp-am-tile-desc">Configure Wings daemons, memory limits, and IP ports.</div>
        </div>
    </a>
    <a href="{{ route('admin.servers') }}" class="hp-am-tile">
        <span class="hp-am-tile-icon"><i class="fa fa-server"></i></span>
        <div>
            <div class="hp-am-tile-title">Servers</div>
            <div class="hp-am-tile-desc">Create, inspect, suspend, or configure client servers.</div>
        </div>
    </a>
</div>

{{-- Inline Core Settings Controls --}}
<div class="hp-am-cfg-grid">
    <div class="hp-am-cfg-card">
        <div style="font-size:15px;font-weight:700;color:#fff;">Minecraft Utilities (Live Tab)</div>
        <div class="hp-am-cfg-row">
            <div><div style="font-size:13.5px;font-weight:600;color:#fff;">Enable Mc Utils Server Tab</div><div style="font-size:12px;color:#a1a1aa;">Shows Players, Plugins, Mods, Versions &amp; URL Pull</div></div>
            <button type="button" class="hp-switch" data-addon="mcUtilsEnabled"><span class="hp-switch-thumb"></span></button>
        </div>
        <div class="hp-am-cfg-row">
            <div><div style="font-size:13.5px;font-weight:600;color:#fff;">Minecraft Player Manager</div><div style="font-size:12px;color:#a1a1aa;">Inventory, health, gamemode, OPs &amp; bans</div></div>
            <button type="button" class="hp-switch" data-addon="playerManager"><span class="hp-switch-thumb"></span></button>
        </div>
        <div class="hp-am-cfg-row">
            <div><div style="font-size:13.5px;font-weight:600;color:#fff;">3D Flip Cards</div><div style="font-size:12px;color:#a1a1aa;">Spin vertical server cards on hover</div></div>
            <button type="button" class="hp-switch" data-addon="flipCards"><span class="hp-switch-thumb"></span></button>
        </div>
        <div class="hp-am-cfg-row">
            <div><div style="font-size:13.5px;font-weight:600;color:#fff;">Server Sorter Bar</div><div style="font-size:12px;color:#a1a1aa;">Floating filter &amp; view switcher on Dashboard</div></div>
            <button type="button" class="hp-switch" data-addon="serverSorter"><span class="hp-switch-thumb"></span></button>
        </div>
    </div>

    <div class="hp-am-cfg-card">
        <div style="font-size:15px;font-weight:700;color:#fff;">User Access &amp; Security</div>
        <div class="hp-am-cfg-row">
            <div><div style="font-size:13.5px;font-weight:600;color:#fff;">User Registration</div><div style="font-size:12px;color:#a1a1aa;">Enforced on /auth/register &amp; Login UI</div></div>
            <button type="button" class="hp-switch" data-addon="allowUserRegistration"><span class="hp-switch-thumb"></span></button>
        </div>
        <div class="hp-am-cfg-row">
            <div><div style="font-size:13.5px;font-weight:600;color:#fff;">Allow Email Edits</div><div style="font-size:12px;color:#a1a1aa;">Controls account email editing in Account Settings</div></div>
            <button type="button" class="hp-switch" title="Allow Email Edits" data-addon="allowEmailChange"><span class="hp-switch-thumb"></span></button>
        </div>
        <div class="hp-am-cfg-row" style="display:grid;gap:6px;">
            <div style="font-size:13px;font-weight:600;color:#fff;">Turnstile Site Key <span style="font-size:11px;color:#fbbf24;font-weight:500;">(set Secret Key in Configure below)</span></div>
            <input type="text" id="hp-turnstile-key" class="form-control" placeholder="0x4AAAAAAA..." style="font-family:monospace;font-size:12.5px;">
        </div>
    </div>

    <div class="hp-am-cfg-card">
        <div style="font-size:15px;font-weight:700;color:#fff;">Dashboard Notice Banner</div>
        <div class="hp-am-cfg-row">
            <div><div style="font-size:13.5px;font-weight:600;color:#fff;">Display Notice</div><div style="font-size:12px;color:#a1a1aa;">Shown to every client above servers</div></div>
            <button type="button" class="hp-switch" id="hp-notice-toggle"><span class="hp-switch-thumb"></span></button>
        </div>
        <input type="text" id="hp-am-notice-title" class="form-control" placeholder="Announcement title..." style="font-size:13.5px;">
        <div style="display:flex;gap:8px;">
            <input type="text" id="hp-am-notice-body" class="form-control" placeholder="Short message for users..." style="font-size:13.5px;">
            <select id="hp-am-notice-type" class="form-control" style="max-width:110px;font-size:13px;">
                <option value="info">Info</option>
                <option value="success">Success</option>
                <option value="warning">Warn</option>
                <option value="danger">Alert</option>
            </select>
        </div>
    </div>
</div>

{{-- Full Searchable Addon Manager Table --}}
<div class="hp-am-panel">
    <div class="hp-am-head">
        <div>
            <div style="font-size:18px;font-weight:700;color:#fff;">Addons <span id="hp-am-count" style="font-size:13.5px;color:var(--hp-primary);font-weight:600;margin-left:8px;"></span></div>
        </div>
        <div style="position:relative;width:min(320px, 100%);">
            <i class="fa fa-search" style="position:absolute;left:13px;top:50%;transform:translateY(-50%);color:#71717a;"></i>
            <input type="text" id="hp-am-search" class="hp-am-search" placeholder="Search addons...">
        </div>
    </div>

    <div class="hp-am-tabs" id="hp-am-tabs"></div>

    <div class="hp-table-wrap">
        <table class="hp-am-table">
            <thead>
                <tr>
                    <th style="min-width:250px;">Addon</th>
                    <th>What it does</th>
                    <th style="width:130px;text-align:center;">Status</th>
                    <th style="width:90px;text-align:center;">Eggs</th>
                </tr>
            </thead>
            <tbody id="hp-am-tbody"></tbody>
        </table>
    </div>

    <div style="padding:13px 20px;font-size:12.5px;color:#a1a1aa;background:rgba(8,8,9,0.5);">
        <strong style="color:#4ade80;">LIVE</strong> addons work directly inside ThunderCloud.
        <strong style="color:#fbbf24;">NEEDS SETUP</strong> means you must open <strong>Configure</strong> to add your own API keys, OAuth tokens, domain, or server URLs.
        <strong style="color:#d4d4d8;">COMPANION</strong> entries store toggles and config for external game plugins/daemons.
    </div>
</div>

<div class="hp-addons-bar">
    <div id="hp-addon-status" style="font-size:14px;color:#e4e4e7;font-weight:500;">All changes saved</div>
    <div style="display:flex;gap:10px;">
        <button type="button" id="hp-addon-reset" class="btn btn-default" style="padding:8px 16px;font-size:13.5px;">Restore Defaults</button>
        <button type="button" id="hp-addon-save" class="btn btn-primary" style="padding:8px 22px;font-size:13.5px;font-weight:600;">Save Changes</button>
    </div>
</div>

{{-- Per-Addon Configuration Slide-Over Drawer --}}
<div id="hp-cfg-backdrop" class="hp-cfg-backdrop"></div>
<aside id="hp-cfg-drawer" class="hp-cfg-drawer" aria-hidden="true">
    <div class="hp-cfg-head">
        <div style="display:flex;align-items:center;gap:12px;min-width:0;">
            <span class="hp-addon-icon" id="hp-cfg-icon"><i class="fa fa-cog"></i></span>
            <div style="min-width:0;">
                <div id="hp-cfg-title" style="font-size:17px;font-weight:700;color:#fff;line-height:1.25;">Configure Addon</div>
                <div id="hp-cfg-badges" style="display:flex;align-items:center;gap:6px;margin-top:4px;flex-wrap:wrap;"></div>
            </div>
        </div>
        <button type="button" id="hp-cfg-close" class="btn btn-default" style="width:36px;height:36px;padding:0;border-radius:9px;" aria-label="Close"><i class="fa fa-times"></i></button>
    </div>
    <div class="hp-cfg-body" id="hp-cfg-body"></div>
    <div class="hp-cfg-foot">
        <button type="button" id="hp-cfg-reset" class="btn btn-default" style="padding:7px 14px;font-size:13px;">Reset</button>
        <div style="display:flex;gap:8px;">
            <button type="button" id="hp-cfg-cancel" class="btn btn-default" style="padding:7px 14px;font-size:13px;">Cancel</button>
            <button type="button" id="hp-cfg-save" class="btn btn-primary" style="padding:7px 18px;font-size:13px;font-weight:600;">Save Configuration</button>
        </div>
    </div>
</aside>
@endsection

@section('footer-scripts')
@parent
<script>
(function () {
    var CSRF = document.querySelector('meta[name="_token"]')?.getAttribute('content') || '';
    var PREFS = @json($prefs);
    var CATALOG = @json($catalog);
    var CATEGORIES = @json($categories);
    var CONFIG_SCHEMAS = @json($configSchemas);
    var ROUTES = {
        'admin.theme': @json(route('admin.theme')),
        'admin.overloads': @json(route('admin.overloads')),
        'admin.settings': @json(route('admin.settings')),
        'admin.settings.mail': @json(route('admin.settings.mail')),
        'admin.databases': @json(route('admin.databases')),
        'admin.nodes': @json(route('admin.nodes')),
        'admin.servers': @json(route('admin.servers'))
    };
    PREFS.addons = PREFS.addons || {};
    PREFS.addons.catalog = PREFS.addons.catalog || {};
    PREFS.addons.configs = (PREFS.addons.configs && !Array.isArray(PREFS.addons.configs)) ? PREFS.addons.configs : {};

    var activeDrawerItem = null;
    var activeDrawerDraft = {};

    var activeCategory = 'all';
    var searchQuery = '';

    function esc(s) {
        return String(s || '').replace(/[&<>"']/g, function (c) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
        });
    }

    function markDirty() {
        document.getElementById('hp-addon-status').textContent = 'You have unsaved changes — click Save Changes to publish.';
    }

    function getState(item) {
        if (item.configKey && typeof PREFS.addons[item.configKey] === 'boolean') {
            return PREFS.addons[item.configKey];
        }
        if (typeof PREFS.addons.catalog[item.id] === 'boolean') {
            return PREFS.addons.catalog[item.id];
        }
        return !!item.default;
    }

    function hasRequiredOwnerSetup(item) {
        if (!item.ownerSetup) return true;
        var cfg = (PREFS.addons.configs && PREFS.addons.configs[item.id]) || {};
        var req = Array.isArray(item.requiredKeys) ? item.requiredKeys : [];
        if (!req.length) return Object.keys(cfg).length > 0;
        return req.every(function (k) {
            var v = (item.id === 'cloudflare-turnstile' && k === 'siteKey')
                ? (cfg[k] || PREFS.addons.turnstileSiteKey)
                : cfg[k];
            return v !== undefined && v !== null && String(v).trim() !== '';
        });
    }

    function setState(item, val) {
        PREFS.addons.catalog[item.id] = !!val;
        if (item.configKey) {
            PREFS.addons[item.configKey] = !!val;
        }
        if (item.id === 'dashboard-notices') {
            PREFS.noticeEnabled = !!val;
        }
        renderAll();
        var msg = item.name + (val ? ' enabled!' : ' disabled!');
        if (val && item.ownerSetup && !hasRequiredOwnerSetup(item)) {
            msg = item.name + ' enabled — open Configure to enter required owner keys/settings.';
        }
        save({ prefs: PREFS }, msg);
    }

    function renderTabs() {
        var wrap = document.getElementById('hp-am-tabs');
        wrap.innerHTML = '';
        Object.keys(CATEGORIES).forEach(function (key) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'hp-am-tab' + (activeCategory === key ? ' is-active' : '');
            b.textContent = CATEGORIES[key];
            b.onclick = function () { activeCategory = key; renderAll(); };
            wrap.appendChild(b);
        });
    }

    function renderTable() {
        var tbody = document.getElementById('hp-am-tbody');
        var q = searchQuery.trim().toLowerCase();
        var enabledTotal = 0;
        CATALOG.forEach(function (it) { if (getState(it)) enabledTotal++; });
        document.getElementById('hp-am-count').textContent = enabledTotal + ' / ' + CATALOG.length + ' enabled';

        var filtered = CATALOG.filter(function (it) {
            if (activeCategory === 'live' && it.status !== 'live') return false;
            if (activeCategory === 'owner_setup' && !it.ownerSetup) return false;
            if (activeCategory !== 'all' && activeCategory !== 'live' && activeCategory !== 'owner_setup' && it.category !== activeCategory) return false;
            if (!q) return true;
            return (it.name + ' ' + it.description + ' ' + it.eggs + ' ' + it.category).toLowerCase().indexOf(q) !== -1;
        });

        tbody.innerHTML = '';
        if (!filtered.length) {
            var tr = document.createElement('tr');
            tr.innerHTML = '<td colspan="4" style="text-align:center;color:#a1a1aa;padding:30px;font-size:14px;">No addons matched your search.</td>';
            tbody.appendChild(tr);
            return;
        }

        filtered.forEach(function (item) {
            var on = getState(item);
            var tr = document.createElement('tr');
            var badgeHtml = item.badge ? '<span class="hp-flagship-pill">' + esc(item.badge) + '</span>' : '';
            var kindHtml = item.status === 'live'
                ? '<span class="hp-kind-pill hp-kind-live">LIVE</span>'
                : '<span class="hp-kind-pill hp-kind-companion">COMPANION</span>';
            var hasCfg = PREFS.addons.configs && PREFS.addons.configs[item.id] && Object.keys(PREFS.addons.configs[item.id]).length > 0;
            var ownerDone = hasRequiredOwnerSetup(item);
            var setupHtml = '';
            if (item.ownerSetup && !ownerDone) {
                setupHtml = '<span class="hp-kind-pill hp-kind-setup">NEEDS SETUP</span>';
            } else if (hasCfg || (item.ownerSetup && ownerDone)) {
                setupHtml = '<span class="hp-kind-pill hp-kind-configured">CONFIGURED</span>';
            }
            var routeHref = (item.route && ROUTES[item.route])
                ? ROUTES[item.route] + (item.routeTab ? ('?tab=' + encodeURIComponent(item.routeTab)) : '')
                : '';
            var cfgControl = routeHref
                ? '<a href="' + esc(routeHref) + '" class="hp-cfg-btn">Configure &rarr;</a>'
                : '<button type="button" class="hp-cfg-btn hp-open-cfg">Configure &rarr;</button>';

            tr.innerHTML =
                '<td><div style="display:flex;align-items:center;gap:12px;">' +
                    '<span class="hp-addon-icon"><i class="fa ' + esc(item.icon) + '"></i></span>' +
                    '<div><div style="font-size:14.5px;font-weight:700;color:#fff;line-height:1.25;">' + esc(item.name) + '</div>' +
                    '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin-top:5px;">' + badgeHtml + kindHtml + setupHtml + cfgControl + '</div></div>' +
                '</div></td>' +
                '<td style="font-size:13.5px;color:#d4d4d8;line-height:1.45;">' + esc(item.description) + '</td>' +
                '<td style="text-align:center;"><button type="button" class="hp-state-btn" data-on="' + (on ? 'true' : 'false') + '">' + (on ? 'ENABLED' : 'DISABLED') + '</button></td>' +
                '<td style="text-align:center;font-size:13px;font-weight:600;color:#e4e4e7;">' + esc(item.eggs) + '</td>';

            tr.querySelector('.hp-state-btn').onclick = function () { setState(item, !on); };
            var openBtn = tr.querySelector('.hp-open-cfg');
            if (openBtn) openBtn.onclick = function () { openConfigDrawer(item); };
            tbody.appendChild(tr);
        });
    }

    function renderControls() {
        document.querySelectorAll('[data-addon]').forEach(function (b) {
            b.setAttribute('data-on', PREFS.addons[b.getAttribute('data-addon')] ? 'true' : 'false');
        });
        document.getElementById('hp-turnstile-key').value = PREFS.addons.turnstileSiteKey || '';
        document.getElementById('hp-notice-toggle').setAttribute('data-on', PREFS.noticeEnabled ? 'true' : 'false');
        document.getElementById('hp-am-notice-title').value = PREFS.noticeTitle || '';
        document.getElementById('hp-am-notice-body').value = PREFS.noticeBody || '';
        document.getElementById('hp-am-notice-type').value = PREFS.noticeType || 'info';
    }

    function renderAll() {
        renderControls();
        renderTabs();
        renderTable();
    }

    document.querySelectorAll('[data-addon]').forEach(function (b) {
        b.onclick = function () {
            var k = b.getAttribute('data-addon');
            PREFS.addons[k] = !PREFS.addons[k];
            CATALOG.forEach(function (it) { if (it.configKey === k) PREFS.addons.catalog[it.id] = PREFS.addons[k]; });
            renderAll();
            save({ prefs: PREFS }, 'Saved addon setting!');
        };
    });
    document.getElementById('hp-notice-toggle').onclick = function () {
        PREFS.noticeEnabled = !PREFS.noticeEnabled;
        PREFS.addons.catalog['dashboard-notices'] = PREFS.noticeEnabled;
        renderAll();
        save({ prefs: PREFS }, 'Saved notice visibility!');
    };
    document.getElementById('hp-turnstile-key').addEventListener('input', function (e) {
        PREFS.addons.turnstileSiteKey = e.target.value;
        PREFS.addons.configs['cloudflare-turnstile'] = Object.assign({}, PREFS.addons.configs['cloudflare-turnstile'] || {}, { siteKey: e.target.value });
        markDirty();
    });
    document.getElementById('hp-am-notice-title').addEventListener('input', function (e) { PREFS.noticeTitle = e.target.value; markDirty(); });
    document.getElementById('hp-am-notice-body').addEventListener('input', function (e) { PREFS.noticeBody = e.target.value; markDirty(); });
    document.getElementById('hp-am-notice-type').addEventListener('change', function (e) { PREFS.noticeType = e.target.value; markDirty(); });
    document.getElementById('hp-am-search').addEventListener('input', function (e) { searchQuery = e.target.value; renderTable(); });

    function openConfigDrawer(item) {
        activeDrawerItem = item;
        var saved = (PREFS.addons.configs && PREFS.addons.configs[item.id]) || {};
        var schema = CONFIG_SCHEMAS[item.id] || [];
        activeDrawerDraft = {
            _enabled: getState(item),
            _noticeType: PREFS.noticeType || 'info',
            _noticeTitle: PREFS.noticeTitle || '',
            _noticeBody: PREFS.noticeBody || '',
        };
        schema.forEach(function (field) {
            if (Object.prototype.hasOwnProperty.call(saved, field.key)) {
                activeDrawerDraft[field.key] = saved[field.key];
            } else {
                activeDrawerDraft[field.key] = field.default;
            }
        });
        if (item.id === 'cloudflare-turnstile' && PREFS.addons.turnstileSiteKey) {
            activeDrawerDraft.siteKey = PREFS.addons.turnstileSiteKey;
        }

        document.getElementById('hp-cfg-icon').innerHTML = '<i class="fa ' + esc(item.icon) + '"></i>';
        document.getElementById('hp-cfg-title').textContent = item.name;
        document.getElementById('hp-cfg-badges').innerHTML =
            (item.status === 'live'
                ? '<span class="hp-kind-pill hp-kind-live">LIVE</span>'
                : '<span class="hp-kind-pill hp-kind-companion">COMPANION</span>') +
            '<span style="font-size:12px;color:#a1a1aa;">Eggs: ' + esc(item.eggs) + '</span>';

        var body = document.getElementById('hp-cfg-body');
        body.innerHTML = '';

        // Description & Status Note
        var desc = document.createElement('div');
        desc.style.cssText = 'font-size:13.5px;color:#d4d4d8;line-height:1.5;padding:12px 14px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);';
        var setupBanner = '';
        if (item.ownerSetup && !hasRequiredOwnerSetup(item)) {
            setupBanner = '<div style="margin-top:7px;font-size:12px;color:#fbbf24;">Owner setup required: fill in your credentials/settings below and click Save Configuration.</div>';
        }
        desc.innerHTML = esc(item.description) +
            '<div style="margin-top:7px;font-size:12px;color:' + (item.status === 'live' ? '#4ade80' : '#a1a1aa') + ';">' +
            (item.status === 'live'
                ? 'Live built-in addon — saved settings apply directly to the client panel.'
                : 'Saved securely in the database. Secret tokens/API keys are never sent to client browsers.') +
            '</div>' + setupBanner;
        body.appendChild(desc);

        // Enable / Disable Toggle
        var enRow = document.createElement('div');
        enRow.className = 'hp-am-cfg-row';
        var isOn = !!activeDrawerDraft._enabled;
        enRow.innerHTML = '<div><div style="font-size:14px;font-weight:600;color:#fff;">Addon Enabled</div><div style="font-size:12px;color:#a1a1aa;">Toggle this addon on or off panel-wide</div></div>' +
            '<button type="button" class="hp-switch" id="hp-cfg-enabled-sw" data-on="' + (isOn ? 'true' : 'false') + '"><span class="hp-switch-thumb"></span></button>';
        var swBtn = enRow.querySelector('#hp-cfg-enabled-sw');
        swBtn.onclick = function () {
            var next = swBtn.getAttribute('data-on') !== 'true';
            swBtn.setAttribute('data-on', next ? 'true' : 'false');
            activeDrawerDraft._enabled = next;
        };
        body.appendChild(enRow);

        // Shortcut fields for Dashboard Notices
        if (item.id === 'dashboard-notices') {
            var noticeWrap = document.createElement('div');
            noticeWrap.style.cssText = 'display:grid;gap:12px;';
            noticeWrap.innerHTML =
                '<div class="hp-cfg-field"><label class="hp-cfg-label">Notice Style</label><select class="hp-cfg-input" id="hp-d-ntype"><option value="info">Info</option><option value="success">Success</option><option value="warning">Warning</option><option value="danger">Alert</option></select></div>' +
                '<div class="hp-cfg-field"><label class="hp-cfg-label">Notice Title</label><input type="text" class="hp-cfg-input" id="hp-d-ntitle" placeholder="Scheduled Maintenance"></div>' +
                '<div class="hp-cfg-field"><label class="hp-cfg-label">Notice Message</label><textarea class="hp-cfg-input" id="hp-d-nbody" placeholder="Short announcement for all clients..."></textarea></div>';
            noticeWrap.querySelector('#hp-d-ntype').value = activeDrawerDraft._noticeType || 'info';
            noticeWrap.querySelector('#hp-d-ntitle').value = activeDrawerDraft._noticeTitle || '';
            noticeWrap.querySelector('#hp-d-nbody').value = activeDrawerDraft._noticeBody || '';
            noticeWrap.querySelector('#hp-d-ntype').onchange = function (e) { activeDrawerDraft._noticeType = e.target.value; };
            noticeWrap.querySelector('#hp-d-ntitle').oninput = function (e) { activeDrawerDraft._noticeTitle = e.target.value; };
            noticeWrap.querySelector('#hp-d-nbody').oninput = function (e) { activeDrawerDraft._noticeBody = e.target.value; };
            body.appendChild(noticeWrap);
        }

        // Shortcut links for Account Registration, Email Editor & Database Import/Export
        if (item.id === 'account-registration' && ROUTES['admin.settings']) {
            var regLink = document.createElement('a');
            regLink.href = ROUTES['admin.settings'];
            regLink.className = 'btn btn-default';
            regLink.style.cssText = 'font-size:13px;padding:8px 14px;width:fit-content;';
            regLink.innerHTML = '<i class="fa fa-wrench"></i> Open Panel Settings &rarr;';
            body.appendChild(regLink);
        }
        if (item.id === 'email-editor' && ROUTES['admin.settings.mail']) {
            var mailLink = document.createElement('a');
            mailLink.href = ROUTES['admin.settings.mail'];
            mailLink.className = 'btn btn-default';
            mailLink.style.cssText = 'font-size:13px;padding:8px 14px;width:fit-content;';
            mailLink.innerHTML = '<i class="fa fa-envelope-o"></i> Open Panel SMTP / Mail Settings &rarr;';
            body.appendChild(mailLink);
        }
        if (item.id === 'database-import-export' && ROUTES['admin.databases']) {
            var dbLink = document.createElement('a');
            dbLink.href = ROUTES['admin.databases'];
            dbLink.className = 'btn btn-default';
            dbLink.style.cssText = 'font-size:13px;padding:8px 14px;width:fit-content;';
            dbLink.innerHTML = '<i class="fa fa-database"></i> Manage Database Hosts &rarr;';
            body.appendChild(dbLink);
        }

        // Dynamic schema fields
        schema.forEach(function (field) {
            var val = activeDrawerDraft[field.key];
            if (field.type === 'toggle') {
                var row = document.createElement('div');
                row.className = 'hp-am-cfg-row';
                row.innerHTML = '<div><div class="hp-cfg-label">' + esc(field.label) + '</div>' + (field.help ? '<div class="hp-cfg-help">' + esc(field.help) + '</div>' : '') + '</div>' +
                    '<button type="button" class="hp-switch" data-on="' + (val ? 'true' : 'false') + '"><span class="hp-switch-thumb"></span></button>';
                var tBtn = row.querySelector('.hp-switch');
                tBtn.onclick = function () {
                    var next = tBtn.getAttribute('data-on') !== 'true';
                    tBtn.setAttribute('data-on', next ? 'true' : 'false');
                    activeDrawerDraft[field.key] = next;
                };
                body.appendChild(row);
                return;
            }

            var wrap = document.createElement('div');
            wrap.className = 'hp-cfg-field';
            var lbl = document.createElement('label');
            lbl.className = 'hp-cfg-label';
            lbl.textContent = field.label;
            wrap.appendChild(lbl);

            var inp;
            if (field.type === 'textarea') {
                inp = document.createElement('textarea');
                inp.className = 'hp-cfg-input';
                inp.placeholder = field.placeholder || '';
                inp.value = val == null ? '' : String(val);
                inp.oninput = function (e) { activeDrawerDraft[field.key] = e.target.value; };
                wrap.appendChild(inp);
            } else if (field.type === 'select') {
                inp = document.createElement('select');
                inp.className = 'hp-cfg-input';
                Object.keys(field.options || {}).forEach(function (optVal) {
                    var o = document.createElement('option');
                    o.value = optVal;
                    o.textContent = field.options[optVal];
                    inp.appendChild(o);
                });
                inp.value = val == null ? String(field.default || '') : String(val);
                inp.onchange = function (e) { activeDrawerDraft[field.key] = e.target.value; };
                wrap.appendChild(inp);
            } else if (field.type === 'password') {
                var pwRow = document.createElement('div');
                pwRow.style.cssText = 'display:flex;gap:8px;align-items:center;';
                inp = document.createElement('input');
                inp.type = 'password';
                inp.className = 'hp-cfg-input';
                inp.placeholder = field.placeholder || '';
                inp.autocomplete = 'new-password';
                inp.value = val == null ? '' : String(val);
                inp.oninput = function (e) { activeDrawerDraft[field.key] = e.target.value; };
                var eyeBtn = document.createElement('button');
                eyeBtn.type = 'button';
                eyeBtn.className = 'btn btn-default';
                eyeBtn.style.cssText = 'height:40px;width:42px;padding:0;flex-shrink:0;border-radius:9px;';
                eyeBtn.innerHTML = '<i class="fa fa-eye"></i>';
                eyeBtn.onclick = function () {
                    var show = inp.type === 'password';
                    inp.type = show ? 'text' : 'password';
                    eyeBtn.innerHTML = show ? '<i class="fa fa-eye-slash"></i>' : '<i class="fa fa-eye"></i>';
                };
                pwRow.appendChild(inp);
                pwRow.appendChild(eyeBtn);
                wrap.appendChild(pwRow);
            } else {
                inp = document.createElement('input');
                inp.type = field.type === 'number' ? 'number' : 'text';
                inp.className = 'hp-cfg-input';
                inp.placeholder = field.placeholder || '';
                if (field.type === 'number') {
                    if (field.min !== undefined) inp.min = field.min;
                    if (field.max !== undefined) inp.max = field.max;
                }
                inp.value = val == null ? '' : String(val);
                inp.oninput = function (e) {
                    activeDrawerDraft[field.key] = field.type === 'number'
                        ? (e.target.value === '' ? '' : Number(e.target.value))
                        : e.target.value;
                };
                wrap.appendChild(inp);
            }

            if (field.help) {
                var help = document.createElement('div');
                help.className = 'hp-cfg-help';
                help.textContent = field.help;
                wrap.appendChild(help);
            }
            body.appendChild(wrap);
        });

        document.getElementById('hp-cfg-backdrop').classList.add('is-open');
        var drawer = document.getElementById('hp-cfg-drawer');
        drawer.classList.add('is-open');
        drawer.setAttribute('aria-hidden', 'false');
    }

    function closeConfigDrawer() {
        activeDrawerItem = null;
        document.getElementById('hp-cfg-backdrop').classList.remove('is-open');
        var drawer = document.getElementById('hp-cfg-drawer');
        drawer.classList.remove('is-open');
        drawer.setAttribute('aria-hidden', 'true');
    }

    document.getElementById('hp-cfg-close').onclick = closeConfigDrawer;
    document.getElementById('hp-cfg-cancel').onclick = closeConfigDrawer;
    document.getElementById('hp-cfg-backdrop').onclick = closeConfigDrawer;
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && activeDrawerItem) closeConfigDrawer(); });

    document.getElementById('hp-cfg-reset').onclick = function () {
        if (!activeDrawerItem) return;
        PREFS.addons.configs[activeDrawerItem.id] = null;
        if (activeDrawerItem.id === 'cloudflare-turnstile') {
            PREFS.addons.turnstileSiteKey = '';
            PREFS.addons.turnstileEnabled = false;
            PREFS.addons.catalog['cloudflare-turnstile'] = false;
        }
        if (activeDrawerItem.id === 'dashboard-notices') {
            PREFS.noticeType = 'info';
            PREFS.noticeTitle = '';
            PREFS.noticeBody = '';
        }
        var item = activeDrawerItem;
        save({ prefs: PREFS }, 'Reset configuration for ' + item.name + '.', function () {
            openConfigDrawer(item);
        });
    };

    document.getElementById('hp-cfg-save').onclick = function () {
        if (!activeDrawerItem) return;
        var item = activeDrawerItem;
        var nextEnabled = !!activeDrawerDraft._enabled;
        PREFS.addons.catalog[item.id] = nextEnabled;
        if (item.configKey) PREFS.addons[item.configKey] = nextEnabled;
        if (item.id === 'dashboard-notices') {
            PREFS.noticeEnabled = nextEnabled;
            PREFS.noticeType = activeDrawerDraft._noticeType || 'info';
            PREFS.noticeTitle = activeDrawerDraft._noticeTitle || '';
            PREFS.noticeBody = activeDrawerDraft._noticeBody || '';
        }
        var cleaned = {};
        (CONFIG_SCHEMAS[item.id] || []).forEach(function (field) {
            var v = activeDrawerDraft[field.key];
            if (field.type === 'toggle') {
                cleaned[field.key] = !!v;
            } else if (field.type === 'number') {
                if (v !== '' && v !== null && !isNaN(Number(v))) cleaned[field.key] = Number(v);
            } else if (typeof v === 'string' && v.trim() !== '') {
                cleaned[field.key] = v.trim();
            }
        });
        PREFS.addons.configs[item.id] = Object.keys(cleaned).length ? cleaned : null;
        if (item.id === 'cloudflare-turnstile') {
            PREFS.addons.turnstileSiteKey = cleaned.siteKey || '';
        }
        save({ prefs: PREFS }, 'Saved configuration for ' + item.name + '!', function () {
            closeConfigDrawer();
        });
    };

    function save(payload, okText, onDone) {
        document.getElementById('hp-addon-status').textContent = 'Saving...';
        fetch(@json(route('admin.addons.save')), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': CSRF, 'Accept': 'application/json' },
            body: JSON.stringify(payload)
        }).then(function (r) {
            return r.json().catch(function () { return {}; }).then(function (d) {
                if (!r.ok) throw new Error((d && d.message) || ('Save failed (HTTP ' + r.status + ').'));
                return d;
            });
        }).then(function (d) {
            if (d && d.prefs) {
                PREFS = d.prefs;
                PREFS.addons = PREFS.addons || {};
                PREFS.addons.catalog = PREFS.addons.catalog || {};
                PREFS.addons.configs = (PREFS.addons.configs && !Array.isArray(PREFS.addons.configs)) ? PREFS.addons.configs : {};
                try { localStorage.setItem('hyper-v1-prefs', JSON.stringify(PREFS)); } catch (e) {}
                renderAll();
                document.getElementById('hp-addon-status').textContent = okText;
                if (typeof onDone === 'function') onDone();
            }
        }).catch(function (err) {
            document.getElementById('hp-addon-status').textContent = (err && err.message) || 'Save failed.';
        });
    }

    document.getElementById('hp-addon-save').onclick = function () { save({ prefs: PREFS }, 'Saved to server database!'); };
    document.getElementById('hp-addon-reset').onclick = function () { save({ reset: true }, 'Restored Addon Manager defaults.'); };
    renderAll();
})();
</script>
@endsection
