import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, AnimationCallbackEvent } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { TranslateService } from '@ngx-translate/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, take } from 'rxjs';
import { AuthService } from '../../../auth/auth.service';
import { COMMONS_MODULES } from '../../../shared';
import {
  AnswerAgendaComponent,
  RespostaAgenda,
  FormularioRespostaAgenda,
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

  protected formulario: FormularioRespostaAgenda;

  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  private respostaDialogRef: DialogRef<unknown, AnswerAgendaComponent> | null = null;

  constructor(
    private readonly http: HttpClient,
    private readonly formBuilder: FormBuilder,
    private readonly translate: TranslateService,
    private readonly dialog: Dialog,
    private _modalService: ModalService,
  ) {
    this.atualizarFormatoData();
    this.translate.onLangChange
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.atualizarFormatoData());
  }

  public animateForm(event: AnimationCallbackEvent): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    event.target.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
  }

  protected get podeConsultarRespostas(): boolean {
    return this.auth.user?.role === 'editor' || this.auth.user?.role === 'administrador';
  }

  protected get isAdministrador(): boolean {
    return this.auth.user?.role === 'administrador';
  }

  protected get agendaSelecionada(): Agenda | undefined {
    return this.agendas.find((agenda) => agenda.id === this.agendaSelecionadaId);
  }

  public ngOnInit(): void {
    this.initForm();
    this.carregarAgendas();
  }

  private carregarAgendas(): void {
    this.http.get<Agenda[]>('http://localhost:8000/api/agendas').subscribe({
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

  private atualizarFormatoData(): void {
    this.formatoData = this.translate.currentLang() === 'en'
      ? 'MM/dd/yyyy hh:mm a'
      : 'dd/MM/yyyy HH:mm';
  }

  public onSelecionarAgenda(agendaId: number): void {
    if (this.respostaDialogRef) {
      this.respostaDialogRef.close();
    }

    this.agendaSelecionadaId = agendaId;
    this.respostas = [];
    this.mensagemResposta = '';
    this.formulario.reset();

    this.carregandoRespostas = this.podeConsultarRespostas;
    this.abrirModalResposta();

    if (this.podeConsultarRespostas) {
      this.carregarRespostas(agendaId);
    }
  }

  private abrirModalResposta(): void {
    const ref = this.dialog.open(AnswerAgendaComponent, {
      width: '800px',
      maxWidth: '90vw',
      maxHeight: '90vh',
      hasBackdrop: true,
      disableClose: false,
      backdropClass: 'bg-black/40',
    });

    this.respostaDialogRef = ref;
    const modal = ref.componentInstance;

    if (!modal) {
      ref.close();
      return;
    }

    modal.tituloAgenda = this.agendaSelecionada?.titulo ?? '';
    modal.descricaoAgenda = this.agendaSelecionada?.descricao ?? '';
    modal.formulario = this.formulario;
    modal.respostas = this.respostas;
    modal.carregandoRespostas = this.carregandoRespostas;
    modal.formatoData = this.formatoData;
    modal.enviandoResposta = this.enviandoResposta;
    modal.podeConsultarRespostas = this.podeConsultarRespostas;

    modal.enviar.subscribe(() => this.onEnviarResposta());
    modal.arquivoAlterado.subscribe((event) => this.onArquivoSelecionado(event));

    ref.closed.pipe(take(1)).subscribe(() => {
      if (this.respostaDialogRef === ref) {
        this.respostaDialogRef = null;
        this.limparSelecao();
      }
    });
  }

  private limparSelecao(): void {
    this.agendaSelecionadaId = null;
    this.respostas = [];
    this.carregandoRespostas = false;
    this.mensagemResposta = '';
    this.formulario.reset();
  }

  private carregarRespostas(agendaId: number): void {
    this.carregandoRespostas = true;

    this.http.get<RespostaAgenda[]>(`http://localhost:8000/api/agendas/${agendaId}/respostas`).subscribe({
      next: (respostas) => {
        if (this.agendaSelecionadaId !== agendaId) return;
        this.respostas = respostas;
        this.carregandoRespostas = false;
        if (this.respostaDialogRef?.componentInstance) {
          this.respostaDialogRef.componentInstance.respostas = respostas;
          this.respostaDialogRef.componentInstance.carregandoRespostas = false;
        }
      },
      error: (erro) => {
        console.error('Erro ao carregar respostas:', erro);
        if (this.agendaSelecionadaId !== agendaId) return;
        this.mensagemResposta = 'Não foi possível carregar as respostas.';
        this.carregandoRespostas = false;
        if (this.respostaDialogRef?.componentInstance) {
          this.respostaDialogRef.componentInstance.mensagemResposta = this.mensagemResposta;
          this.respostaDialogRef.componentInstance.carregandoRespostas = false;
        }
      },
    });
  }

  public onArquivoSelecionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.formulario.controls.arquivoSelecionado.setValue(input.files?.[0] ?? null);
  }

  public onEnviarResposta(): void {
    const agendaId = this.agendaSelecionadaId;
    if (agendaId === null || this.enviandoResposta) {
      return;
    }

    const modal = this.respostaDialogRef?.componentInstance;
    this.mensagemResposta = '';
    if (modal) {
      modal.mensagemResposta = '';
    }

    this.formulario.markAllAsTouched();
    this.formulario.markAllAsDirty();
    if (this.formulario.invalid) {
      this.mensagemResposta = this.translate.instant('criarAgenda.campos-invalidos');
      if (modal) {
        modal.mensagemResposta = this.mensagemResposta;
      }
      return;
    }

    this.save(agendaId);
  }

  private save(agendaId: number): void {
    const dialogRef = this.respostaDialogRef;
    const modal = dialogRef?.componentInstance;
    const { nomeAluno, comentarioResposta, arquivoSelecionado } = this.formulario.getRawValue();
    const dados = new FormData();
    dados.append('aluno_nome', nomeAluno.trim());
    dados.append('comentario', comentarioResposta.trim());
    if (arquivoSelecionado) {
      dados.append('arquivo', arquivoSelecionado);
    }

    this.enviandoResposta = true;
    if (modal) {
      modal.enviandoResposta = true;
    }

    this.http.post<RespostaAgenda>(`http://localhost:8000/api/agendas/${agendaId}/respostas`, dados)
      .pipe(
        take(1),
        finalize(() => {
          this.enviandoResposta = false;
          const modalAtual = this.respostaDialogRef?.componentInstance;
          if (modalAtual) {
            modalAtual.enviandoResposta = false;
          }
        }),
      )
      .subscribe({
        next: () => {
          if (this.respostaDialogRef !== dialogRef || this.agendaSelecionadaId !== agendaId) {
            return;
          }

          this.formulario.reset();
          this.mensagemResposta = 'Resposta enviada com sucesso!';
          if (modal) {
            modal.mensagemResposta = this.mensagemResposta;
            modal.arquivoSelecionado = null;
          }
          if (this.podeConsultarRespostas) {
            this.carregarRespostas(agendaId);
          }
        },
        error: (erro) => {
          console.error('Erro ao enviar resposta:', erro);
          if (this.respostaDialogRef !== dialogRef || this.agendaSelecionadaId !== agendaId) {
            return;
          }

          this.mensagemResposta = erro.status === 422
            ? 'Confira os campos preenchidos e o tamanho do arquivo (máximo 10 MB).'
            : 'Não foi possível enviar a resposta. Tente novamente.';
          if (modal) {
            modal.mensagemResposta = this.mensagemResposta;
          }
        },
      });
  }

  private initForm(): void {
    this.formulario = this.formBuilder.group({
      nomeAluno: this.formBuilder.nonNullable.control('', [
        Validators.required,
        Validators.pattern(/.*\S.*/),
        Validators.minLength(3),
      ]),
      comentarioResposta: this.formBuilder.nonNullable.control('', [
        Validators.required,
        Validators.pattern(/.*\S.*/),
      ]),
      arquivoSelecionado: this.formBuilder.control<File | null>(null),
    });
  }

  public async onExcluir(agendaId?: number): Promise<void> {
    const confirmar = await this._modalService.confirmar({
      titulo: 'Excluir registro?',
      mensagem: 'Essa ação não poderá ser desfeita.',
      textoConfirmar: 'Excluir',
      textoCancelar: 'Cancelar'
    });

    if (confirmar) {
      this.excluir(agendaId ?? this.agendaSelecionadaId);
    }
  }

  public excluir(agendaId: number | null): void {
    if (agendaId === null || this.excluindoAgendaId !== null) {
      return;
    }

    this.excluindoAgendaId = agendaId;
    this.http.delete(`http://localhost:8000/api/agendas/${agendaId}`).subscribe({
      next: () => {
        this.agendas = this.agendas.filter((agenda) => agenda.id !== agendaId);
        if (this.agendaSelecionadaId === agendaId) {
          if (this.respostaDialogRef) {
            this.respostaDialogRef.close();
          } else {
            this.limparSelecao();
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
