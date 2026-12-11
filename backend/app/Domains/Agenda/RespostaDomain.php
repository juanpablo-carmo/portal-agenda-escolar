<?php

namespace App\Domains\Agenda;

use App\Domains\Agenda\Models\Resposta;
use App\Domains\Agenda\Payloads\StoreRespostaData;
use CasaPublicadoraBrasileira\PortalUtils\Domains\Domain;
use Illuminate\Database\Eloquent\Collection;

class RespostaDomain extends Domain
{
    protected static string $model = Resposta::class;

    public static function listarDaAgenda(int $agendaId): Collection
    {
        return AgendaDomain::withRelations(['respostas'])->findOrFail($agendaId)->respostas;
    }

    public static function criar(int $agendaId, StoreRespostaData $data): Resposta
    {
        $agenda = AgendaDomain::withRelations([])->findOrFail($agendaId);

        return static::create([
            'agenda_id' => $agenda->id,
            'aluno_nome' => $data->alunoNome,
            'comentario' => $data->comentario,
            'arquivo_path' => $data->arquivo?->store('respostas', 's3'),
        ]);
    }
}
