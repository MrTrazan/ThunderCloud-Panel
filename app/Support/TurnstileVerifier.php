<?php

namespace Pterodactyl\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;

class TurnstileVerifier
{
    /**
     * Verify a Cloudflare Turnstile token when Turnstile is enabled AND both Site Key
     * and Secret Key have been configured by an administrator in Addon Manager.
     *
     * Returns null when verification passes or Turnstile is not fully active; returns an error string otherwise.
     */
    public static function verify(?string $token, Request $request, SettingsRepositoryInterface $settings): ?string
    {
        $prefs = HyperThemeDefaults::safeRead($settings);
        if (empty($prefs['addons']['turnstileEnabled'])) {
            return null;
        }

        $cfg = is_array($prefs['addons']['configs']['cloudflare-turnstile'] ?? null)
            ? $prefs['addons']['configs']['cloudflare-turnstile']
            : [];

        $siteKey = trim((string) ($cfg['siteKey'] ?? ($prefs['addons']['turnstileSiteKey'] ?? '')));
        $secretKey = trim((string) ($cfg['secretKey'] ?? ''));

        // Only enforce server-side verification once the owner has entered both keys.
        if ($siteKey === '' || $secretKey === '') {
            return null;
        }

        $responseToken = trim((string) $token);
        if ($responseToken === '') {
            return 'Please complete the Cloudflare Turnstile verification.';
        }

        try {
            $resp = Http::asForm()
                ->timeout(6)
                ->post('https://challenges.cloudflare.com/turnstile/v0/siteverify', [
                    'secret' => $secretKey,
                    'response' => $responseToken,
                    'remoteip' => $request->ip(),
                ]);

            if ($resp->successful() && $resp->json('success') === true) {
                return null;
            }

            return 'Cloudflare Turnstile verification failed. Please try again.';
        } catch (\Throwable) {
            return 'Unable to reach Cloudflare Turnstile for verification. Please try again.';
        }
    }
}
