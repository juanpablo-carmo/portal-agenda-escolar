<?php

namespace App\Http\Controllers\Relatorio;

use App\Domains\Relatorio\RelatorioDomain;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class RelatorioController extends Controller
{
    public function solicitarResumoDsa(): JsonResponse
    {
        return response()->json([
            'mensagem' => 'Relatório solicitado com sucesso.',
            'id' => RelatorioDomain::solicitarResumoDsa(),
        ], 202);
    }

    public function listarResumosDsa(): JsonResponse
    {
        return response()->json(RelatorioDomain::listarResumosDsa());
    }

    public function consultarResumoDsa(string $id): JsonResponse
    {
        $relatorio = RelatorioDomain::consultarResumoDsa($id);

        return $relatorio
            ? response()->json($relatorio)
            : response()->json(['erro' => 'Relatório não encontrado.'], 404);
    }

    public function baixarResumoDsa(string $id): JsonResponse|StreamedResponse
    {
        $caminho = RelatorioDomain::arquivoResumoDsa($id);

        if (! $caminho) {
            return response()->json(['erro' => 'Relatório não encontrado ou ainda não concluído.'], 404);
        }

        return Storage::disk('s3')->download($caminho, 'resumo-dsa.txt', [
            'Content-Type' => 'text/plain; charset=UTF-8',
        ]);
    }
}
