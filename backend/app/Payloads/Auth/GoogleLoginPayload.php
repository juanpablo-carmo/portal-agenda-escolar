<?php

namespace App\Payloads\Auth;

use CasaPublicadoraBrasileira\PortalUtils\Payloads\Payload;

class GoogleLoginPayload extends Payload
{
    public ?string $code = null;

    public function rules(): array
    {
        return [
            'code' => 'required|string|max:8192',
        ];
    }
}
