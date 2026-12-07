<?php

namespace App\Domains\Agenda\Actions;

use App\Domains\Agenda\Models\Resposta;
use App\Domains\Agenda\AgendaDomain;
use App\Domains\Agenda\RespostaDomain;
use App\Domains\Agenda\Payloads\StoreRespostaData;

class CreateResposta
{
    public function execute(int $agendaId, StoreRespostaData $data): Resposta
    {
        $agenda = AgendaDomain::withRelations([])->findOrFail($agendaId);
        $arquivoPath = $data->arquivo?->store('respostas', 's3');

        return RespostaDomain::create([
            'agenda_id' => $agenda->id,
            'aluno_nome' => $data->alunoNome,
            'comentario' => $data->comentario,
            'arquivo_path' => $arquivoPath,
        ]);
    }
}
