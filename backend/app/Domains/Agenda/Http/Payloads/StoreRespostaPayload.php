<?php

namespace App\Domains\Agenda\Http\Payloads;

use App\Domains\Agenda\Payloads\StoreRespostaData;
use Illuminate\Foundation\Http\FormRequest;

class StoreRespostaPayload extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'aluno_nome' => ['required', 'string', 'max:255'],
            'comentario' => ['required', 'string'],
            'arquivo' => ['nullable', 'file', 'max:10240'],
        ];
    }

    public function toData(): StoreRespostaData
    {
        $data = $this->validated();

        return new StoreRespostaData(
            alunoNome: $data['aluno_nome'],
            comentario: $data['comentario'],
            arquivo: $this->file('arquivo'),
        );
    }
}
