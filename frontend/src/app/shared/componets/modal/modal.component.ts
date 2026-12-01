
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Observable } from 'rxjs';
import { ModalConfig, ModalService } from '../../../core/services/modal.service';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule],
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
