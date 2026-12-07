<?php

namespace App\Payloads\Agenda;

use App\Domains\Agenda\Payloads\StoreAgendaData;
use CasaPublicadoraBrasileira\PortalUtils\Payloads\Payload as PortalPayload;

class StoreAgendaPayload extends PortalPayload
{
    public ?int $perfil_id = null;

    public ?string $titulo = null;

    public ?string $descricao = null;

    public ?string $data_evento = null;

    public ?string $status = null;

    public function rules(): array
    {
        return [
            'perfil_id' => 'required|integer|exists:perfis,id',
            'titulo' => 'required|string|max:255',
            'descricao' => 'nullable|string',
            'data_evento' => 'required|date',
            'status' => 'required|string',
        ];
    }

    public function toData(): StoreAgendaData
    {
        return new StoreAgendaData(
            perfilId: (int) $this->perfil_id,
            titulo: (string) $this->titulo,
            descricao: $this->descricao,
            dataEvento: (string) $this->data_evento,
            status: (string) $this->status,
        );
    }
}
