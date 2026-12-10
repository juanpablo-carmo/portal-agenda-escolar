<?php

namespace App\Domains\Agenda\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Perfil extends Model
{
    protected $table = 'perfis';

    protected $fillable = [
        'nome',
        'tipo',
    ];

    public function agendas(): HasMany
    {
        return $this->hasMany(Agenda::class);
    }
}
