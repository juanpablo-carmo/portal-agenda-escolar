import { CommonModule, DatePipe } from '@angular/common';
import { Component, ElementRef, Inject, viewChild } from '@angular/core';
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

export interface RespostaAgenda {
  id: number;
  agenda_id: number;
  aluno_nome: string;
  comentario: string | null;
  arquivo_path: string | null;
  created_at: string;
}

type FormularioRespostaAgenda = FormGroup<{
  nomeAluno: FormControl<string>;
  comentarioResposta: FormControl<string>;
  arquivoSelecionado: FormControl<File | null>;
}>;

export interface AnswerAgendaData {
  tituloAgenda: string;
  descricaoAgenda: string;
  respostas: RespostaAgenda[];
  carregandoRespostas: boolean;
  formatoData: string;
  enviandoResposta: boolean;
  podeConsultarRespostas: boolean;
}

@Component({
  standalone: true,
  selector: 'app-answer-agenda',
  imports: [CommonModule, DatePipe, ReactiveFormsModule, TranslatePipe, AngularSvgIconModule],
  templateUrl: './answer-agenda.component.html',
})
export class AnswerAgendaComponent {
  public respostas: RespostaAgenda[];
  public carregandoRespostas: boolean;
  public enviandoResposta: boolean;
  public mensagemResposta = '';

  protected readonly formulario: FormularioRespostaAgenda;

  private readonly _arquivo = viewChild<ElementRef<HTMLInputElement>>('arquivo');

  constructor(
    private readonly _formBuilder: FormBuilder,
    private readonly _translate: TranslateService,
    @Inject(DIALOG_DATA) protected readonly data: AnswerAgendaData,
    private _dialogRef: DialogRef<FormData, AnswerAgendaComponent>,
  ) {
    this.respostas = data.respostas;
    this.carregandoRespostas = data.carregandoRespostas;
    this.enviandoResposta = data.enviandoResposta;
    this.formulario = this._formBuilder.group({
      nomeAluno: this._formBuilder.nonNullable.control('', [
        Validators.required,
        Validators.pattern(/.*\S.*/),
        Validators.minLength(3),
      ]),
      comentarioResposta: this._formBuilder.nonNullable.control('', [
        Validators.required,
        Validators.pattern(/.*\S.*/),
      ]),
      arquivoSelecionado: this._formBuilder.control<File | null>(null),
    });
  }

  public resetForm(): void {
    this.formulario.reset();
    const input = this._arquivo()?.nativeElement;
    if (input) {
      input.value = '';
    }
  }

  protected onFechar() {
    this._dialogRef.close();
  }

  protected onArquivoSelecionado(input: HTMLInputElement) {
    this.formulario.controls.arquivoSelecionado.setValue(input.files?.[0] ?? null);
  }

  protected onEnviarResposta() {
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
    dados.append('aluno_nome', nomeAluno.trim());
    dados.append('comentario', comentarioResposta.trim());
    if (arquivoSelecionado) {
      dados.append('arquivo', arquivoSelecionado);
    }

    this._dialogRef.close(dados);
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
