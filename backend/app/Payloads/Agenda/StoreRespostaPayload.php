<?php

namespace App\Payloads\Agenda;

use CasaPublicadoraBrasileira\PortalUtils\Payloads\Payload as PortalPayload;
use Illuminate\Http\UploadedFile;

class StoreRespostaPayload extends PortalPayload
{
    public ?string $aluno_nome = null;

    public ?string $comentario = null;

    public ?UploadedFile $arquivo = null;

    public function rules(): array
    {
        return [
            'aluno_nome' => 'required|string|max:255',
            'comentario' => 'required|string',
            'arquivo' => 'nullable|file|max:10240',
        ];
    }
}
