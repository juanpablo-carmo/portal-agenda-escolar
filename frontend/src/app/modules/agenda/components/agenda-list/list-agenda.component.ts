import {
  Component,
  DestroyRef,
  EventEmitter,
  Input,
  Output,
  inject,
  AnimationCallbackEvent,
  OnInit,
} from '@angular/core';

import { COMMONS_MODULES } from '../../../../shared';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';

export interface Agenda {
  id: number;
  perfil_id: number;
  titulo: string;
  descricao: string | null;
  data_evento: string;
  status: string;
}

@Component({
  selector: 'app-list-agenda',
  imports: [COMMONS_MODULES, TranslatePipe, DatePipe],
  templateUrl: './list-agenda.component.html',
  styleUrl: './list-agenda.component.css',
})
export class ListAgendaComponent implements OnInit {
  @Input() public agendas: Agenda[] = [];
  @Input() public agendaSelecionadaId: number | null = null;
  @Input() public canDelete = false;
  @Input() public carregando = false;
  @Input() public erro = '';

  @Output() public selecionar = new EventEmitter<number>();
  @Output() public excluir = new EventEmitter<Agenda>();

  protected idiomaAtual = 'pt-BR';

  private readonly _translate = inject(TranslateService);
  private readonly _destroyRef = inject(DestroyRef);

  public ngOnInit(): void {
    this.idiomaAtual = this._translate.currentLang() || 'pt-BR';

    this._translate.onLangChange
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((evento) => {
        this.idiomaAtual = evento.lang;
      });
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
}
