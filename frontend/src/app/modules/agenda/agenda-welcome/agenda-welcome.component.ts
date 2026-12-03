import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { Router } from '@angular/router';

@Component({

  templateUrl: './agenda-welcome.component.html',


})
export class AgendaWelcomeComponent implements OnInit, OnDestroy {
  protected isLeaving = false;

  private readonly _router = inject(Router);
  private _timeoutSaida: ReturnType<typeof setTimeout> | undefined;
  private _timeoutNavegacao: ReturnType<typeof setTimeout> | undefined;

  public ngOnInit(): void {
    this._timeoutSaida = setTimeout(() => {
      this.isLeaving = true;

      this._timeoutNavegacao = setTimeout(() => {
        this._router.navigate(['/create']);
      }, 600);

    }, 2000);
  }

  public ngOnDestroy(): void {
    clearTimeout(this._timeoutSaida);
    clearTimeout(this._timeoutNavegacao);
  }
}
