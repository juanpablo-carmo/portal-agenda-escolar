<?php

namespace App\Domains\Agenda\Payloads;

final readonly class StoreAgendaData
{
    public function __construct(
        public int $perfilId,
        public string $titulo,
        public ?string $descricao,
        public string $dataEvento,
        public string $status,
    ) {}

    public function toArray(): array
    {
        return [
            'perfil_id' => $this->perfilId,
            'titulo' => $this->titulo,
            'descricao' => $this->descricao,
            'data_evento' => $this->dataEvento,
            'status' => $this->status,
        ];
    }
}
