<?php

namespace Pterodactyl\Http\Controllers\Admin;

use Illuminate\Support\Str;
use Illuminate\View\View;
use Illuminate\Http\Request;
use Pterodactyl\Models\Server;
use Illuminate\Http\JsonResponse;
use Pterodactyl\Facades\Activity;
use Pterodactyl\Support\HyperAddonCatalog;
use Pterodactyl\Support\HyperThemeDefaults;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;

class HyperThemeController extends Controller
{
    public function __construct(private SettingsRepositoryInterface $settings)
    {
    }

    /**
     * Render the Admin Theme studio inside /admin.
     */
    public function theme(): View
    {
        $prefs = HyperThemeDefaults::safeRead($this->settings);
        $servers = Server::query()
            ->select(['id', 'uuid', 'uuidShort', 'name'])
            ->orderBy('name')
            ->limit(100)
            ->get()
            ->map(fn (Server $s) => [
                'id' => $s->uuidShort,
                'uuid' => $s->uuid,
                'name' => $s->name,
            ])
            ->values();

        $installedCommit = 'unknown';
        $versionFile = base_path('.thundercloud-version');
        if (is_file($versionFile)) {
            $decoded = json_decode((string) @file_get_contents($versionFile), true);
            if (is_array($decoded) && !empty($decoded['short_commit'])) {
                $installedCommit = (string) $decoded['short_commit'];
            }
        }

        return view('admin.theme', [
            'prefs' => $prefs,
            'fonts' => HyperAddonCatalog::ALLOWED_FONTS,
            'siteName' => config('app.name', 'ThunderCloud'),
            'servers' => $servers,
            'installedCommit' => $installedCommit,
            'mailInfo' => [
                'driver' => config('mail.default', 'smtp'),
                'fromAddress' => config('mail.from.address', 'noreply@example.com'),
                'fromName' => config('mail.from.name', config('app.name', 'ThunderCloud')),
            ],
        ]);
    }

    /**
     * Render the Addon Manager inside /admin.
     */
    public function addons(): View
    {
        return view('admin.addons', [
            'prefs' => HyperThemeDefaults::safeRead($this->settings),
            'catalog' => HyperAddonCatalog::all(),
            'categories' => HyperAddonCatalog::categories(),
            'configSchemas' => HyperAddonCatalog::configSchemas(),
            'siteName' => config('app.name', 'ThunderCloud'),
        ]);
    }

    /**
     * Save or reset the panel-wide Hyper V1 theme configuration (rootAdmin only via routes/admin.php).
     *
     * @throws \Pterodactyl\Exceptions\Model\DataValidationException
     */
    public function saveTheme(Request $request): JsonResponse
    {
        $current = HyperThemeDefaults::safeRead($this->settings);

        if ($request->boolean('reset')) {
            $next = HyperThemeDefaults::defaults();
            $next['addons'] = $current['addons'];
            $next['noticeEnabled'] = $current['noticeEnabled'];
            $next['noticeTitle'] = $current['noticeTitle'];
            $next['noticeBody'] = $current['noticeBody'];
            $next['noticeType'] = $current['noticeType'];
        } else {
            $payload = $request->input('prefs');
            if (!is_array($payload)) {
                $payload = $request->all();
            }
            $next = HyperThemeDefaults::sanitize($payload, $current);
        }

        $this->settings->set(HyperThemeDefaults::SETTINGS_KEY, json_encode($next, JSON_UNESCAPED_SLASHES));

        try {
            Activity::event($request->boolean('reset') ? 'admin:theme.reset' : 'admin:theme.update')
                ->property(['logoMode' => $next['logoMode'] ?? null, 'primary' => $next['colors']['primary'] ?? null])
                ->log($request->boolean('reset') ? 'Reset Admin Theme to defaults' : 'Updated Admin Theme settings');
        } catch (\Throwable) {
        }

        return new JsonResponse([
            'saved' => true,
            'prefs' => $next,
        ]);
    }

    /**
     * Save or reset Addon Settings inside /admin.
     *
     * @throws \Pterodactyl\Exceptions\Model\DataValidationException
     */
    public function saveAddons(Request $request): JsonResponse
    {
        $current = HyperThemeDefaults::safeRead($this->settings);

        if ($request->boolean('reset')) {
            $defaults = HyperThemeDefaults::defaults();
            $current['addons'] = $defaults['addons'];
            $current['noticeEnabled'] = $defaults['noticeEnabled'];
            $current['noticeTitle'] = $defaults['noticeTitle'];
            $current['noticeBody'] = $defaults['noticeBody'];
            $current['noticeType'] = $defaults['noticeType'];
            $next = $current;
        } else {
            $payload = $request->input('prefs');
            if (!is_array($payload)) {
                $payload = [
                    'addons' => is_array($request->input('addons')) ? $request->input('addons') : $request->all(),
                ];
                if ($request->has('logoMode')) {
                    $payload['logoMode'] = $request->input('logoMode');
                }
            }
            $next = HyperThemeDefaults::sanitize($payload, $current);
        }

        $this->settings->set(HyperThemeDefaults::SETTINGS_KEY, json_encode($next, JSON_UNESCAPED_SLASHES));

        try {
            Activity::event($request->boolean('reset') ? 'admin:addons.reset' : 'admin:addons.update')
                ->property(['enabledCount' => count(array_filter($next['addons']['catalog'] ?? []))])
                ->log($request->boolean('reset') ? 'Reset Addon Manager to defaults' : 'Updated Addon Manager settings');
        } catch (\Throwable) {
        }

        return new JsonResponse([
            'saved' => true,
            'prefs' => $next,
        ]);
    }

    /**
     * Store a custom logo or GIF uploaded from Admin Theme into public/themes/thundercloud/uploads/.
     */
    public function uploadLogo(Request $request): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:png,jpg,jpeg,gif,webp,ico', 'max:8192'],
        ]);

        $file = $request->file('file');
        $dir = public_path('themes/thundercloud/uploads');
        if (!is_dir($dir)) {
            @mkdir($dir, 0755, true);
        }

        $ext = match (strtolower((string) $file->guessExtension())) {
            'jpg', 'jpeg' => 'jpg',
            'gif' => 'gif',
            'webp' => 'webp',
            'ico' => 'ico',
            default => 'png',
        };
        $filename = Str::lower(Str::random(20)) . '.' . $ext;
        $file->move($dir, $filename);

        try {
            Activity::event('admin:theme.upload')
                ->property(['file' => $filename])
                ->log('Uploaded custom theme logo artwork');
        } catch (\Throwable) {
        }

        return new JsonResponse([
            'url' => '/themes/thundercloud/uploads/' . $filename,
        ]);
    }

    /**
     * Store a custom panel background image, GIF, or video uploaded from Admin Theme.
     */
    public function uploadBg(Request $request): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:png,jpg,jpeg,gif,webp,mp4,webm', 'max:20480'],
        ]);

        $file = $request->file('file');
        $dir = public_path('themes/thundercloud/uploads');
        if (!is_dir($dir)) {
            @mkdir($dir, 0755, true);
        }

        $guessed = strtolower((string) $file->guessExtension());
        $origExt = strtolower((string) $file->getClientOriginalExtension());
        $ext = match (true) {
            in_array($guessed, ['jpg', 'jpeg'], true) || in_array($origExt, ['jpg', 'jpeg'], true) => 'jpg',
            $guessed === 'gif' || $origExt === 'gif' => 'gif',
            $guessed === 'webp' || $origExt === 'webp' => 'webp',
            $guessed === 'mp4' || $origExt === 'mp4' => 'mp4',
            $guessed === 'webm' || $origExt === 'webm' => 'webm',
            default => 'png',
        };
        $type = in_array($ext, ['mp4', 'webm'], true) ? 'video' : 'image';
        $filename = 'bg_' . Str::lower(Str::random(18)) . '.' . $ext;
        $file->move($dir, $filename);

        try {
            Activity::event('admin:theme.upload_bg')
                ->property(['file' => $filename, 'type' => $type])
                ->log('Uploaded custom panel background');
        } catch (\Throwable) {
        }

        return new JsonResponse([
            'url' => '/themes/thundercloud/uploads/' . $filename,
            'type' => $type,
        ]);
    }
}
