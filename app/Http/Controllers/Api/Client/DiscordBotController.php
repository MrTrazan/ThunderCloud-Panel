<?php

namespace Pterodactyl\Http\Controllers\Api\Client;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Pterodactyl\Models\Egg;
use Pterodactyl\Models\Nest;
use Pterodactyl\Models\Node;
use Pterodactyl\Models\User;
use Pterodactyl\Models\Server;
use Pterodactyl\Models\EggVariable;
use Pterodactyl\Facades\Activity;
use Pterodactyl\Support\AutoAllocationHelper;
use Pterodactyl\Support\HyperThemeDefaults;
use Pterodactyl\Exceptions\DisplayException;
use Pterodactyl\Services\Servers\ServerCreationService;
use Pterodactyl\Transformers\Api\Client\ServerTransformer;
use Pterodactyl\Contracts\Repository\NestRepositoryInterface;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;

class DiscordBotController extends ClientApiController
{
    public function __construct(
        private SettingsRepositoryInterface $settings,
        private NestRepositoryInterface $nestRepository,
        private ServerCreationService $creationService,
    ) {
        parent::__construct();
    }

    /**
     * Return available Discord bot eggs, nodes, and quota configuration for the client.
     */
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $config = $this->resolveConfig();
        [$eggs, $eggIds] = $this->discoverBotEggs($config['botKeywords'], $user);

        $nodes = $this->accessibleNodes($user);
        $currentCount = empty($eggIds)
            ? 0
            : Server::query()
                ->where('owner_id', $user->id)
                ->whereIn('egg_id', $eggIds)
                ->count();

        $canCreate = $config['enabled']
            && ($user->root_admin || $config['allowClientBotCreation']);

        return new JsonResponse([
            'object' => 'discord_bot_catalog',
            'attributes' => [
                'enabled' => $config['enabled'],
                'can_create' => $canCreate,
                'allow_client_creation' => $config['allowClientBotCreation'],
                'is_admin' => (bool) $user->root_admin,
                'current_bot_count' => $currentCount,
                'limits' => [
                    'default_memory' => $config['defaultMemory'],
                    'default_disk' => $config['defaultDisk'],
                    'default_cpu' => $config['defaultCpu'],
                    'max_memory' => $user->root_admin ? 65536 : $config['maxMemory'],
                    'max_disk' => $user->root_admin ? 262144 : $config['maxDisk'],
                    'max_cpu' => $user->root_admin ? 1600 : $config['maxCpu'],
                    'max_bots_per_user' => $user->root_admin ? 0 : $config['maxBotsPerUser'],
                    'auto_start' => $config['autoStart'],
                ],
                'eggs' => $eggs,
                'nodes' => $nodes,
            ],
        ]);
    }

    /**
     * Provision a new Discord bot server using a matching bot egg and auto-allocated port.
     */
    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $config = $this->resolveConfig();

        if (!$config['enabled']) {
            return $this->errorResponse('Discord Bot Creator addon is currently disabled by an administrator.', 403);
        }

        if (!$user->root_admin && !$config['allowClientBotCreation']) {
            return $this->errorResponse('Only administrators are permitted to create new Discord bots on this panel.', 403);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:191'],
            'description' => ['nullable', 'string', 'max:500'],
            'egg_id' => ['required', 'integer'],
            'node_id' => ['required', 'integer'],
            'docker_image' => ['nullable', 'string', 'max:255'],
            'memory' => ['required', 'integer', 'min:64', 'max:65536'],
            'disk' => ['required', 'integer', 'min:256', 'max:524288'],
            'cpu' => ['required', 'integer', 'min:10', 'max:3200'],
            'start_on_completion' => ['nullable', 'boolean'],
            'environment' => ['nullable', 'array'],
        ]);

        [$eggCatalog, $eggIds, $eggModels] = $this->discoverBotEggs($config['botKeywords'], $user, true);

        $eggId = (int) $validated['egg_id'];
        if (!isset($eggModels[$eggId])) {
            return $this->errorResponse('The selected egg is not recognized as an enabled Discord bot runtime.', 422);
        }

        /** @var Egg $egg */
        $egg = $eggModels[$eggId];

        if (!$user->root_admin) {
            if ($config['maxBotsPerUser'] > 0) {
                $currentCount = empty($eggIds)
                    ? 0
                    : Server::query()
                        ->where('owner_id', $user->id)
                        ->whereIn('egg_id', $eggIds)
                        ->count();

                if ($currentCount >= $config['maxBotsPerUser']) {
                    return $this->errorResponse(
                        sprintf('You have reached the limit of %d Discord bot servers.', $config['maxBotsPerUser']),
                        403
                    );
                }
            }

            if ((int) $validated['memory'] > $config['maxMemory']) {
                return $this->errorResponse(
                    sprintf('Requested RAM (%d MB) exceeds the limit of %d MB.', (int) $validated['memory'], $config['maxMemory']),
                    422
                );
            }
            if ((int) $validated['disk'] > $config['maxDisk']) {
                return $this->errorResponse(
                    sprintf('Requested disk (%d MB) exceeds the limit of %d MB.', (int) $validated['disk'], $config['maxDisk']),
                    422
                );
            }
            if ((int) $validated['cpu'] > $config['maxCpu']) {
                return $this->errorResponse(
                    sprintf('Requested CPU (%d%%) exceeds the limit of %d%%.', (int) $validated['cpu'], $config['maxCpu']),
                    422
                );
            }
        }

        $nodeQuery = Node::query()
            ->where('id', (int) $validated['node_id'])
            ->where('maintenance_mode', false);
        if (!$user->root_admin) {
            $nodeQuery->where('public', true);
        }

        $node = $nodeQuery->first();
        if (!$node instanceof Node) {
            return $this->errorResponse('The selected node is unavailable or in maintenance mode.', 422);
        }

        $dockerImages = is_array($egg->docker_images) ? array_values($egg->docker_images) : [];
        $requestedImage = trim((string) ($validated['docker_image'] ?? ''));
        if ($requestedImage !== '' && ($user->root_admin || in_array($requestedImage, $dockerImages, true))) {
            $image = $requestedImage;
        } else {
            $image = !empty($dockerImages) ? (string) $dockerImages[0] : 'ghcr.io/pterodactyl/yolks:nodejs_20';
        }

        $environment = [];
        $submittedEnv = is_array($validated['environment'] ?? null) ? $validated['environment'] : [];
        foreach ($egg->variables as $variable) {
            /** @var EggVariable $variable */
            $key = (string) $variable->env_variable;
            $value = (string) ($variable->default_value ?? '');
            if (array_key_exists($key, $submittedEnv) && ($user->root_admin || $variable->user_editable)) {
                $value = is_scalar($submittedEnv[$key]) ? (string) $submittedEnv[$key] : '';
            }
            $environment[$key] = $value;
        }

        try {
            $allocation = AutoAllocationHelper::resolveOrCreate(
                (int) $node->id,
                'Discord Bot: ' . trim((string) $validated['name'])
            );

            $server = $this->creationService->handle([
                'name' => trim((string) $validated['name']),
                'description' => trim((string) ($validated['description'] ?? '')),
                'owner_id' => (int) $user->id,
                'node_id' => (int) $node->id,
                'allocation_id' => (int) $allocation->id,
                'nest_id' => (int) $egg->nest_id,
                'egg_id' => (int) $egg->id,
                'startup' => (string) $egg->startup,
                'image' => $image,
                'memory' => (int) $validated['memory'],
                'swap' => 0,
                'disk' => (int) $validated['disk'],
                'io' => 500,
                'cpu' => (int) $validated['cpu'],
                'oom_disabled' => false,
                'database_limit' => 0,
                'allocation_limit' => 1,
                'backup_limit' => 1,
                'start_on_completion' => array_key_exists('start_on_completion', $validated)
                    ? (bool) $validated['start_on_completion']
                    : $config['autoStart'],
                'environment' => $environment,
            ]);
        } catch (DisplayException $e) {
            return $this->errorResponse($e->getMessage(), 422);
        } catch (\Throwable $e) {
            return $this->errorResponse(
                'Failed to deploy Discord bot server: ' . ($e->getMessage() ?: 'check node/Wings connectivity.'),
                422
            );
        }

        try {
            Activity::event('server:bot.create')
                ->subject($server)
                ->property([
                    'egg' => $egg->name,
                    'node' => $node->name,
                    'allocation' => $allocation->ip . ':' . $allocation->port,
                ])
                ->log('Created Discord bot server via ThunderCloud Bot Creator');
        } catch (\Throwable) {
        }

        return new JsonResponse([
            'object' => 'discord_bot',
            'attributes' => [
                'id' => $server->uuidShort,
                'uuid' => $server->uuid,
                'name' => $server->name,
                'egg' => $egg->name,
                'node' => $node->name,
                'allocation' => $allocation->ip . ':' . $allocation->port,
            ],
            'server' => $this->fractal
                ->transformWith($this->getTransformer(ServerTransformer::class))
                ->item($server)
                ->toArray(),
        ], 201);
    }

    private function resolveConfig(): array
    {
        $prefs = HyperThemeDefaults::safeRead($this->settings);
        $catalogEnabled = (bool) ($prefs['addons']['catalog']['discord-bot-creator'] ?? true);
        $flagEnabled = (bool) ($prefs['addons']['discordBotCreator'] ?? $catalogEnabled);
        $cfg = is_array($prefs['addons']['configs']['discord-bot-creator'] ?? null)
            ? $prefs['addons']['configs']['discord-bot-creator']
            : [];

        return [
            'enabled' => $catalogEnabled && $flagEnabled,
            'allowClientBotCreation' => (bool) ($cfg['allowClientBotCreation'] ?? true),
            'defaultMemory' => max(64, (int) ($cfg['defaultMemory'] ?? 512)),
            'defaultDisk' => max(256, (int) ($cfg['defaultDisk'] ?? 2048)),
            'defaultCpu' => max(10, (int) ($cfg['defaultCpu'] ?? 100)),
            'maxMemory' => max(128, (int) ($cfg['maxMemory'] ?? 4096)),
            'maxDisk' => max(512, (int) ($cfg['maxDisk'] ?? 20480)),
            'maxCpu' => max(25, (int) ($cfg['maxCpu'] ?? 400)),
            'maxBotsPerUser' => max(0, (int) ($cfg['maxBotsPerUser'] ?? 5)),
            'botKeywords' => (string) ($cfg['botKeywords'] ?? 'discord, bot, python, node.js, nodejs, typescript, bun, deno'),
            'autoStart' => (bool) ($cfg['autoStart'] ?? true),
        ];
    }

    /**
     * Discover nests and eggs matching Discord bot runtimes.
     *
     * @return array{0: array<int, array<string, mixed>>, 1: array<int, int>, 2?: array<int, Egg>}
     */
    private function discoverBotEggs(string $keywordsRaw, User $user, bool $withModels = false): array
    {
        $keywords = array_values(array_filter(array_map(
            fn (string $word) => strtolower(trim($word)),
            explode(',', $keywordsRaw)
        )));

        if (empty($keywords)) {
            $keywords = ['discord', 'bot', 'python', 'node.js', 'nodejs'];
        }

        $nests = $this->nestRepository->getWithEggs();
        $eggs = [];
        $eggIds = [];
        $eggModels = [];

        foreach ($nests as $nest) {
            /** @var Nest $nest */
            $nestHaystack = strtolower($nest->name . ' ' . ($nest->description ?? ''));
            $nestMatches = $this->containsAny($nestHaystack, $keywords);

            foreach ($nest->eggs as $egg) {
                /** @var Egg $egg */
                $eggHaystack = strtolower(
                    $egg->name . ' ' . ($egg->description ?? '') . ' ' . ($egg->startup ?? '')
                );
                if (!$nestMatches && !$this->containsAny($eggHaystack, $keywords)) {
                    continue;
                }

                $dockerImages = is_array($egg->docker_images) ? $egg->docker_images : [];
                $eggIds[] = (int) $egg->id;
                $eggModels[(int) $egg->id] = $egg;

                $variables = $egg->variables
                    ->filter(fn (EggVariable $var) => $user->root_admin || (bool) $var->user_viewable)
                    ->map(fn (EggVariable $var) => [
                        'name' => (string) $var->name,
                        'description' => (string) ($var->description ?? ''),
                        'env_variable' => (string) $var->env_variable,
                        'default_value' => (string) ($var->default_value ?? ''),
                        'user_viewable' => (bool) $var->user_viewable,
                        'user_editable' => (bool) $var->user_editable,
                        'rules' => (string) ($var->rules ?? ''),
                        'required' => str_contains(strtolower((string) ($var->rules ?? '')), 'required'),
                    ])
                    ->values()
                    ->all();

                $eggs[] = [
                    'id' => (int) $egg->id,
                    'nest_id' => (int) $egg->nest_id,
                    'nest_name' => (string) $nest->name,
                    'name' => (string) $egg->name,
                    'description' => (string) ($egg->description ?? ''),
                    'startup' => (string) ($egg->startup ?? ''),
                    'docker_images' => $dockerImages,
                    'variables' => $variables,
                ];
            }
        }

        if ($withModels) {
            return [$eggs, $eggIds, $eggModels];
        }

        return [$eggs, $eggIds];
    }

    private function accessibleNodes(User $user): array
    {
        $query = Node::query()
            ->where('maintenance_mode', false)
            ->orderBy('id')
            ->with('location');

        if (!$user->root_admin) {
            $query->where('public', true);
        }

        return $query->get()->map(fn (Node $node) => [
            'id' => (int) $node->id,
            'name' => (string) $node->name,
            'location' => (string) ($node->location?->short ?: $node->location?->long ?: ''),
            'fqdn' => (string) $node->fqdn,
            'public' => (bool) $node->public,
        ])->values()->all();
    }

    private function containsAny(string $haystack, array $keywords): bool
    {
        foreach ($keywords as $keyword) {
            if ($keyword !== '' && str_contains($haystack, $keyword)) {
                return true;
            }
        }

        return false;
    }

    private function errorResponse(string $detail, int $status): JsonResponse
    {
        return new JsonResponse([
            'errors' => [
                [
                    'code' => 'DiscordBotCreationError',
                    'status' => (string) $status,
                    'detail' => $detail,
                ],
            ],
        ], $status);
    }
}
