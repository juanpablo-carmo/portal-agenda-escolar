<?php

namespace App\Domains\Auth\Http\Payloads;

use Illuminate\Foundation\Http\FormRequest;

class GoogleLoginPayload extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'code' => ['required', 'string', 'max:8192'],
        ];
    }
}
