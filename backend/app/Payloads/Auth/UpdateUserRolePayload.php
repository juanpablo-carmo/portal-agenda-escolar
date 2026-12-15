<?php

namespace App\Payloads\Auth;

use CasaPublicadoraBrasileira\PortalUtils\Payloads\Payload;

class UpdateUserRolePayload extends Payload
{
    public ?string $role = null;

    public function rules(): array
    {
        return [
            'role' => 'required|string|in:pendente,leitor,editor,administrador',
        ];
    }
}
