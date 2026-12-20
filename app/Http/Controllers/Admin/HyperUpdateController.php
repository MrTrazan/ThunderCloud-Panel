<?php

namespace Pterodactyl\Http\Controllers\Admin;

use GuzzleHttp\Client;
use Illuminate\View\View;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Pterodactyl\Facades\Activity;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;

class HyperUpdateController extends Controller
{
    public const GITHUB_OWNER = 'MrTrazan';
    public const GITHUB_REPO = 'ThunderCloud-Panel';
    public const GITHUB_BRANCH = 'main';
    public const GITHUB_URL = 'https://github.com/MrTrazan/ThunderCloud-Panel';
    private const LAST_CHECK_KEY = 'settings::hyper:last_update_check';

    public function __construct(private SettingsRepositoryInterface $settings)
    {
    }

    /**
     * Render the PANEL-UPDATE status and GitHub updater check page.
     */
    public function index(Request $request): View
    {
        return view('admin.update', [
            'installed' => $this->getInstalledState(),
            'lastCheck' => $this->getLastCheck(),
            'repoUrl' => self::GITHUB_URL,
            'repoSlug' => self::GITHUB_OWNER . '/' . self::GITHUB_REPO,
            'branch' => self::GITHUB_BRANCH,
            'autoCheck' => $request->boolean('check'),
        ]);
    }

    /**
     * Fetch the latest commit state from GitHub and compare against the last update installed.
     */
    public function check(Request $request): JsonResponse
    {
        $installed = $this->getInstalledState();
        $checkedAt = now()->toIso8601String();

        $result = [
            'ok' => false,
            'status' => 'error',
            'status_label' => 'Check Failed',
            'message' => 'Could not reach GitHub right now.',
            'checked_at' => $checkedAt,
            'behind_by' => null,
            'ahead_by' => null,
            'installed' => $installed,
            'latest' => null,
            'commits' => [],
            'recent_commits' => [],
            'repo_url' => self::GITHUB_URL,
            'branch' => self::GITHUB_BRANCH,
        ];

        try {
            $client = new Client([
                'base_uri' => 'https://api.github.com/',
                'connect_timeout' => 5,
                'timeout' => 10,
                'headers' => [
                    'Accept' => 'application/vnd.github+json',
                    'User-Agent' => 'ThunderCloud-Panel-Updater/1.0',
                    'X-GitHub-Api-Version' => '2022-11-28',
                ],
            ]);

            $resp = $client->get(sprintf(
                'repos/%s/%s/commits?sha=%s&per_page=10',
                self::GITHUB_OWNER,
                self::GITHUB_REPO,
                urlencode(self::GITHUB_BRANCH)
            ));

            $rawCommits = json_decode((string) $resp->getBody(), true);
            if (!is_array($rawCommits) || empty($rawCommits)) {
                throw new \RuntimeException('GitHub returned an empty commit list for ' . self::GITHUB_BRANCH . '.');
            }

            $recent = [];
            foreach ($rawCommits as $c) {
                $sha = (string) ($c['sha'] ?? '');
                if ($sha === '') {
                    continue;
                }
                $fullMsg = (string) data_get($c, 'commit.message', '');
                $recent[] = [
                    'sha' => $sha,
                    'short_sha' => substr($sha, 0, 7),
                    'title' => strtok($fullMsg, "\r\n") ?: '(no commit message)',
                    'message' => $fullMsg,
                    'author' => (string) (data_get($c, 'commit.author.name') ?: data_get($c, 'author.login') ?: 'Unknown'),
                    'date' => (string) data_get($c, 'commit.author.date', ''),
                    'url' => (string) ($c['html_url'] ?? (self::GITHUB_URL . '/commit/' . $sha)),
                ];
            }

            if (empty($recent)) {
                throw new \RuntimeException('No valid commits found on branch ' . self::GITHUB_BRANCH . '.');
            }

            $latest = $recent[0];
            $result['ok'] = true;
            $result['latest'] = $latest;
            $result['recent_commits'] = $recent;

            $installedSha = strtolower((string) ($installed['commit'] ?? ''));
            $latestSha = strtolower((string) ($latest['sha'] ?? ''));

            if ($installedSha !== '' && ($installedSha === $latestSha || str_starts_with($latestSha, $installedSha))) {
                $result['status'] = 'up_to_date';
                $result['status_label'] = 'Up to Date';
                $result['behind_by'] = 0;
                $result['ahead_by'] = 0;
                $result['message'] = 'Your ThunderCloud panel is running the latest commit (' . $latest['short_sha'] . ') from GitHub.';
            } elseif ($installedSha !== '' && preg_match('/^[0-9a-f]{7,40}$/', $installedSha) === 1) {
                $compareResp = $client->get(sprintf(
                    'repos/%s/%s/compare/%s...%s',
                    self::GITHUB_OWNER,
                    self::GITHUB_REPO,
                    urlencode($installedSha),
                    urlencode(self::GITHUB_BRANCH)
                ));
                $compare = json_decode((string) $compareResp->getBody(), true);
                $cmpStatus = (string) ($compare['status'] ?? '');
                $behindBy = (int) ($compare['ahead_by'] ?? 0); // commits in main ahead of installed
                $aheadBy = (int) ($compare['behind_by'] ?? 0);

                $missingCommits = [];
                foreach ((array) ($compare['commits'] ?? []) as $mc) {
                    $mSha = (string) ($mc['sha'] ?? '');
                    if ($mSha === '') {
                        continue;
                    }
                    $mMsg = (string) data_get($mc, 'commit.message', '');
                    $missingCommits[] = [
                        'sha' => $mSha,
                        'short_sha' => substr($mSha, 0, 7),
                        'title' => strtok($mMsg, "\r\n") ?: '(no commit message)',
                        'author' => (string) (data_get($mc, 'commit.author.name') ?: data_get($mc, 'author.login') ?: 'Unknown'),
                        'date' => (string) data_get($mc, 'commit.author.date', ''),
                        'url' => (string) ($mc['html_url'] ?? (self::GITHUB_URL . '/commit/' . $mSha)),
                    ];
                }
                $result['commits'] = array_reverse($missingCommits);

                if ($cmpStatus === 'identical' || ($cmpStatus === 'ahead' && $behindBy === 0)) {
                    $result['status'] = 'up_to_date';
                    $result['status_label'] = 'Up to Date';
                    $result['behind_by'] = 0;
                    $result['ahead_by'] = $aheadBy;
                    $result['message'] = 'Your installed build (' . substr($installedSha, 0, 7) . ') matches GitHub main.';
                } elseif ($cmpStatus === 'behind') {
                    // Installed is ahead of GitHub main (unpublished local commits)
                    $result['status'] = 'ahead';
                    $result['status_label'] = 'Ahead of GitHub';
                    $result['behind_by'] = 0;
                    $result['ahead_by'] = $aheadBy;
                    $result['message'] = 'Installed commit (' . substr($installedSha, 0, 7) . ') is newer than GitHub main.';
                } else {
                    $result['status'] = 'update_available';
                    $result['status_label'] = 'Update Available';
                    $result['behind_by'] = max(1, $behindBy);
                    $result['ahead_by'] = $aheadBy;
                    $result['message'] = sprintf(
                        'Panel is %d commit%s behind GitHub main (installed %s, latest %s).',
                        max(1, $behindBy),
                        max(1, $behindBy) === 1 ? '' : 's',
                        substr($installedSha, 0, 7),
                        $latest['short_sha']
                    );
                }
            } else {
                $result['status'] = 'unknown_local';
                $result['status_label'] = 'Installed Version Unknown';
                $result['message'] = 'GitHub latest is ' . $latest['short_sha'] . ', but this panel has no .thundercloud-version or .git commit stamp yet.';
            }

            try {
                $this->settings->set(self::LAST_CHECK_KEY, json_encode($result, JSON_UNESCAPED_SLASHES));
            } catch (\Throwable) {
            }

            try {
                Activity::event('admin:panel.update_check')
                    ->property([
                        'status' => $result['status'],
                        'installed_commit' => $installed['short_commit'] ?: null,
                        'latest_commit' => $latest['short_sha'] ?? null,
                        'behind_by' => $result['behind_by'],
                    ])
                    ->log('Checked GitHub for ThunderCloud Panel updates (' . $result['status_label'] . ')');
            } catch (\Throwable) {
            }
        } catch (\Throwable $e) {
            $result['message'] = 'GitHub check failed: ' . $e->getMessage();
        }

        return new JsonResponse($result);
    }

    /**
     * Inspect installed version metadata from .thundercloud-version, .git refs, and assets manifest.json.
     */
    private function getInstalledState(): array
    {
        $commit = '';
        $message = '';
        $commitDate = '';
        $installedAt = '';
        $source = 'bundle';
        $branch = self::GITHUB_BRANCH;
        $repo = self::GITHUB_URL;

        // 1. Read .thundercloud-version written by install.sh / deploy scripts
        $stampPath = base_path('.thundercloud-version');
        $stampMtime = 0;
        if (is_file($stampPath) && is_readable($stampPath)) {
            $stampMtime = (int) (@filemtime($stampPath) ?: 0);
            $decoded = json_decode((string) @file_get_contents($stampPath), true);
            if (is_array($decoded)) {
                $c = trim((string) ($decoded['commit'] ?? ''));
                if (preg_match('/^[0-9a-f]{7,40}$/i', $c) === 1) {
                    $commit = strtolower($c);
                    $message = trim((string) ($decoded['message'] ?? ''));
                    $commitDate = trim((string) ($decoded['commit_date'] ?? ''));
                    $installedAt = trim((string) ($decoded['installed_at'] ?? ''));
                    $branch = trim((string) ($decoded['branch'] ?? $branch)) ?: $branch;
                    $repo = trim((string) ($decoded['repo'] ?? $repo)) ?: $repo;
                    $source = trim((string) ($decoded['source'] ?? 'installer')) ?: 'installer';
                }
            }
        }

        // 2. Compare against .git HEAD in pure PHP if this VDS is a git clone
        $gitSha = $this->readGitHeadSha();
        if ($gitSha !== null) {
            $gitMtime = (int) (@filemtime(base_path('.git/HEAD')) ?: 0);
            if ($commit === '' || $gitMtime > $stampMtime) {
                $commit = $gitSha['sha'];
                $branch = $gitSha['branch'] ?: $branch;
                if ($installedAt === '' && $gitMtime > 0) {
                    $installedAt = gmdate('c', $gitMtime);
                }
                $source = 'git';
            }
        }

        // 3. Read built bundle filename & timestamp from public/assets/manifest.json
        $bundle = '';
        $bundleUpdatedAt = '';
        $manifestPath = public_path('assets/manifest.json');
        if (is_file($manifestPath) && is_readable($manifestPath)) {
            $manifestMtime = (int) (@filemtime($manifestPath) ?: 0);
            if ($manifestMtime > 0) {
                $bundleUpdatedAt = gmdate('c', $manifestMtime);
                if ($installedAt === '') {
                    $installedAt = $bundleUpdatedAt;
                }
            }
            $manifest = json_decode((string) @file_get_contents($manifestPath), true);
            if (is_array($manifest)) {
                $mainEntry = $manifest['main.js'] ?? null;
                $src = is_array($mainEntry) ? ($mainEntry['src'] ?? '') : (is_string($mainEntry) ? $mainEntry : '');
                if (is_string($src) && $src !== '') {
                    $bundle = basename($src);
                }
            }
        }

        return [
            'commit' => $commit,
            'short_commit' => $commit !== '' ? substr($commit, 0, 7) : '',
            'message' => $message,
            'commit_date' => $commitDate,
            'installed_at' => $installedAt,
            'bundle' => $bundle,
            'bundle_updated_at' => $bundleUpdatedAt,
            'branch' => $branch,
            'repo' => $repo,
            'source' => $source,
            'base_version' => (string) config('app.version', 'unknown'),
        ];
    }

    /**
     * Read current commit SHA from .git without invoking shell commands.
     */
    private function readGitHeadSha(): ?array
    {
        $headPath = base_path('.git/HEAD');
        if (!is_file($headPath) || !is_readable($headPath)) {
            return null;
        }
        $raw = trim((string) @file_get_contents($headPath));
        if ($raw === '') {
            return null;
        }
        if (preg_match('/^[0-9a-f]{40}$/i', $raw) === 1) {
            return ['sha' => strtolower($raw), 'branch' => self::GITHUB_BRANCH];
        }
        if (str_starts_with($raw, 'ref: ')) {
            $ref = trim(substr($raw, 5));
            $refFile = base_path('.git/' . str_replace('/', DIRECTORY_SEPARATOR, $ref));
            $branch = basename($ref);
            if (is_file($refFile) && is_readable($refFile)) {
                $sha = trim((string) @file_get_contents($refFile));
                if (preg_match('/^[0-9a-f]{40}$/i', $sha) === 1) {
                    return ['sha' => strtolower($sha), 'branch' => $branch];
                }
            }
            $packed = base_path('.git/packed-refs');
            if (is_file($packed) && is_readable($packed)) {
                foreach (explode("\n", (string) @file_get_contents($packed)) as $line) {
                    $line = trim($line);
                    if ($line === '' || str_starts_with($line, '#') || str_starts_with($line, '^')) {
                        continue;
                    }
                    $parts = preg_split('/\s+/', $line, 2);
                    if (count($parts) === 2 && $parts[1] === $ref && preg_match('/^[0-9a-f]{40}$/i', $parts[0]) === 1) {
                        return ['sha' => strtolower($parts[0]), 'branch' => $branch];
                    }
                }
            }
        }

        return null;
    }

    private function getLastCheck(): ?array
    {
        try {
            $raw = $this->settings->get(self::LAST_CHECK_KEY);
            if (is_string($raw) && trim($raw) !== '') {
                $decoded = json_decode($raw, true);
                if (is_array($decoded)) {
                    return $decoded;
                }
            }
        } catch (\Throwable) {
        }

        return null;
    }
}
