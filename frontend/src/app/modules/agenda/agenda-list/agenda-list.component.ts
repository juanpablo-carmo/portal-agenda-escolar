import { HttpClient } from '@angular/common/http';
import {
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
  AnimationCallbackEvent,
} from '@angular/core';
import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { AuthService } from '../../../auth/auth.service';
import { COMMONS_MODULES } from '../../../shared';
import {
  AnswerAgendaComponent,
  type AnswerAgendaData,
} from '../components/answer-agenda/answer-agenda.component';
import { Agenda, ListAgendaComponent } from '../components/agenda-list/list-agenda.component';
import { ModalService } from '../../../core/services/modal.service';
import { TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
@Component({
  standalone: true,
  imports: [COMMONS_MODULES, ListAgendaComponent],
  templateUrl: './agenda-list.component.html',
})
export class AgendaListComponent implements OnInit {
  protected agendas: Agenda[] = [];
  protected carregando = true;
  protected erro = '';
  protected excluindoAgendaId: number | null = null;
  protected agendaSelecionadaId: number | null = null;

  private readonly _auth = inject(AuthService);
  private readonly _changeDetector = inject(ChangeDetectorRef);

  constructor(
    private readonly _http: HttpClient,
    private readonly _dialog: Dialog,
    private readonly _modalService: ModalService,
    private readonly _translate: TranslateService,
  ) {}

  protected get isAdministrador(): boolean {
    return this._auth.user?.role === 'administrador';
  }

  public ngOnInit(): void {
    this.load();
  }

  public onAnimateForm(event: AnimationCallbackEvent): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    event.target.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 200,
      easing: 'ease-out',
    });
  }

  public onSelecionarAgenda(agendaId: number): void {
    this.agendaSelecionadaId = agendaId;
    this.abrirModalResposta(agendaId);
  }

  public async onExcluir(agendaId?: number): Promise<void> {
    const confirmar = await this._modalService.confirmar({
      titulo: this._translate.instant('modal.titulo'),
      mensagem: this._translate.instant('modal.mensagem'),
      textoConfirmar: this._translate.instant('modal.textoConfirmar'),
      textoCancelar: this._translate.instant('modal.textoCancelar'),
    });
    if (confirmar) {
      this.excluir(agendaId);
    }
  }

  private load(): void {
    this._http.get<Agenda[]>('http://localhost:8000/api/agendas').subscribe({
      next: (agendas) => {
        this.agendas = agendas;
        this.carregando = false;
      },
      error: (erro) => {
        console.error('Erro ao buscar agendas:', erro);
        this.erro = 'Não foi possível carregar as agendas.';
        this.carregando = false;
      },
    });
  }

  private abrirModalResposta(agendaId: number): void {
    const agendaSelecionada = this.agendas.find((agenda) => agenda.id === agendaId);

    if (!agendaSelecionada) {
      console.error('Agenda não encontrada para o ID:', agendaId);
      return;
    }

    const dialogRef = this._dialog.open<void, AnswerAgendaData, AnswerAgendaComponent>(
      AnswerAgendaComponent,
      {
        disableClose: false,
        data: {
          agendaId,
          tituloAgenda: agendaSelecionada.titulo,
          descricaoAgenda: agendaSelecionada.descricao ?? '',
        },
      },
    );

    dialogRef.closed.subscribe(() => {
      if (this.agendaSelecionadaId !== agendaId) return;

      this._limparSelecao();
    });
  }

  private _limparSelecao(): void {
    this.agendaSelecionadaId = null;
  }

  private excluir(agendaId: number | null | undefined): void {
    if (agendaId == null || this.excluindoAgendaId !== null) {
      return;
    }

    const indiceAgenda = this.agendas.findIndex((agenda) => agenda.id === agendaId);
    const agendaRemovida = this.agendas[indiceAgenda];

    this.excluindoAgendaId = agendaId;
    this.agendas = this.agendas.filter((agenda) => agenda.id !== agendaId);
    this._changeDetector.markForCheck();

    if (this.agendaSelecionadaId === agendaId) {
      this._limparSelecao();
    }

    this._http.delete(`http://localhost:8000/api/agendas/${agendaId}`).subscribe({
      next: () => {
        this.excluindoAgendaId = null;
      },
      error: (erro) => {
        console.error('Erro ao excluir agenda:', erro);
        if (agendaRemovida) {
          const agendasAtualizadas = [...this.agendas];
          agendasAtualizadas.splice(indiceAgenda, 0, agendaRemovida);
          this.agendas = agendasAtualizadas;
        }
        this._changeDetector.markForCheck();
        this.excluindoAgendaId = null;
      },
    });
  }
}
