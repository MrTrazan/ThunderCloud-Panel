<?php

namespace Pterodactyl\Http\Controllers\Admin\Servers;

use Illuminate\View\View;
use Pterodactyl\Models\Nest;
use Pterodactyl\Models\Node;
use Pterodactyl\Models\Location;
use Pterodactyl\Models\ServerAutoAction;
use Illuminate\Http\RedirectResponse;
use Pterodactyl\Facades\Activity;
use Prologue\Alerts\AlertsMessageBag;
use Pterodactyl\Support\AutoAllocationHelper;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Repositories\Eloquent\NestRepository;
use Pterodactyl\Repositories\Eloquent\NodeRepository;
use Pterodactyl\Http\Requests\Admin\ServerFormRequest;
use Pterodactyl\Services\Servers\ServerCreationService;

class CreateServerController extends Controller
{
    /**
     * CreateServerController constructor.
     */
    public function __construct(
        private AlertsMessageBag $alert,
        private NestRepository $nestRepository,
        private NodeRepository $nodeRepository,
        private ServerCreationService $creationService,
    ) {
    }

    /**
     * Displays the create server page.
     *
     * @throws \Pterodactyl\Exceptions\Repository\RecordNotFoundException
     */
    public function index(): View|RedirectResponse
    {
        $nodes = Node::all();
        if (count($nodes) < 1) {
            $this->alert->warning(trans('admin/server.alerts.node_required'))->flash();

            return redirect()->route('admin.nodes');
        }

        $nests = $this->nestRepository->getWithEggs();

        \JavaScript::put([
            'nodeData' => $this->nodeRepository->getNodesForServerCreation(),
            'nests' => $nests->map(function (Nest $item) {
                return array_merge($item->toArray(), [
                    'eggs' => $item->eggs->keyBy('id')->toArray(),
                ]);
            })->keyBy('id'),
        ]);

        return view('admin.servers.new', [
            'locations' => Location::all(),
            'nests' => $nests,
        ]);
    }

    /**
     * Create a new server on the remote system.
     *
     * @throws \Illuminate\Validation\ValidationException
     * @throws \Pterodactyl\Exceptions\DisplayException
     * @throws \Pterodactyl\Exceptions\Service\Deployment\NoViableAllocationException
     * @throws \Pterodactyl\Exceptions\Service\Deployment\NoViableNodeException
     * @throws \Throwable
     */
    public function store(ServerFormRequest $request): RedirectResponse
    {
        $autoAction = $request->input('auto_action', 'none');
        $autoActionIso = $request->input('auto_action_due_iso');
        $autoActionLocal = $request->input('auto_action_due_at');

        $data = $request->except(['_token', 'auto_action', 'auto_action_due_at', 'auto_action_due_iso', 'auto_allocate_port']);
        if (!empty($data['custom_image'])) {
            $data['image'] = $data['custom_image'];
            unset($data['custom_image']);
        }

        if (
            $request->boolean('auto_allocate_port')
            && empty($data['allocation_id'])
            && !empty($data['node_id'])
            && !$request->boolean('auto_deploy')
        ) {
            $data['allocation_id'] = AutoAllocationHelper::resolveOrCreate(
                (int) $data['node_id'],
                'Auto-allocated for ' . ($data['name'] ?? 'server')
            )->id;
        }

        $server = $this->creationService->handle($data);

        $savedAction = null;
        try {
            $savedAction = ServerAutoAction::syncForServer($server, $autoAction, $autoActionIso, $autoActionLocal);
        } catch (\Throwable) {
        }

        try {
            Activity::event('admin:server.create')
                ->subject($server)
                ->property([
                    'server_uuid' => $server->uuid,
                    'server_name' => $server->name,
                    'node_id' => $server->node_id,
                    'owner_id' => $server->owner_id,
                    'memory_mb' => $server->memory,
                    'disk_mb' => $server->disk,
                    'cpu' => $server->cpu,
                    'auto_action' => $savedAction?->action,
                    'auto_action_due_at' => $savedAction?->due_at?->toIso8601String(),
                ])
                ->log('Created server ' . $server->name);
        } catch (\Throwable) {
            // Never block server creation if audit logging fails.
        }

        $this->alert->success(trans('admin/server.alerts.server_created'))->flash();

        return new RedirectResponse('/admin/servers/view/' . $server->id);
    }
}
