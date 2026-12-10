<?php

namespace App\Domains\Relatorio\Jobs;

use App\Domains\Agenda\AgendaDomain;
use App\Domains\Relatorio\RelatorioRepository;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

class GerarResumoDsa implements ShouldQueue
{
    use Queueable;

    public const TIPO = 'resumo-dsa';

    public function __construct(
        public string $relatorioId
    ) {}

    public function handle(RelatorioRepository $relatorios): void
    {
        $relatorios->atualizar($this->relatorioId, ['status' => 'processando']);

        $agendas = AgendaDomain::withRelations(['respostas', 'perfil'])->get();

        $itens = [];
        $resumo = "RELATÓRIO DE AGENDAS - DSA\n\n";

        foreach ($agendas as $agenda) {
            $item = [
                'titulo' => $agenda->titulo,
                'perfil' => $agenda->perfil->nome ?? 'Não informado',
                'data_evento' => $agenda->data_evento->format('d/m/Y H:i'),
                'status' => $agenda->status,
                'quantidade_respostas' => $agenda->respostas->count(),
            ];
            $itens[] = $item;

            $resumo .= "Título: {$item['titulo']}\n";
            $resumo .= "Perfil: {$item['perfil']}\n";
            $resumo .= "Data: {$item['data_evento']}\n";
            $resumo .= "Status: {$item['status']}\n";
            $resumo .= "Quantidade de respostas: {$item['quantidade_respostas']}\n";
            $resumo .= "-----------------------------\n";
        }

        $caminho = "relatorios/resumo-dsa-{$this->relatorioId}.txt";

        if (!Storage::disk('s3')->put($caminho, $resumo)) {
            throw new RuntimeException('Não foi possível salvar o relatório no MinIO.');
        }

        // + registro -> total geral
        // + registro -> unioes
        // + registro -> campo
        // + registro -> escola

        $relatorios->atualizar($this->relatorioId, [
            'status' => 'concluido',
            'caminho' => $caminho,
            'concluido_em' => now()->toIso8601String(),
            'resultado' => [
                'total_agendas' => count($itens),
                'total_respostas' => array_sum(array_column($itens, 'quantidade_respostas')),
                'agendas' => $itens,
            ],
        ]);
    }

    public function failed(?Throwable $exception): void
    {
        app(RelatorioRepository::class)->atualizar($this->relatorioId, [
            'status' => 'erro',
            'erro' => $exception?->getMessage() ?? 'Erro desconhecido.',
        ]);
    }
}
