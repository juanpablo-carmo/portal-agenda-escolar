
import { Component } from '@angular/core';
import { Observable } from 'rxjs';
import { ModalConfig, ModalService } from '../../../core/services/modal.service';
import { COMMONS_MODULES } from '../..';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [COMMONS_MODULES],
  templateUrl: './modal.component.html'
})
export class ModalComponent {
  protected modal$: Observable<ModalConfig | null>;

  constructor(
    private _modalService: ModalService
  ) {
    this.modal$ = this._modalService.modal$;
  }

  public onFechar(): void {
    this._modalService.fechar();
  }

  public onConfirmar(): void {
    this._modalService.confirmarAcao();
  }
}
