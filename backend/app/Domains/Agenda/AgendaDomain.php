<?php

namespace App\Domains\Agenda;

use App\Jobs\DeleteRespostaFiles;
use App\Models\Agenda\Agenda;
use App\Payloads\Agenda\StoreAgendaPayload;
use CasaPublicadoraBrasileira\PortalUtils\Domains\Domain;
use Illuminate\Database\Eloquent\Collection;

class AgendaDomain extends Domain
{
    protected static string $model = Agenda::class;

    public static function listar(mixed $perfilId = null, bool $filtrarPorPerfil = false): Collection
    {
        return static::$model::query()
            ->when($filtrarPorPerfil, fn ($query) => $query->where('perfil_id', $perfilId))
            ->get();
    }

    public static function criar(StoreAgendaPayload $payload): Agenda
    {
        return static::create($payload->toArray());
    }

    public static function excluir(int $id): void
    {
        $agenda = static::withRelations(['respostas'])->findOrFail($id);

        $arquivos = $agenda->respostas
            ->pluck('arquivo_path')
            ->filter()
            ->values()
            ->all();

        static::delete($id);

        if ($arquivos !== []) {
            DeleteRespostaFiles::dispatch($arquivos);
        }
    }
}
