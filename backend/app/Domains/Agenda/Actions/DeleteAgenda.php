<?php

namespace App\Domains\Agenda\Actions;

use App\Domains\Agenda\AgendaDomain;
use Illuminate\Support\Facades\Storage;

class DeleteAgenda
{
    public function execute(int $id): void
    {
        $agenda = AgendaDomain::withRelations(['respostas'])->findOrFail($id);

        foreach ($agenda->respostas as $resposta) {
            if ($resposta->arquivo_path) {
                Storage::disk('s3')->delete($resposta->arquivo_path);
            }
        }

        AgendaDomain::delete($id);
    }
}
