@extends('layouts.admin')

@section('title')
    PANEL-UPDATE
@endsection

@section('content-header')
    <h1 style="font-size:26px;font-weight:700;">PANEL-UPDATE</h1>
    <ol class="breadcrumb" style="font-size:13px;">
        <li><a href="{{ route('admin.index') }}">Admin</a></li>
        <li class="active">PANEL-UPDATE</li>
    </ol>
@endsection

@section('content')
<style>
    .hp-up-hero {
        background: #111011;
        border: 1px solid rgba(255, 255, 255, 0.09);
        border-radius: 14px;
        padding: 22px 24px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 18px;
        flex-wrap: wrap;
        margin-bottom: 18px;
    }
    .hp-up-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 14px;
        border-radius: 999px;
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.03em;
    }
    .hp-up-badge--ok { background: rgba(34, 197, 94, 0.16); border: 1px solid rgba(34, 197, 94, 0.5); color: #86efac; }
    .hp-up-badge--warn { background: rgba(245, 158, 11, 0.16); border: 1px solid rgba(245, 158, 11, 0.55); color: #fde68a; }
    .hp-up-badge--err { background: rgba(239, 68, 68, 0.16); border: 1px solid rgba(239, 68, 68, 0.5); color: #fca5a5; }
    .hp-up-badge--idle { background: rgba(255, 255, 255, 0.07); border: 1px solid rgba(255, 255, 255, 0.14); color: #d4d4d8; }
    .hp-up-btn {
        background: var(--hp-primary);
        border: 1px solid var(--hp-primary);
        color: #fff;
        font-weight: 700;
        font-size: 14px;
        padding: 11px 22px;
        border-radius: 10px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 9px;
        transition: opacity .15s, transform .12s;
    }
    .hp-up-btn:hover { opacity: 0.92; transform: translateY(-1px); color: #fff; }
    .hp-up-btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }
    .hp-up-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 16px;
        margin-bottom: 18px;
    }
    @media (max-width: 900px) { .hp-up-grid { grid-template-columns: 1fr; } }
    .hp-up-card {
        background: #121112;
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 13px;
        padding: 20px;
        display: grid;
        gap: 12px;
    }
    .hp-up-kv {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 9px 12px;
        border-radius: 9px;
        background: rgba(9, 8, 9, 0.78);
        border: 1px solid rgba(255, 255, 255, 0.05);
        font-size: 13px;
        flex-wrap: wrap;
    }
    .hp-up-k { color: #a1a1aa; font-weight: 500; }
    .hp-up-v { color: #fff; font-weight: 600; word-break: break-all; }
    .hp-up-commit {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 11px 14px;
        border-radius: 10px;
        background: rgba(9, 8, 9, 0.75);
        border: 1px solid rgba(255, 255, 255, 0.06);
        flex-wrap: wrap;
    }
    .hp-up-cmd {
        background: #080708;
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        padding: 12px 14px;
        font-family: monospace;
        font-size: 12.5px;
        color: #e4e4e7;
        overflow-x: auto;
        white-space: nowrap;
    }
</style>

<div class="hp-up-hero">
    <div style="display:grid;gap:8px;min-width:240px;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span id="hp-up-badge" class="hp-up-badge hp-up-badge--idle">
                <i class="fa fa-github"></i> Ready
            </span>
            <span id="hp-up-checked-at" style="font-size:12.5px;color:#a1a1aa;"></span>
        </div>
        <div id="hp-up-summary" style="font-size:15px;font-weight:600;color:#fff;line-height:1.45;">
            Click PANEL-UPDATE to check your installed version against GitHub.
        </div>
    </div>

    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <button type="button" id="hp-up-btn" class="hp-up-btn">
            <i class="fa fa-refresh" id="hp-up-spin"></i>
            <span>PANEL-UPDATE</span>
        </button>
        <a href="{{ $repoUrl }}" target="_blank" rel="noopener noreferrer" class="btn btn-default" style="padding:10px 16px;border-radius:10px;font-weight:600;">
            <i class="fa fa-github"></i> Open GitHub
        </a>
    </div>
</div>

<div class="hp-up-grid">
    <div class="hp-up-card">
        <div style="font-size:16px;font-weight:700;color:#fff;"><i class="fa fa-server" style="color:var(--hp-primary);margin-right:8px;"></i>Last Update Installed</div>
        <div class="hp-up-kv">
            <span class="hp-up-k">Installed Commit</span>
            <span class="hp-up-v" id="hp-in-sha">{{ $installed['short_commit'] ?: 'Not stamped yet' }}</span>
        </div>
        <div class="hp-up-kv">
            <span class="hp-up-k">Last Installed Date</span>
            <span class="hp-up-v" id="hp-in-date">{{ $installed['installed_at'] ?: ($installed['bundle_updated_at'] ?: 'Unknown') }}</span>
        </div>
        <div class="hp-up-kv">
            <span class="hp-up-k">Commit Message</span>
            <span class="hp-up-v" id="hp-in-msg">{{ $installed['message'] ?: 'No commit note recorded' }}</span>
        </div>
        <div class="hp-up-kv">
            <span class="hp-up-k">Frontend Bundle</span>
            <span class="hp-up-v" id="hp-in-bundle">{{ $installed['bundle'] ?: 'Unknown' }}</span>
        </div>
        <div class="hp-up-kv">
            <span class="hp-up-k">Install Source / Base</span>
            <span class="hp-up-v">{{ strtoupper($installed['source'] ?: 'bundle') }} &middot; Pterodactyl {{ $installed['base_version'] }}</span>
        </div>
    </div>

    <div class="hp-up-card">
        <div style="font-size:16px;font-weight:700;color:#fff;"><i class="fa fa-github" style="color:var(--hp-primary);margin-right:8px;"></i>Latest on GitHub ({{ $branch }})</div>
        <div class="hp-up-kv">
            <span class="hp-up-k">Repository</span>
            <span class="hp-up-v"><a href="{{ $repoUrl }}" target="_blank" rel="noopener noreferrer" style="color:var(--hp-primary);">{{ $repoSlug }}</a></span>
        </div>
        <div class="hp-up-kv">
            <span class="hp-up-k">Latest Commit</span>
            <span class="hp-up-v" id="hp-gh-sha">—</span>
        </div>
        <div class="hp-up-kv">
            <span class="hp-up-k">Latest Author</span>
            <span class="hp-up-v" id="hp-gh-author">—</span>
        </div>
        <div class="hp-up-kv">
            <span class="hp-up-k">Published Date</span>
            <span class="hp-up-v" id="hp-gh-date">—</span>
        </div>
        <div class="hp-up-kv">
            <span class="hp-up-k">Latest Message</span>
            <span class="hp-up-v" id="hp-gh-msg">—</span>
        </div>
    </div>
</div>

<div class="hp-up-card" style="margin-bottom:18px;">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div style="font-size:16px;font-weight:700;color:#fff;">Recent GitHub Updates</div>
        <span id="hp-up-commit-count" style="font-size:12.5px;color:#a1a1aa;"></span>
    </div>
    <div id="hp-up-commits" style="display:grid;gap:8px;">
        <div style="color:#a1a1aa;font-size:13.5px;">Click <strong>PANEL-UPDATE</strong> to load recent updates from GitHub.</div>
    </div>
</div>

<div class="hp-up-card">
    <div style="font-size:16px;font-weight:700;color:#fff;"><i class="fa fa-terminal" style="color:var(--hp-primary);margin-right:8px;"></i>Update Command</div>
    <div class="hp-up-cmd">curl -fsSL https://raw.githubusercontent.com/MrTrazan/ThunderCloud-Panel/main/install.sh | sudo bash -s -- --update</div>
</div>

<script>
(function () {
    var CHECK_URL = @json(route('admin.update.check'));
    var CSRF = @json(csrf_token());
    var INITIAL = @json($lastCheck);
    var AUTO_CHECK = @json($autoCheck);

    function esc(s) {
        return String(s || '').replace(/[&<>"']/g, function (c) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
        });
    }

    function fmtDate(iso) {
        if (!iso) return 'Unknown';
        var d = new Date(iso);
        if (isNaN(d.getTime())) return iso;
        return d.toLocaleString();
    }

    function humanTitle(sha, raw) {
        var map = {
            'ff29a14': 'Added Auto Action expiry dates on server create + fixed live addons',
            '3bd245a': 'Faster panel loading & smoother 3D card hover animations',
            '0f2f5f6': 'Updated GitHub links to ThunderCloud-Panel + added PANEL-UPDATE button',
            'b9fb0b8': 'Fixed theme color inputs, addon drawer cancel & email toggle bugs',
            '286036b': 'Cleaned up theme stylesheet & helper comments',
            '90f0d9d': 'Added Configure drawer for addons',
            '0d1410e': 'Renamed Reset button to Restart + added console text replacer',
            'f86f9ec': 'Added Auto Backup scheduler card in Server Backups',
            '0e0e680': 'Updated README',
            '7e00872': 'Big Hyper V1 release: theme studio, Addon Manager, Mc Utils & logs',
            '70c4465': 'Fixed missing storage/framework folders on fresh setup',
            '3093e36': 'Fixed .gitignore so .env.example stays included',
        };
        var shortSha = String(sha || '').slice(0, 7).toLowerCase();
        if (map[shortSha]) return map[shortSha];
        return String(raw || '').trim() || 'Panel update';
    }

    function renderResult(data) {
        if (!data || typeof data !== 'object') return;
        var badge = document.getElementById('hp-up-badge');
        var cls = 'hp-up-badge--idle';
        var icon = 'fa-github';
        if (data.status === 'up_to_date' || data.status === 'ahead') {
            cls = 'hp-up-badge--ok';
            icon = 'fa-check-circle';
        } else if (data.status === 'update_available' || data.status === 'unknown_local') {
            cls = 'hp-up-badge--warn';
            icon = 'fa-exclamation-triangle';
        } else if (data.status === 'error') {
            cls = 'hp-up-badge--err';
            icon = 'fa-times-circle';
        }
        badge.className = 'hp-up-badge ' + cls;
        badge.innerHTML = '<i class="fa ' + icon + '"></i> ' + esc(data.status_label || 'Checked');

        document.getElementById('hp-up-summary').textContent = data.message || '';
        document.getElementById('hp-up-checked-at').textContent = data.checked_at ? ('Last checked: ' + fmtDate(data.checked_at)) : '';

        if (data.installed) {
            if (data.installed.short_commit) document.getElementById('hp-in-sha').textContent = data.installed.short_commit;
            document.getElementById('hp-in-date').textContent = fmtDate(data.installed.installed_at || data.installed.bundle_updated_at);
            if (data.installed.message) document.getElementById('hp-in-msg').textContent = data.installed.message;
            if (data.installed.bundle) document.getElementById('hp-in-bundle').textContent = data.installed.bundle;
        }

        if (data.latest) {
            var latestTitle = humanTitle(data.latest.short_sha, data.latest.title || data.latest.message);
            document.getElementById('hp-gh-sha').innerHTML = '<a href="' + esc(data.latest.url) + '" target="_blank" rel="noopener noreferrer" style="color:var(--hp-primary);">' + esc(data.latest.short_sha) + '</a>';
            document.getElementById('hp-gh-author').textContent = data.latest.author || 'Unknown';
            document.getElementById('hp-gh-date').textContent = fmtDate(data.latest.date);
            document.getElementById('hp-gh-msg').textContent = latestTitle;
        }

        if (data.installed && data.installed.message) {
            document.getElementById('hp-in-msg').textContent = humanTitle(data.installed.short_commit, data.installed.message);
        }

        var list = (data.commits && data.commits.length) ? data.commits : (data.recent_commits || []);
        var wrap = document.getElementById('hp-up-commits');
        document.getElementById('hp-up-commit-count').textContent = (data.commits && data.commits.length)
            ? (data.commits.length + ' update(s) ready')
            : (list.length ? ('Last ' + list.length + ' updates') : '');

        if (!list.length) {
            wrap.innerHTML = '<div style="color:#a1a1aa;font-size:13.5px;">No updates returned from GitHub.</div>';
            return;
        }
        var installedSha = (data.installed && data.installed.commit) ? String(data.installed.commit).toLowerCase() : '';
        wrap.innerHTML = list.map(function (c) {
            var isCurrent = installedSha && String(c.sha || '').toLowerCase() === installedSha;
            var tag = isCurrent
                ? '<span style="padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(34,197,94,0.16);color:#86efac;border:1px solid rgba(34,197,94,0.45);">INSTALLED</span>'
                : '';
            var msg = humanTitle(c.short_sha, c.title || c.message);
            return '<div class="hp-up-commit">' +
                '<div style="min-width:0;display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
                    '<a href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer" style="font-family:monospace;font-weight:700;color:var(--hp-primary);background:rgba(var(--hp-primary-rgb),0.12);padding:3px 8px;border-radius:6px;">' + esc(c.short_sha) + '</a>' +
                    '<span style="color:#fff;font-weight:600;font-size:13.5px;">' + esc(msg) + '</span>' +
                    tag +
                '</div>' +
                '<div style="font-size:12px;color:#a1a1aa;">' + esc(c.author) + ' &middot; ' + esc(fmtDate(c.date)) + '</div>' +
            '</div>';
        }).join('');
    }

    function runCheck() {
        var btn = document.getElementById('hp-up-btn');
        var spin = document.getElementById('hp-up-spin');
        btn.disabled = true;
        spin.classList.add('fa-spin');
        document.getElementById('hp-up-summary').textContent = 'Checking GitHub...';

        fetch(CHECK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': CSRF, 'Accept': 'application/json' },
            body: JSON.stringify({})
        }).then(function (r) {
            return r.json().catch(function () { return {}; }).then(function (d) {
                if (!r.ok) throw new Error((d && d.message) || ('HTTP ' + r.status));
                return d;
            });
        }).then(function (d) {
            renderResult(d);
        }).catch(function (err) {
            renderResult({
                status: 'error',
                status_label: 'Check Failed',
                message: (err && err.message) || 'Could not reach GitHub.',
                checked_at: new Date().toISOString()
            });
        }).finally(function () {
            btn.disabled = false;
            spin.classList.remove('fa-spin');
        });
    }

    document.getElementById('hp-up-btn').onclick = runCheck;
    if (INITIAL) renderResult(INITIAL);
    if (AUTO_CHECK || !INITIAL) runCheck();
})();
</script>
@endsection
