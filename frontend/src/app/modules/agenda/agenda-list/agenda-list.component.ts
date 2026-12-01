import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, AnimationCallbackEvent } from '@angular/core';
import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { TranslateService } from '@ngx-translate/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, take } from 'rxjs';
import { AuthService } from '../../../auth/auth.service';
import { COMMONS_MODULES } from '../../../shared';
import {
  AnswerAgendaComponent,
  type AnswerAgendaData,
  type RespostaAgenda,
} from '../components/answer-agenda/answer-agenda.component';
import { Agenda, ListAgendaComponent } from '../components/agenda-list/list-agenda.component';
import { ModalService } from '../../../core/services/modal.service';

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
  protected respostas: RespostaAgenda[] = [];
  protected carregandoRespostas = false;
  protected enviandoResposta = false;
  protected mensagemResposta = '';
  protected formatoData = 'dd/MM/yyyy HH:mm';

  private readonly _destroyRef = inject(DestroyRef);
  private readonly _auth = inject(AuthService);
  private _respostaDialogRef: DialogRef<FormData, AnswerAgendaComponent> | null = null;

  constructor(
    private readonly _http: HttpClient,
    private readonly _translate: TranslateService,
    private readonly _dialog: Dialog,
    private _modalService: ModalService,
  ) {
    this._atualizarFormatoData();
    this._translate.onLangChange
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe(() => this._atualizarFormatoData());
  }

  protected get podeConsultarRespostas(): boolean {
    return this._auth.user?.role === 'editor' || this._auth.user?.role === 'administrador';
  }

  protected get isAdministrador(): boolean {
    return this._auth.user?.role === 'administrador';
  }

  protected get agendaSelecionada(): Agenda | undefined {
    return this.agendas.find((agenda) => agenda.id === this.agendaSelecionadaId);
  }

  public ngOnInit(): void {
    this._carregarAgendas();
  }

  public onAnimateForm(event: AnimationCallbackEvent): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    event.target.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
  }

  private _carregarAgendas(): void {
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

  private _atualizarFormatoData(): void {
    this.formatoData =
      this._translate.currentLang() === 'en' ? 'MM/dd/yyyy hh:mm a' : 'dd/MM/yyyy HH:mm';
  }

  public onSelecionarAgenda(agendaId: number): void {
    if (this._respostaDialogRef) {
      this._respostaDialogRef.close();
    }

    this.agendaSelecionadaId = agendaId;
    this.respostas = [];
    this.mensagemResposta = '';

    this.carregandoRespostas = this.podeConsultarRespostas;
    this._abrirModalResposta(agendaId);

    if (this.podeConsultarRespostas) {
      this._carregarRespostas(agendaId);
    }
  }

  private _abrirModalResposta(agendaId: number): void {
    this._respostaDialogRef = this._dialog.open<
      FormData,
      AnswerAgendaData,
      AnswerAgendaComponent
    >(AnswerAgendaComponent, {
      disableClose: false,
      data: {
        tituloAgenda: this.agendaSelecionada?.titulo ?? '',
        descricaoAgenda: this.agendaSelecionada?.descricao ?? '',
        respostas: this.respostas,
        carregandoRespostas: this.carregandoRespostas,
        formatoData: this.formatoData,
        enviandoResposta: this.enviandoResposta,
        podeConsultarRespostas: this.podeConsultarRespostas,
      },
    });

    this._respostaDialogRef.closed.pipe(take(1)).subscribe((res) => {
      this._respostaDialogRef = null;

      if (res) {
        this._salvarResposta(agendaId, res);
      } else {
        this._limparSelecao();
      }
    });
  }

  private _limparSelecao(): void {
    this.agendaSelecionadaId = null;
    this.respostas = [];
    this.carregandoRespostas = false;
    this.mensagemResposta = '';
  }

  private _carregarRespostas(agendaId: number): void {
    this.carregandoRespostas = true;

    this._http
      .get<RespostaAgenda[]>(`http://localhost:8000/api/agendas/${agendaId}/respostas`)
      .subscribe({
        next: (respostas) => {
          if (this.agendaSelecionadaId !== agendaId) return;
          this.respostas = respostas;
          this.carregandoRespostas = false;
          if (this._respostaDialogRef?.componentInstance) {
            this._respostaDialogRef.componentInstance.respostas = respostas;
            this._respostaDialogRef.componentInstance.carregandoRespostas = false;
          }
        },
        error: (erro) => {
          console.error('Erro ao carregar respostas:', erro);
          if (this.agendaSelecionadaId !== agendaId) return;
          this.mensagemResposta = 'Não foi possível carregar as respostas.';
          this.carregandoRespostas = false;
          if (this._respostaDialogRef?.componentInstance) {
            this._respostaDialogRef.componentInstance.mensagemResposta = this.mensagemResposta;
            this._respostaDialogRef.componentInstance.carregandoRespostas = false;
          }
        },
      });
  }

  private _salvarResposta(agendaId: number, dados: FormData): void {
    if (this.agendaSelecionadaId !== agendaId || this.enviandoResposta) {
      return;
    }

    const dialogRef = this._respostaDialogRef;
    const modal = dialogRef?.componentInstance;
    this.enviandoResposta = true;
    if (modal) {
      modal.enviandoResposta = true;
    }

    this._http
      .post<RespostaAgenda>(`http://localhost:8000/api/agendas/${agendaId}/respostas`, dados)
      .pipe(
        take(1),
        finalize(() => {
          this.enviandoResposta = false;
          const modalAtual = this._respostaDialogRef?.componentInstance;
          if (modalAtual) {
            modalAtual.enviandoResposta = false;
          }
        }),
      )
      .subscribe({
        next: () => {
          if (this._respostaDialogRef !== dialogRef || this.agendaSelecionadaId !== agendaId) {
            return;
          }

          this.mensagemResposta = 'Resposta enviada com sucesso!';
          if (modal) {
            modal.mensagemResposta = this.mensagemResposta;
            modal.resetForm();
          }
          if (this.podeConsultarRespostas) {
            this._carregarRespostas(agendaId);
          }
        },
        error: (erro) => {
          console.error('Erro ao enviar resposta:', erro);
          if (this._respostaDialogRef !== dialogRef || this.agendaSelecionadaId !== agendaId) {
            return;
          }

          this.mensagemResposta =
            erro.status === 422
              ? 'Confira os campos preenchidos e o tamanho do arquivo (máximo 10 MB).'
              : 'Não foi possível enviar a resposta. Tente novamente.';
          if (modal) {
            modal.mensagemResposta = this.mensagemResposta;
          }
        },
      });
  }

  public async onExcluir(agendaId?: number): Promise<void> {
    const confirmar = await this._modalService.confirmar({
      titulo: 'Excluir registro?',
      mensagem: 'Essa ação não poderá ser desfeita.',
      textoConfirmar: 'Excluir',
      textoCancelar: 'Cancelar',
    });

    if (confirmar) {
      this._excluir(agendaId ?? this.agendaSelecionadaId);
    }
  }

  private _excluir(agendaId: number | null): void {
    if (agendaId === null || this.excluindoAgendaId !== null) {
      return;
    }

    this.excluindoAgendaId = agendaId;
    this._http.delete(`http://localhost:8000/api/agendas/${agendaId}`).subscribe({
      next: () => {
        this.agendas = this.agendas.filter((agenda) => agenda.id !== agendaId);
        if (this.agendaSelecionadaId === agendaId) {
          if (this._respostaDialogRef) {
            this._respostaDialogRef.close();
          } else {
            this._limparSelecao();
          }
        }
        this.excluindoAgendaId = null;
      },
      error: (erro) => {
        console.error('Erro ao excluir agenda:', erro);
        this.erro = 'Não foi possível excluir a agenda.';
        this.excluindoAgendaId = null;
      },
    });
  }
}
