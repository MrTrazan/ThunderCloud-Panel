<?php

namespace Pterodactyl\Http\Controllers\Auth;

use Ramsey\Uuid\Uuid;
use Illuminate\Http\Request;
use Pterodactyl\Models\User;
use Illuminate\Http\JsonResponse;
use Pterodactyl\Facades\Activity;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Contracts\Hashing\Hasher;
use Pterodactyl\Support\HyperThemeDefaults;
use Pterodactyl\Support\TurnstileVerifier;
use Pterodactyl\Notifications\AccountCreated;
use Pterodactyl\Contracts\Repository\UserRepositoryInterface;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;

class RegisterController extends AbstractLoginController
{
    public function __construct(
        private Hasher $hasher,
        private UserRepositoryInterface $repository,
        private SettingsRepositoryInterface $settings,
    ) {
        parent::__construct();
    }

    /**
     * Render the auth SPA shell for /auth/register when registration is enabled in Addon Settings.
     */
    public function index(): View|RedirectResponse
    {
        $prefs = HyperThemeDefaults::safeRead($this->settings);
        if (empty($prefs['addons']['allowUserRegistration'])) {
            return redirect()->route('auth.login');
        }

        return view('templates/auth.core');
    }

    /**
     * Register a new non-admin user account and log them into the panel.
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public function register(Request $request): JsonResponse
    {
        $prefs = HyperThemeDefaults::safeRead($this->settings);
        if (empty($prefs['addons']['allowUserRegistration'])) {
            return new JsonResponse([
                'errors' => [['code' => 'Forbidden', 'status' => '403', 'detail' => 'Account registration is currently disabled by an administrator.']],
            ], 403);
        }

        $turnstileError = TurnstileVerifier::verify($request->input('cf-turnstile-response'), $request, $this->settings);
        if ($turnstileError !== null) {
            return new JsonResponse([
                'errors' => [['code' => 'TurnstileError', 'status' => '422', 'detail' => $turnstileError]],
            ], 422);
        }
        $validated = $request->validate([
            'name_first' => ['required', 'string', 'max:191'],
            'name_last' => ['required', 'string', 'max:191'],
            'username' => ['required', 'string', 'min:1', 'max:191', 'alpha_dash', 'unique:users,username'],
            'email' => ['required', 'string', 'email', 'max:191', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        /** @var User $user */
        $user = $this->repository->create([
            'uuid' => Uuid::uuid4()->toString(),
            'email' => strtolower($validated['email']),
            'username' => $validated['username'],
            'name_first' => $validated['name_first'],
            'name_last' => $validated['name_last'],
            'password' => $this->hasher->make($validated['password']),
            'language' => config('app.locale', 'en'),
            'root_admin' => false,
            'use_totp' => false,
        ], true, true);

        // Send welcome email if SMTP is configured; do not fail registration on fresh VDS setups without mail.
        try {
            $user->notify(new AccountCreated($user));
        } catch (\Throwable) {
            // ignore mail transport failures during registration
        }

        Activity::event('user:user.create')
            ->subject($user)
            ->withRequestMetadata()
            ->property([
                'email' => $user->email,
                'username' => $user->username,
                'source' => 'self-register',
            ])
            ->log();

        return $this->sendLoginResponse($user, $request);
    }
}
