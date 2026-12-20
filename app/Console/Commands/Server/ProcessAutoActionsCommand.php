<?php

namespace Pterodactyl\Console\Commands\Server;

use Carbon\CarbonImmutable;
use Illuminate\Console\Command;
use Pterodactyl\Facades\Activity;
use Pterodactyl\Models\ServerAutoAction;
use Pterodactyl\Services\Servers\SuspensionService;
use Pterodactyl\Services\Servers\ServerDeletionService;

class ProcessAutoActionsCommand extends Command
{
    protected $signature = 'p:server:process-auto-actions';

    protected $description = 'Process overdue automatic server suspend/delete expiry actions.';

    public function handle(SuspensionService $suspensionService, ServerDeletionService $deletionService): int
    {
        if (!ServerAutoAction::tableAvailable()) {
            return 0;
        }

        $now = CarbonImmutable::now();
        $due = ServerAutoAction::query()
            ->with('server')
            ->whereNull('executed_at')
            ->where('due_at', '<=', $now)
            ->orderBy('due_at')
            ->get();

        foreach ($due as $rule) {
            $server = $rule->server;
            if (!$server) {
                $rule->delete();
                continue;
            }

            try {
                if ($rule->action === ServerAutoAction::ACTION_DELETE) {
                    $name = $server->name;
                    $uuid = $server->uuid;
                    try {
                        Activity::event('admin:server.auto_delete')
                            ->property(['server_uuid' => $uuid, 'server_name' => $name, 'due_at' => $rule->due_at->toIso8601String()])
                            ->log('Auto-deleted expired server ' . $name);
                    } catch (\Throwable) {
                    }
                    $deletionService->withForce(true)->handle($server);
                    $this->line("Deleted expired server #{$server->id} ({$name})");
                } else {
                    if (!$server->isSuspended()) {
                        $suspensionService->toggle($server, SuspensionService::ACTION_SUSPEND);
                    }
                    $rule->executed_at = $now;
                    $rule->last_error = null;
                    $rule->save();
                    try {
                        Activity::event('admin:server.auto_suspend')
                            ->subject($server)
                            ->property(['server_uuid' => $server->uuid, 'server_name' => $server->name, 'due_at' => $rule->due_at->toIso8601String()])
                            ->log('Auto-suspended expired server ' . $server->name);
                    } catch (\Throwable) {
                    }
                    $this->line("Suspended expired server #{$server->id} ({$server->name})");
                }
            } catch (\Throwable $e) {
                $rule->last_error = mb_substr($e->getMessage(), 0, 500);
                $rule->save();
                $this->error("Failed auto-action for server #{$server->id}: " . $e->getMessage());
            }
        }

        return 0;
    }
}
