<?php

namespace App\Domains\Agenda\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Domains\Agenda\Actions\CreateAgenda;
use App\Domains\Agenda\Actions\DeleteAgenda;
use App\Domains\Agenda\Actions\ListAgendas;
use Illuminate\Http\Request;
use App\Payloads\Agenda\StoreAgendaPayload;

class AgendaController extends Controller
{
    public function index(Request $request, ListAgendas $listAgendas)
    {
        return response()->json(
            $listAgendas->execute(
                $request->input('perfil_id'),
                $request->has('perfil_id')
            )
        );
    }


    public function store(Request $request, CreateAgenda $createAgenda)
    {
        $payload = new StoreAgendaPayload($request->all());

        return response()->json($createAgenda->execute($payload->toData()), 201);
    }

    public function destroy(int $id, DeleteAgenda $deleteAgenda)
    {
        $deleteAgenda->execute($id);
        return response()->noContent();
    }

}
