import {
  Component,
  DestroyRef,
  EventEmitter,
  Input,
  Output,
  inject,
  AnimationCallbackEvent,
} from '@angular/core';
import { COMMONS_MODULES } from '../../../../shared';
import { TranslateService } from '@ngx-translate/core';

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
  imports: [COMMONS_MODULES],
  templateUrl: './list-agenda.component.html',
  styleUrl: './list-agenda.component.css',
})
export class ListAgendaComponent {
  @Input() public agendas: Agenda[] = [];
  @Input() public agendaSelecionadaId: number | null = null;
  @Input() public canDelete = false;
  @Input() public carregando = false;
  @Input() public erro = '';

  @Output() public selecionar = new EventEmitter<number>();
  @Output() public excluir = new EventEmitter<Agenda>();

  protected translate = inject(TranslateService);
  private readonly _destroyRef = inject(DestroyRef);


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
