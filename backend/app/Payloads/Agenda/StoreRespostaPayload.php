<?php

namespace App\Payloads\Agenda;

use App\Domains\Agenda\Payloads\StoreRespostaData;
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

    public function toData(): StoreRespostaData
    {
        return new StoreRespostaData(
            alunoNome: (string) $this->aluno_nome,
            comentario: (string) $this->comentario,
            arquivo: $this->arquivo,
        );
    }
}
