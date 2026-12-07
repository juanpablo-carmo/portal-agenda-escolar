<?php

namespace App\Domains\Auth\Http\Payloads;

use Illuminate\Foundation\Http\FormRequest;

class UpdateUserRolePayload extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'role' => ['required', 'string', 'in:pendente,leitor,editor,administrador'],
        ];
    }
}
