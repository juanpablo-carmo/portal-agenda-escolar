import {
  Component,
  EventEmitter,
  Input,
  Output,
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
export class FormAgendaComponent implements OnChanges {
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

  protected formulario: FormGroup;

  private _idiomasSuportados = ['pt-BR', 'en'];

  constructor(
    private _form: FormBuilder,
    private _modalService: ModalService,
    private readonly _translate: TranslateService,
  ) {
    this.formulario = this._form.group({
      titulo: [undefined, [Validators.required, Validators.minLength(3)]],
      descricao: [undefined, [Validators.required]],
      dataEvento: [undefined, [Validators.required]],
      perfilId: [0, [Validators.min(1)]],
    });
  }


  public ngOnChanges(changes: SimpleChanges): void {
    if (changes['perfis'] && this.perfis.length > 0) {
      const perfilAtual = this.formulario.controls['perfilId'].value;

      const perfilExiste = this.perfis.some((perfil) => perfil.id === perfilAtual);

      if (!perfilExiste) {
        this.formulario.controls['perfilId'].setValue(this.perfis[0].id);
      }
    }

    if (changes['mensagem'] && this.mensagem === this._translate.instant('criarAgenda.agenda-sucess')) {
      this.formulario.reset({
        perfilId: this.formulario.value.perfilId,
      });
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

  protected obterErroTitulo(campo: AbstractControl): string | null {
    if (campo.hasError('required')) {
      return 'criarAgenda.titulo-obrigatorio';
    }

    if (campo.hasError('minlength')) {
      return 'criarAgenda.titulo-minimo';
    }

    return null;
  }


}
