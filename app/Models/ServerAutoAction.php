<?php

namespace Pterodactyl\Models;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $server_id
 * @property string $action
 * @property \Carbon\CarbonImmutable $due_at
 * @property \Carbon\CarbonImmutable|null $executed_at
 * @property string|null $last_error
 * @property \Carbon\CarbonImmutable|null $created_at
 * @property \Carbon\CarbonImmutable|null $updated_at
 * @property \Pterodactyl\Models\Server $server
 */
class ServerAutoAction extends \Illuminate\Database\Eloquent\Model
{
    public const ACTION_NONE = 'none';
    public const ACTION_SUSPEND = 'suspend';
    public const ACTION_DELETE = 'delete';

    protected $table = 'server_auto_actions';

    protected $fillable = [
        'server_id',
        'action',
        'due_at',
        'executed_at',
        'last_error',
    ];

    protected $casts = [
        'due_at' => 'immutable_datetime',
        'executed_at' => 'immutable_datetime',
    ];

    public function server(): BelongsTo
    {
        return $this->belongsTo(Server::class);
    }

    public static function tableAvailable(): bool
    {
        try {
            return Schema::hasTable('server_auto_actions');
        } catch (\Throwable) {
            return false;
        }
    }

    public static function parseDueDate(?string $iso, ?string $local): ?CarbonImmutable
    {
        $raw = trim((string) ($iso ?: $local ?: ''));
        if ($raw === '') {
            return null;
        }

        try {
            if ($iso && trim($iso) !== '') {
                return CarbonImmutable::parse(trim($iso))->utc();
            }

            return CarbonImmutable::parse($raw, config('app.timezone', 'UTC'))->utc();
        } catch (\Throwable) {
            return null;
        }
    }

    public static function syncForServer(Server $server, ?string $action, ?string $dueIso, ?string $dueLocal): ?self
    {
        if (!self::tableAvailable()) {
            return null;
        }

        $act = strtolower(trim((string) $action));
        if (!in_array($act, [self::ACTION_SUSPEND, self::ACTION_DELETE], true)) {
            self::query()->where('server_id', $server->id)->delete();
            return null;
        }

        $dueAt = self::parseDueDate($dueIso, $dueLocal);
        if ($dueAt === null) {
            self::query()->where('server_id', $server->id)->delete();
            return null;
        }

        return self::query()->updateOrCreate(
            ['server_id' => $server->id],
            [
                'action' => $act,
                'due_at' => $dueAt,
                'executed_at' => null,
                'last_error' => null,
            ]
        );
    }
}
