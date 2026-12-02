import { HttpClient } from '@angular/common/http';
import { CommonModule, DatePipe } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  inject,
  Inject,
  OnInit,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, take } from 'rxjs';
import { AuthService } from '../../../../auth/auth.service';

export interface RespostaAgenda {
  id: number;
  agenda_id: number;
  aluno_nome: string;
  comentario: string | null;
  arquivo_path: string | null;
  created_at: string;
}

type FormularioRespostaAgenda = FormGroup<{
  nomeAluno: FormControl<string | null>;
  comentarioResposta: FormControl<string | null>;
  arquivoSelecionado: FormControl<File | null>;
}>;

export interface AnswerAgendaData {
  agendaId: number;
  tituloAgenda: string;
  descricaoAgenda: string;
}

@Component({
  standalone: true,
  selector: 'app-answer-agenda',
  imports: [CommonModule, DatePipe, ReactiveFormsModule, TranslatePipe, AngularSvgIconModule],
  templateUrl: './answer-agenda.component.html',
})
export class AnswerAgendaComponent implements OnInit {
  public respostas: RespostaAgenda[];
  public carregandoRespostas: boolean;
  public enviandoResposta = false;
  public mensagemResposta = '';

  protected readonly formulario: FormularioRespostaAgenda;
  protected idiomaAtual = 'pt-BR';
  protected get isAdministrador(): boolean {
    return this._auth.user?.role === 'administrador';
  }

  protected get podeConsultarRespostas(): boolean {
    return this._auth.user?.role === 'editor' || this.isAdministrador;
  }

  private readonly _auth = inject(AuthService);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _arquivo = viewChild<ElementRef<HTMLInputElement>>('arquivo');

  constructor(
    private readonly _formBuilder: FormBuilder,
    private readonly _translate: TranslateService,
    private readonly _http: HttpClient,
    @Inject(DIALOG_DATA) protected readonly data: AnswerAgendaData,
    private readonly _dialogRef: DialogRef<void, AnswerAgendaComponent>,
  ) {
    this.respostas = [];
    this.carregandoRespostas = false;

    this.formulario = this._formBuilder.group({
      nomeAluno: this._formBuilder.control<string | null>(null, [
        Validators.required,
        Validators.pattern(/.*\S.*/),
        Validators.minLength(3),
      ]),
      comentarioResposta: this._formBuilder.control<string | null>(null, [
        Validators.required,
        Validators.pattern(/.*\S.*/),
      ]),
      arquivoSelecionado: this._formBuilder.control<File | null>(null),
    });
  }

  public ngOnInit(): void {
    this.idiomaAtual = this._translate.currentLang() || 'pt-BR';

    this._translate.onLangChange.pipe(takeUntilDestroyed(this._destroyRef)).subscribe((evento) => {
      this.idiomaAtual = evento.lang;
    });

    if (this.podeConsultarRespostas) {
      this.onCarregarRespostas();
    }
  }

  private onCarregarRespostas(limparMensagem = true): void {
    const agendaId = this.data.agendaId;
    this.carregandoRespostas = true;
    if (limparMensagem) this.mensagemResposta = '';

    this._http
      .get<RespostaAgenda[]>(`http://localhost:8000/api/agendas/${agendaId}/respostas`)
      .pipe(take(1), takeUntilDestroyed(this._destroyRef))
      .subscribe({
        next: (respostas) => {
          this.respostas = respostas;
          this.carregandoRespostas = false;
        },
        error: (erro) => {
          console.error('Erro ao carregar respostas:', erro);
          this.mensagemResposta = 'Não foi possível carregar as respostas.';
          this.carregandoRespostas = false;
        },
      });
  }

  private _salvarResposta(dados: FormData): void {
    if (this.enviandoResposta) {
      return;
    }

    this.enviandoResposta = true;
    const agendaId = this.data.agendaId;

    this._http
      .post<RespostaAgenda>(`http://localhost:8000/api/agendas/${agendaId}/respostas`, dados)
      .pipe(
        take(1),
        takeUntilDestroyed(this._destroyRef),
        finalize(() => (this.enviandoResposta = false)),
      )
      .subscribe({
        next: () => {
          this.resetForm();
          if (this.podeConsultarRespostas) {
            this.onCarregarRespostas(false);
          }
          this.mensagemResposta = 'Resposta enviada com sucesso!';
        },
        error: (erro) => {
          console.error('Erro ao enviar resposta:', erro);

          this.mensagemResposta =
            erro.status === 422
              ? 'Confira os campos preenchidos e o tamanho do arquivo (máximo 10 MB).'
              : 'Não foi possível enviar a resposta. Tente novamente.';
        },
      });
  }

  private resetForm(): void {
    this.formulario.reset();

    const input = this._arquivo()?.nativeElement;

    if (input) {
      input.value = '';
    }
  }

  protected onFechar(): void {
    this._dialogRef.close();
  }

  protected onArquivoSelecionado(input: HTMLInputElement): void {
    this.formulario.controls.arquivoSelecionado.setValue(input.files?.[0] ?? null);
  }

  protected onEnviarResposta(): void {
    if (this.enviandoResposta) {
      return;
    }

    this.mensagemResposta = '';

    this.formulario.markAllAsTouched();
    this.formulario.markAllAsDirty();

    if (this.formulario.invalid) {
      this.mensagemResposta = this._translate.instant('criarAgenda.campos-invalidos');
      return;
    }

    const { nomeAluno, comentarioResposta, arquivoSelecionado } = this.formulario.getRawValue();
    const dados = new FormData();

    dados.append('aluno_nome', nomeAluno?.trim() ?? '');
    dados.append('comentario', comentarioResposta?.trim() ?? '');

    if (arquivoSelecionado) {
      dados.append('arquivo', arquivoSelecionado);
    }

    this._salvarResposta(dados);
  }

  protected showMessageError(campo: AbstractControl) {
    const erro = Object.entries(campo.errors ?? {})[0];

    if (!campo.touched || !erro) {
      return undefined;
    }

    const [key, params] = erro;
    return { key: `geral.${key}`, params };
  }
}
