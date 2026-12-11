<?php

namespace App\Domains\Relatorio;

use App\Domains\Agenda\AgendaDomain;
use App\Domains\Relatorio\Jobs\GerarResumoDsa;
use App\Domains\Relatorio\Models\Relatorio;
use App\Domains\Relatorio\Models\RelatorioTotal;
use BaoPham\DynamoDb\RawDynamoDbQuery;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class RelatorioDomain
{
    public const TIPO_RESUMO_DSA = 'resumo-dsa';

    public const STATUS_AGUARDANDO = 'aguardando';
    public const STATUS_PROCESSANDO = 'processando';
    public const STATUS_CONCLUIDO = 'concluido';
    public const STATUS_ERRO = 'erro';

    private const NIVEIS = [
        'uniao' => 'Uniões',
        'campo' => 'Campos',
        'escola' => 'Escolas',
    ];

    public static function solicitarResumoDsa(): string
    {
        $id = (string) Str::uuid();
        $agora = now()->toIso8601String();

        Relatorio::create([
            'id' => $id,
            'tipo' => self::TIPO_RESUMO_DSA,
            'status' => self::STATUS_AGUARDANDO,
            'criado_em' => $agora,
            'atualizado_em' => $agora,
        ]);

        GerarResumoDsa::dispatch($id);

        return $id;
    }

    public static function listarResumosDsa(): array
    {
        return Relatorio::where('tipo', self::TIPO_RESUMO_DSA)
            ->get()
            ->sortByDesc('criado_em')
            ->map(fn (Relatorio $relatorio) => collect($relatorio->toArray())->except('resultado')->all())
            ->values()
            ->all();
    }

    public static function consultarResumoDsa(string $id): ?array
    {
        $relatorio = static::encontrarResumoDsa($id);

        if (! $relatorio) {
            return null;
        }

        return $relatorio->toArray() + ['totais' => static::totais($id)];
    }

    public static function arquivoResumoDsa(string $id): ?string
    {
        $relatorio = static::encontrarResumoDsa($id);

        return $relatorio?->status === self::STATUS_CONCLUIDO ? $relatorio->caminho : null;
    }

    public static function gerarResumoDsa(string $id): void
    {
        static::atualizar($id, ['status' => self::STATUS_PROCESSANDO]);

        $itens = AgendaDomain::withRelations(['respostas', 'perfil'])->get()
            ->map(fn ($agenda) => [
                'titulo' => $agenda->titulo,
                'perfil' => $agenda->perfil->nome ?? 'Não informado',
                'perfil_tipo' => $agenda->perfil->tipo ?? null,
                'data_evento' => $agenda->data_evento->format('d/m/Y'),
                'status' => $agenda->status,
                'quantidade_respostas' => $agenda->respostas->count(),
            ])->values()->all();

        $totais = static::calcularTotais($itens);

        $caminho = "relatorios/resumo-dsa-{$id}.txt";

        if (! Storage::disk('s3')->put($caminho, static::montarTexto($itens, $totais))) {
            throw new RuntimeException('Não foi possível salvar o relatório no MinIO.');
        }

        static::salvarTotais($id, $totais);

        static::atualizar($id, [
            'status' => self::STATUS_CONCLUIDO,
            'caminho' => $caminho,
            'concluido_em' => now()->toIso8601String(),
            'resultado' => [
                'total_agendas' => $totais[RelatorioTotal::NIVEL_GERAL]['agendas'],
                'total_respostas' => $totais[RelatorioTotal::NIVEL_GERAL]['respostas'],
                'agendas' => $itens,
            ],
        ]);
    }

    public static function marcarErro(string $id, string $mensagem): void
    {
        static::atualizar($id, ['status' => self::STATUS_ERRO, 'erro' => $mensagem]);
    }

    public static function totais(string $id): array
    {
        $ordem = array_flip([RelatorioTotal::NIVEL_GERAL, ...array_keys(self::NIVEIS)]);

        return RelatorioTotal::where('relatorio_id', $id)
            ->get()
            ->sortBy(fn (RelatorioTotal $total) => $ordem[$total->nivel] ?? PHP_INT_MAX)
            ->mapWithKeys(fn (RelatorioTotal $total) => [
                $total->nivel => collect($total->toArray())->only(['agendas', 'respostas', 'perfis'])->all(),
            ])
            ->all();
    }

    private static function atualizar(string $id, array $campos): void
    {
        static::encontrar($id)?->fill($campos + ['atualizado_em' => now()->toIso8601String()])->save();
    }

    private static function salvarTotais(string $id, array $totais): void
    {
        $agora = now()->toIso8601String();

        foreach ($totais as $nivel => $total) {
            RelatorioTotal::create([
                'relatorio_id' => $id,
                'nivel' => $nivel,
                'agendas' => $total['agendas'],
                'respostas' => $total['respostas'],
                'perfis' => $total['perfis'] ?? [],
                'criado_em' => $agora,
            ]);
        }
    }

    private static function encontrarResumoDsa(string $id): ?Relatorio
    {
        $relatorio = static::encontrar($id);

        return $relatorio?->tipo === self::TIPO_RESUMO_DSA ? $relatorio : null;
    }

    private static function encontrar(string $id): ?Relatorio
    {
        return Relatorio::query()
            ->decorate(fn (RawDynamoDbQuery $raw) => $raw->query['ConsistentRead'] = true)
            ->find($id);
    }

    private static function calcularTotais(array $itens): array
    {
        $somar = fn (array $grupo) => [
            'agendas' => count($grupo),
            'respostas' => array_sum(array_column($grupo, 'quantidade_respostas')),
        ];

        $totais = [RelatorioTotal::NIVEL_GERAL => $somar($itens)];

        foreach (array_keys(self::NIVEIS) as $tipo) {
            $doNivel = array_values(array_filter($itens, fn ($item) => $item['perfil_tipo'] === $tipo));

            $porPerfil = [];
            foreach ($doNivel as $item) {
                $porPerfil[$item['perfil']][] = $item;
            }
            ksort($porPerfil);

            $totais[$tipo] = $somar($doNivel) + [
                'perfis' => array_map(
                    fn (string $nome, array $grupo) => ['nome' => $nome] + $somar($grupo),
                    array_keys($porPerfil),
                    array_values($porPerfil),
                ),
            ];
        }

        return $totais;
    }

    private static function montarTexto(array $itens, array $totais): string
    {
        $linha = str_repeat('-', 40) . "\n";

        $texto = "RELATÓRIO DE AGENDAS - DSA\n";
        $texto .= 'Gerado em: ' . now()->timezone('America/Sao_Paulo')->format('d/m/Y H:i') . "\n\n";

        $texto .= "TOTAL GERAL\n";
        $texto .= "Agendas: {$totais['geral']['agendas']}\n";
        $texto .= "Respostas: {$totais['geral']['respostas']}\n\n";

        foreach (self::NIVEIS as $tipo => $titulo) {
            $nivel = $totais[$tipo];
            $texto .= mb_strtoupper($titulo) . " ({$nivel['agendas']} agendas, {$nivel['respostas']} respostas)\n";

            if ($nivel['perfis'] === []) {
                $texto .= "  Nenhuma agenda.\n";
            }

            foreach ($nivel['perfis'] as $perfil) {
                $texto .= "  - {$perfil['nome']}: {$perfil['agendas']} agendas, {$perfil['respostas']} respostas\n";
            }

            $texto .= "\n";
        }

        $texto .= "AGENDAS\n" . $linha;

        foreach ($itens as $item) {
            $texto .= "Título: {$item['titulo']}\n";
            $texto .= "Perfil: {$item['perfil']}\n";
            $texto .= "Data: {$item['data_evento']}\n";
            $texto .= "Status: {$item['status']}\n";
            $texto .= "Quantidade de respostas: {$item['quantidade_respostas']}\n";
            $texto .= $linha;
        }

        return $texto;
    }
}
