<?php

namespace App\Domains\Agenda\Http\Payloads;

use App\Domains\Agenda\Payloads\StoreAgendaData;
use Illuminate\Foundation\Http\FormRequest;

class StoreAgendaPayload extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'perfil_id' => ['required', 'integer', 'exists:perfis,id'],
            'titulo' => ['required', 'string', 'max:255'],
            'descricao' => ['nullable', 'string'],
            'data_evento' => ['required', 'date'],
            'status' => ['required', 'string'],
        ];
    }

    public function toData(): StoreAgendaData
    {
        $data = $this->validated();

        return new StoreAgendaData(
            perfilId: (int) $data['perfil_id'],
            titulo: $data['titulo'],
            descricao: $data['descricao'] ?? null,
            dataEvento: $data['data_evento'],
            status: $data['status'],
        );
    }
}
