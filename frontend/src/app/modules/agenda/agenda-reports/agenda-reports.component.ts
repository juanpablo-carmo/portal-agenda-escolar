import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, inject, AnimationCallbackEvent } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { interval, startWith, switchMap, Subscription } from 'rxjs';
import { COMMONS_MODULES } from '../../../shared';

interface RelatorioSolicitado {
  mensagem: string;
  id: string;
}

interface StatusRelatorio {
  status: string;
}

@Component({
  imports: [COMMONS_MODULES],
  templateUrl: './agenda-reports.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AgendaReportsComponent implements OnDestroy {
  protected solicitandoRelatorio = false;
  protected mensagemRelatorio = '';
  protected erroRelatorio = false;

  private readonly _http = inject(HttpClient);
  private readonly _translate = inject(TranslateService);
  private readonly _changeDetector = inject(ChangeDetectorRef);
  private _pollingSubscription?: Subscription;
  private _downloadSubscription?: Subscription;

  public ngOnDestroy(): void {
    this._pollingSubscription?.unsubscribe();
    this._downloadSubscription?.unsubscribe();
  }

  public onSolicitarResumoDsa(): void {
    this.solicitandoRelatorio = true;
    this.mensagemRelatorio = '';
    this.erroRelatorio = false;

    this._http.post<RelatorioSolicitado>(
      'http://localhost:8000/api/relatorios/solicitar-resumo-dsa',
      {},
    ).subscribe({
      next: (resposta) => {
        this.mensagemRelatorio = this._translate.instant('agendaReports.solicitado');
        this._acompanharRelatorio(resposta.id);
      },
      error: (erro) => {
        console.error('Erro ao solicitar relatório:', erro);
        this.mensagemRelatorio = this._translate.instant('agendaReports.erroSolicitacao');
        this.erroRelatorio = true;
        this.solicitandoRelatorio = false;
        this._changeDetector.markForCheck();
      },
    });
  }

  public onAnimateForm(event: AnimationCallbackEvent): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    event.target.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: 'ease-out' });
  }

  private _acompanharRelatorio(id: string): void {
    this._pollingSubscription?.unsubscribe();

    this._pollingSubscription = interval(2000)
      .pipe(
        startWith(0),
        switchMap(() =>
          this._http.get<StatusRelatorio>(`http://localhost:8000/api/relatorios/resumo-dsa/${id}`),
        ),
      )
      .subscribe({
        next: (resposta) => {
          if (resposta.status === 'concluido') {
            this._pollingSubscription?.unsubscribe();
            this._baixarRelatorio(id);
          }

          if (resposta.status === 'erro') {
            this._pollingSubscription?.unsubscribe();
            this.mensagemRelatorio = this._translate.instant('agendaReports.erroGeracao');
            this.erroRelatorio = true;
            this.solicitandoRelatorio = false;
            this._changeDetector.markForCheck();
          }
        },
        error: (erro) => {
          console.error('Erro ao consultar relatório:', erro);
          this._pollingSubscription?.unsubscribe();
          this.mensagemRelatorio = this._translate.instant('agendaReports.erroConsulta');
          this.erroRelatorio = true;
          this.solicitandoRelatorio = false;
          this._changeDetector.markForCheck();
        },
      });
  }

  private _baixarRelatorio(id: string): void {
    this._downloadSubscription = this._http.get(
      `http://localhost:8000/api/relatorios/resumo-dsa/${id}/download`,
      { responseType: 'blob' },
    ).subscribe({
      next: (arquivo) => {
        const url = URL.createObjectURL(arquivo);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'resumo-dsa.txt';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 0);

        this.mensagemRelatorio = this._translate.instant('agendaReports.baixado');
        this.solicitandoRelatorio = false;
        this._changeDetector.markForCheck();
      },
      error: (erro) => {
        console.error('Erro ao baixar relatório:', erro);
        this.mensagemRelatorio = this._translate.instant('agendaReports.erroDownload');
        this.erroRelatorio = true;
        this.solicitandoRelatorio = false;
        this._changeDetector.markForCheck();
      },
    });
  }
}
