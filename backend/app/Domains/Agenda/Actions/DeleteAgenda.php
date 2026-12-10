<?php

namespace App\Domains\Agenda\Actions;

use App\Domains\Agenda\AgendaDomain;
use App\Domains\Agenda\Jobs\DeleteRespostaFiles;

class DeleteAgenda
{
    public function execute(int $id): void
    {
        $agenda = AgendaDomain::withRelations(['respostas'])->findOrFail($id);
        $arquivos = $agenda->respostas
            ->pluck('arquivo_path')
            ->filter()
            ->values()
            ->all();

        AgendaDomain::delete($id);

        if ($arquivos !== []) {
            DeleteRespostaFiles::dispatch($arquivos);
        }
    }
}
