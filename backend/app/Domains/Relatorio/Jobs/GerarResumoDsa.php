<?php

namespace App\Domains\Relatorio\Jobs;

use App\Domains\Relatorio\RelatorioDomain;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Throwable;

class GerarResumoDsa implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public string $relatorioId
    ) {}

    public function handle(): void
    {
        RelatorioDomain::gerarResumoDsa($this->relatorioId);
    }

    public function failed(?Throwable $exception): void
    {
        RelatorioDomain::marcarErro($this->relatorioId, $exception?->getMessage() ?? 'Erro desconhecido.');
    }
}
