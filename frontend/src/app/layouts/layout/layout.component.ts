import { Dialog } from '@angular/cdk/dialog';
import { Component, afterNextRender } from '@angular/core';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { COMMONS_MODULES } from '../../shared';
import { PerfilComponent } from '../popover/perfil/perfil.component';
import { AuthService } from '../../auth/auth.service';
import { SupportComponent } from '../../shared/componets/modal/support/support.component';
import { forkJoin } from 'rxjs';

@Component({
  imports: [COMMONS_MODULES, PerfilComponent],
  templateUrl: './layout.component.html',
})
export class LayoutComponent {
  protected itemAtivo = 1;
  protected menuAberto = false;
  protected idioma = false;

  constructor(
    private _translate: TranslateService,
    protected router: Router,
    private readonly _auth: AuthService,
    private _dialog: Dialog,
  ) {
    const idiomaSalvo = localStorage.getItem('idioma') || 'pt-BR';

    this.itemAtivo = idiomaSalvo === 'pt-BR' ? 1 : 2;

    this._translate.use(idiomaSalvo);
  }

  protected get podeEditarAgendas(): boolean {
    return this._auth.user?.role === 'editor' || this._auth.user?.role === 'administrador';
  }

  protected get isAdministrador(): boolean {
    return this._auth.user?.role === 'administrador';
  }

  public onSelecionarIdioma(item: number, idioma: string): void {
    this.itemAtivo = item;

    this._translate.use(idioma).subscribe({
      next: () => console.log('Idioma alterado:', idioma),
      error: (erro) => console.error('Erro ao alterar idioma:', erro),


    });

    localStorage.setItem('idioma', idioma);
  }

  public onAlternarIdioma(): void {
    const idioma = this.itemAtivo === 1 ? 'en' : 'pt-BR';
    const item = idioma === 'en' ? 2 : 1;

    this.onSelecionarIdioma(item, idioma);
  }

  public onAbrirModal(): void {
    this._dialog.open(SupportComponent, {
      width: '450px',
      maxWidth: '90vw',
      disableClose: false,
      hasBackdrop: true,
      backdropClass: 'bg-black/40',
    });
  }
}
