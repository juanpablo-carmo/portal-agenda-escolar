import { Component, OnInit, inject } from '@angular/core';
import { COMMONS_MODULES } from '../../../shared';
import { AuthService } from '../../../auth/auth.service';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [COMMONS_MODULES],
  templateUrl: './perfil.component.html',
})
export class PerfilComponent implements OnInit {

  protected perfilAberto = false;
  protected abaAtiva = 'perfil';
  protected modoEscuro = false;

  private readonly _auth = inject(AuthService);

  protected get nomeUsuario(): string {
    return this._auth.user?.name ?? 'Usuário';
  }

  protected get emailUsuario(): string {
    return this._auth.user?.email ?? '';
  }

  protected get avatarUsuario(): string {
    return 'assets/images/empty-avatar.png';
  }

  protected get roleUsuario(): string {
    return this._auth.user?.role ?? '';
  }

  public ngOnInit(): void {
    this.modoEscuro = localStorage.getItem('tema') === 'escuro';
    document.documentElement.classList.toggle('dark', this.modoEscuro);
  }

  public onAlternarTema(): void {
    this.modoEscuro = !this.modoEscuro;
    document.documentElement.classList.toggle('dark', this.modoEscuro);
    localStorage.setItem('tema', this.modoEscuro ? 'escuro' : 'claro');
  }

  public onAlternarPerfil(): void {
    this.perfilAberto = !this.perfilAberto;
  }

  public onSelecionarAba(aba: string): void {
    this.abaAtiva = aba;
  }

  public onSair(): void {
    this.perfilAberto = false;
    this._auth.logout();
  }
}
