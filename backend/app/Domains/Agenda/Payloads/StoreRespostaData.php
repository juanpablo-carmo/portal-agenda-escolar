<?php

namespace App\Domains\Agenda\Payloads;

use Illuminate\Http\UploadedFile;

final readonly class StoreRespostaData
{
    public function __construct(
        public string $alunoNome,
        public string $comentario,
        public ?UploadedFile $arquivo,
    ) {}
}
