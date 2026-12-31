<?php

namespace Pterodactyl\Http\Requests\Admin;

use Pterodactyl\Models\Server;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class ServerFormRequest extends AdminFormRequest
{
    /**
     * Rules to be applied to this request.
     */
    public function rules(): array
    {
        $rules = Server::getRules();
        $rules['description'][] = 'nullable';
        $rules['custom_image'] = 'sometimes|nullable|string';
        $rules['auto_action'] = 'sometimes|nullable|in:none,suspend,delete';
        $rules['auto_action_due_at'] = 'sometimes|nullable|date';
        $rules['auto_action_due_iso'] = 'sometimes|nullable|date';
        $rules['auto_allocate_port'] = 'sometimes|boolean';

        return $rules;
    }

    /**
     * Run validation after the rules above have been applied.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function ($validator) {
            $validator->sometimes('node_id', 'required|numeric|bail|exists:nodes,id', function ($input) {
                return !$input->auto_deploy;
            });

            $validator->sometimes('allocation_id', [
                'required',
                'numeric',
                'bail',
                Rule::exists('allocations', 'id')->where(function ($query) {
                    $query->where('node_id', $this->input('node_id'));
                    $query->whereNull('server_id');
                }),
            ], function ($input) {
                return !$input->auto_deploy && !filter_var($input->auto_allocate_port, FILTER_VALIDATE_BOOLEAN);
            });

            $validator->sometimes('allocation_additional.*', [
                'sometimes',
                'required',
                'numeric',
                Rule::exists('allocations', 'id')->where(function ($query) {
                    $query->where('node_id', $this->input('node_id'));
                    $query->whereNull('server_id');
                }),
            ], function ($input) {
                return !$input->auto_deploy;
            });

            if (in_array($this->input('auto_action'), ['suspend', 'delete'], true)) {
                $hasIso = trim((string) $this->input('auto_action_due_iso', '')) !== '';
                $hasLocal = trim((string) $this->input('auto_action_due_at', '')) !== '';
                if (!$hasIso && !$hasLocal) {
                    $validator->errors()->add('auto_action_due_at', 'Please select an expiry date and time for Auto Action.');
                }
            }
        });
    }
}
