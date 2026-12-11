<?php

namespace App\Domains\Agenda\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Storage;

class DeleteRespostaFiles implements ShouldQueue
{
    use Queueable;

    public int $tries = 5;

    public function __construct(public array $paths) {}

    public function handle(): void
    {
        Storage::disk('s3')->delete($this->paths);
    }
}
