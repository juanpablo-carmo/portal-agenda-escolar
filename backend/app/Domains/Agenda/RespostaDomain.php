<?php

namespace App\Domains\Agenda;

use App\Models\Agenda\Agenda;
use App\Models\Agenda\Resposta;
use App\Payloads\Agenda\StoreRespostaPayload;
use CasaPublicadoraBrasileira\PortalUtils\Domains\Domain;
use Illuminate\Database\Eloquent\Collection;

class RespostaDomain extends Domain
{
    protected static string $model = Resposta::class;

    public static function listarDaAgenda(int $agendaId): Collection
    {
        return AgendaDomain::withRelations(['respostas'])->findOrFail($agendaId)->respostas;
    }

    public static function criar(int $agendaId, StoreRespostaPayload $payload): Resposta
    {
        $agenda = Agenda::findOrFail($agendaId);

        return static::create([
            'agenda_id' => $agenda->id,
            'aluno_nome' => $payload->aluno_nome,
            'comentario' => $payload->comentario,
            'arquivo_path' => $payload->arquivo?->store('respostas', 's3'),
        ]);
    }
}
