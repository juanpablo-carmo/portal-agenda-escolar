<?php

namespace App\Domains\Agenda\Actions;

use App\Domains\Agenda\Models\Agenda;
use Illuminate\Support\Facades\Storage;

class DeleteAgenda
{
    public function execute(int $id): void
    {
        $agenda = Agenda::with('respostas')->findOrFail($id);

        foreach ($agenda->respostas as $resposta) {
            if ($resposta->arquivo_path) {
                Storage::disk('s3')->delete($resposta->arquivo_path);
            }
        }

        $agenda->delete();
    }
}
