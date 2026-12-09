<?php
namespace App\Domains\Relatorio\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Domains\Relatorio\Actions\SolicitarResumoDsa;
use App\Domains\Relatorio\Jobs\GerarResumoDsa;
use App\Domains\Relatorio\RelatorioRepository;
use Illuminate\Support\Facades\Storage;

class RelatorioController extends Controller
{
    public function __construct(private RelatorioRepository $relatorios) {}

    public function solicitarResumoDsa(SolicitarResumoDsa $solicitarResumoDsa)
    {
        $id = $solicitarResumoDsa->execute();

        return response()->json([
            'mensagem' => 'Relatório solicitado com sucesso.',
            'id' => $id,
        ], 202);
    }

    public function listarResumosDsa()
    {
        $relatorios = array_map(
            fn (array $relatorio) => collect($relatorio)->except('resultado')->all(),
            $this->relatorios->listar(GerarResumoDsa::TIPO)
        );

        return response()->json($relatorios);
    }

    public function consultarResumoDsa(string $id)
    {
        $relatorio = $this->buscarResumoDsa($id);

        if (!$relatorio) {
            return response()->json([
                'erro' => 'Relatório não encontrado.'
            ], 404);
        }

        return response()->json($relatorio);
    }

    public function baixarResumoDsa(string $id)
    {
        $relatorio = $this->buscarResumoDsa($id);

        if (!$relatorio || $relatorio['status'] !== 'concluido') {
            return response()->json([
                'erro' => 'Relatório não encontrado ou ainda não concluído.'
            ], 404);
        }

        return Storage::disk('s3')->download(
            $relatorio['caminho'],
            'resumo-dsa.txt',
            ['Content-Type' => 'text/plain; charset=UTF-8']
        );
    }

    private function buscarResumoDsa(string $id): ?array
    {
        $relatorio = $this->relatorios->buscar($id);

        return ($relatorio && ($relatorio['tipo'] ?? null) === GerarResumoDsa::TIPO)
            ? $relatorio
            : null;
    }
}
