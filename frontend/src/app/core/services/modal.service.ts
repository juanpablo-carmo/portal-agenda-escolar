
import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type ModalTipo = 'sucesso' | 'erro' | 'aviso' | 'informacao' | 'confirmacao';

export interface ModalConfig {
  tipo: ModalTipo;
  titulo: string;
  mensagem: string;
  textoConfirmar?: string;
  textoCancelar?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ModalService {
  private _modalSubject = new BehaviorSubject<ModalConfig | null>(null);
  private _resolverConfirmacao: ((confirmado: boolean) => void) | null = null;

  public modal$ = this._modalSubject.asObservable();

  public abrir(config: ModalConfig): void {
    this._resolverConfirmacao?.(false);
    this._resolverConfirmacao = null;

    this._modalSubject.next(config);
  }

  public confirmar(config: Omit<ModalConfig, 'tipo'>): Promise<boolean> {
    return new Promise((resolve) => {
      this._resolverConfirmacao?.(false);
      this._resolverConfirmacao = resolve;

      this._modalSubject.next({
        ...config,
        tipo: 'confirmacao'
      });
    });
  }

  public fechar(): void {
    const resolver = this._resolverConfirmacao;

    this._resolverConfirmacao = null;
    this._modalSubject.next(null);

    resolver?.(false);
  }

  public confirmarAcao(): void {
    const resolver = this._resolverConfirmacao;

    this._resolverConfirmacao = null;
    this._modalSubject.next(null);

    resolver?.(true);
  }
}
