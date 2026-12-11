import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-pending-approval',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pending-approval.component.html',
})
export class PendingApprovalComponent {
  protected checking = false;
  protected error = '';

  constructor(
    protected readonly auth: AuthService,
    private readonly _router: Router,
  ) {}

  public onVerificarAprovacao(): void {
    this.checking = true;
    this.error = '';
    this.auth.getCurrentUser(true).subscribe({
      next: (user) => {
        this.checking = false;
        if (user.role !== 'pendente') void this._router.navigateByUrl('/list');
      },
      error: () => {
        this.checking = false;
        this.error = 'Não foi possível verificar o acesso. Tente novamente.';
      },
    });
  }

  public onSair(): void {
    this.auth.logout();
  }
}
