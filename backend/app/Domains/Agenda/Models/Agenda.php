<?php

namespace App\Domains\Agenda\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Agenda extends Model
{
    protected $fillable = [
        'perfil_id',
        'titulo',
        'descricao',
        'data_evento',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'data_evento' => 'date:Y-m-d',
        ];
    }

    public function perfil(): BelongsTo
    {
        return $this->belongsTo(Perfil::class);
    }

    public function respostas(): HasMany
    {
        return $this->hasMany(Resposta::class);
    }
}
