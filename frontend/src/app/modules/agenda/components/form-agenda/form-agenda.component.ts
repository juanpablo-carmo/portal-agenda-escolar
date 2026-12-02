import {
  Component,
  EventEmitter,
  Input,
  Output,
  OnInit,
  OnChanges,
  SimpleChanges,
  AnimationCallbackEvent,
} from '@angular/core';

import {
  FormGroup,
  FormControl,
  FormBuilder,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
} from '@angular/forms';

import { COMMONS_MODULES } from '../../../../shared';
import { TranslateService } from '@ngx-translate/core';
import { ModalService } from '../../../../core/services/modal.service';
import { MAT_DATE_LOCALE, MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

export interface Perfil {
  id: number;
  nome: string;
  tipo: string;
}

type FormularioAgenda = FormGroup<{
  titulo: FormControl<string>;
  descricao: FormControl<string>;
  dataEventoData: FormControl<Date | null>;
  perfilId: FormControl<number>;
}>;

@Component({
  selector: 'app-form-agenda',
  imports: [
    COMMONS_MODULES,
    ReactiveFormsModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    MatNativeDateModule,
    MatSelectModule,
  ],
  providers: [{ provide: MAT_DATE_LOCALE, useValue: 'pt-BR' }],
  templateUrl: './form-agenda.component.html',
})
export class FormAgendaComponent implements OnInit, OnChanges {
  @Input() public perfis: Perfil[] = [];
  @Input() public salvando = false;
  @Input() public mensagem = '';
  @Input() public mensagemErro = false;

  @Output() public cadastrar = new EventEmitter<{
    titulo: string;
    descricao: string;
    dataEvento: string;
    perfilId: number;
  }>();

  protected formulario: FormularioAgenda;

  protected idiomaAtual = 'pt-BR';

  private _idiomasSuportados = ['pt-BR', 'en'];

  constructor(
    private _translate: TranslateService,
    private _form: FormBuilder,
    private _modalService: ModalService,
  ) {
    this.formulario = this._form.nonNullable.group({
      titulo: ['', [Validators.required, Validators.minLength(3)]],
      descricao: ['', [Validators.required]],
      dataEventoData: new FormControl<Date | null>(null, [Validators.required]),
      perfilId: [0, [Validators.min(1)]],
    });
  }

  public ngOnInit(): void {
    this._definirIdiomaInicial();
  }

  public ngOnChanges(changes: SimpleChanges): void {
    if (changes['perfis'] && this.perfis.length > 0) {
      const perfilAtual = this.formulario.controls['perfilId'].value;

      const perfilExiste = this.perfis.some((perfil) => perfil.id === perfilAtual);

      if (!perfilExiste) {
        this.formulario.controls['perfilId'].setValue(this.perfis[0].id);
      }
    }

    if (
      changes['mensagem'] &&
      this.mensagem === this._translate.instant('criarAgenda.agenda-sucess')
    ) {
      this._limparFormulario();
    }
  }

  public onAnimateForm(event: AnimationCallbackEvent): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    event.target.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: 'ease-out' });
  }

  public onEnviarFormulario(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.formulario.markAllAsDirty();

      this._modalService.abrir({
        tipo: 'erro',
        titulo: this._translate.instant('criarAgenda.erro-validacao-titulo'),
        mensagem: this._translate.instant('criarAgenda.campos-invalidos'),
      });

      return;
    }

    const dados = this.formulario.getRawValue();

    this.cadastrar.emit({
      titulo: dados.titulo.trim(),
      descricao: dados.descricao.trim(),
      dataEvento: this._formatarDataEvento(dados.dataEventoData),
      perfilId: dados.perfilId,
    });
  }

  public onAlterarIdioma(idioma: string): void {
    if (!this._idiomasSuportados.includes(idioma)) {
      return;
    }

    this.idiomaAtual = idioma;

    this._translate.use(idioma);

    localStorage.setItem('idioma', idioma);
  }

  protected obterErroTitulo(campo: AbstractControl): string | null {
    if (campo.hasError('required')) {
      return 'criarAgenda.titulo-obrigatorio';
    }

    if (campo.hasError('minlength')) {
      return 'criarAgenda.titulo-minimo';
    }

    return null;
  }

  private _definirIdiomaInicial(): void {
    const idiomaSalvo = localStorage.getItem('idioma');
    const idiomaNavegador = navigator.language.split('-')[0];

    let idioma = 'pt-BR';

    if (idiomaSalvo && this._idiomasSuportados.includes(idiomaSalvo)) {
      idioma = idiomaSalvo;
    } else if (this._idiomasSuportados.includes(idiomaNavegador)) {
      idioma = idiomaNavegador;
    }

    this.idiomaAtual = idioma;
    this._translate.use(idioma);
  }

  private _limparFormulario(): void {
    this.formulario.reset({
      titulo: '',
      descricao: '',
      dataEventoData: null,
      perfilId: this.perfis[0]?.id ?? 0,
    });
  }

  private _formatarDataEvento(data: Date | null): string {
    if (!data) {
      return '';
    }

    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');

    return `${ano}-${mes}-${dia}`;
  }
}
