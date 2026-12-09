<?php

namespace App\Domains\Relatorio\Actions;

use App\Domains\Relatorio\Jobs\GerarResumoDsa;
use App\Domains\Relatorio\RelatorioRepository;
use Illuminate\Support\Str;

class SolicitarResumoDsa
{
    public function __construct(private RelatorioRepository $relatorios) {}

    public function execute(): string
    {
        $id = (string) Str::uuid();

        $this->relatorios->criar($id, GerarResumoDsa::TIPO);

        GerarResumoDsa::dispatch($id);

        return $id;
    }
}
