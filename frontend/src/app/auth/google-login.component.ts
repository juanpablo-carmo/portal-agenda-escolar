import { CommonModule } from '@angular/common';
import { Component, NgZone, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from './auth.service';

interface GoogleCodeResponse {
  code?: string;
  error?: string;
}

interface GoogleCodeClient {
  requestCode(): void;
}
interface Dica {
  titulo: string;
  mensagem: string;
  icone: number;
}

interface GoogleIdentityApi {
  accounts: {
    oauth2: {
      initCodeClient(options: {
        client_id: string;
        scope: string;
        ux_mode: 'popup';
        select_account?: boolean;
        callback: (response: GoogleCodeResponse) => void;
        error_callback?: (error: { type: string }) => void;
      }): GoogleCodeClient;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentityApi;
  }
}

@Component({
  selector: 'app-google-login',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './google-login.component.html',
})
export class GoogleLoginComponent implements OnInit, OnDestroy {
  protected carregando = true;
  protected erro = '';
  protected animacaoConcluida = false;
  protected dicas: Dica[] = [
    {
      titulo: 'Organize suas agendas',
      mensagem: 'Acompanhe os eventos escolares de maneira simples e organizada.',
      icone: 1,
    },
    {
      titulo: 'Acompanhe as atividades',
      mensagem: 'Consulte as atividades e mantenha-se atualizado.',
      icone: 2,
    },
    {
      titulo: 'Compartilhe informações',
      mensagem: 'Facilite a comunicação entre os participantes.',
      icone: 3,
    },
    {
      titulo: 'Aprimore o novo portal',
      mensagem:
        'Queremos evoluir com você. Envie suas sugestões e ajude a tornar esta nova versão ainda melhor.',
      icone: 4,
    },
  ];
  protected dicaAtual = 0;
  protected estadoDica: 'visivel' | 'saindo' | 'preparandoEntrada' | 'entrando' = 'visivel';

  private _googleCodeClient: GoogleCodeClient | null = null;
  private _clientId: string | null = null;
  private _returnUrl = '/';
  private _intervaloDicas: ReturnType<typeof setInterval> | null = null;
  private _timeoutSaidaDica: ReturnType<typeof setTimeout> | null = null;
  private _timeoutEntradaDica: ReturnType<typeof setTimeout> | null = null;
  private _timeoutAnimacao: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly _auth: AuthService,
    private readonly _route: ActivatedRoute,
    private readonly _router: Router,
    private readonly _zone: NgZone,
  ) {}

  public ngOnInit(): void {
    const requestedReturnUrl = this._route.snapshot.queryParamMap.get('returnUrl');

    if (requestedReturnUrl?.startsWith('/') && !requestedReturnUrl.startsWith('//')) {
      this._returnUrl = requestedReturnUrl;
    }

    if (this._auth.isAuthenticated) {
      void this._router.navigateByUrl(this._returnUrl);
      return;
    }

    this._iniciarTrocaDicas();

    this._auth.getGoogleConfig().subscribe({
      next: ({ clientId }) => {
        if (!clientId) {
          this.erro = 'O login do Google ainda não está configurado no servidor.';
          this.carregando = false;
          return;
        }

        this._clientId = clientId;
        this._inicializarGoogle();
      },
      error: () => {
        this.erro = 'Não foi possível conectar ao servidor de autenticação.';
        this.carregando = false;
      },
    });
    this._timeoutAnimacao = setTimeout(() => {
      this.animacaoConcluida = true;
      this._timeoutAnimacao = null;
    }, 50);
  }

  public ngOnDestroy(): void {
    if (this._intervaloDicas) {
      clearInterval(this._intervaloDicas);
    }
    if (this._timeoutSaidaDica) clearTimeout(this._timeoutSaidaDica);
    if (this._timeoutEntradaDica) clearTimeout(this._timeoutEntradaDica);
    if (this._timeoutAnimacao) clearTimeout(this._timeoutAnimacao);
  }

  public onAcessarComGoogle(): void {
    this.erro = '';
    this._googleCodeClient?.requestCode();
  }

  private _iniciarTrocaDicas(): void {
    this._intervaloDicas = setInterval(() => {
      this.estadoDica = 'saindo';

      this._timeoutSaidaDica = setTimeout(() => {
        this.dicaAtual = (this.dicaAtual + 1) % this.dicas.length;
        this.estadoDica = 'preparandoEntrada';

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            this.estadoDica = 'entrando';
            this._timeoutEntradaDica = setTimeout(() => {
              this.estadoDica = 'visivel';
              this._timeoutEntradaDica = null;
            }, 700);
          });
        });
      }, 700);
    }, 5000);
  }

  private _inicializarGoogle(): void {
    this._carregarBibliotecaGoogle()
      .then(() => {
        const google = window.google;

        if (!google || !this._clientId) {
          throw new Error('Google Identity Services não carregou.');
        }

        this._googleCodeClient = google.accounts.oauth2.initCodeClient({
          client_id: this._clientId,
          scope: 'openid email profile',
          ux_mode: 'popup',
          select_account: true,
          callback: (response) => {
            this._zone.run(() => {
              if (!response.code) {
                this.erro = 'Não foi possível obter a autorização do Google.';
                this.carregando = false;
                return;
              }

              this._entrar(response.code);
            });
          },
        });

        this.carregando = false;
      })
      .catch(() => {
        this.erro = 'Não foi possível carregar o serviço do Google.';
        this.carregando = false;
      });
  }

  private _carregarBibliotecaGoogle(): Promise<void> {
    if (window.google) return Promise.resolve();

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-google-identity]',
    );

    if (existingScript) {
      return new Promise((resolve, reject) => {
        existingScript.addEventListener('load', () => resolve(), { once: true });
        existingScript.addEventListener('error', () => reject(), { once: true });
      });
    }

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.dataset['googleIdentity'] = 'true';
      script.onload = () => resolve();
      script.onerror = () => reject();
      document.head.appendChild(script);
    });
  }

  private _entrar(code: string): void {
    this.erro = '';
    this.carregando = true;

    this._auth.loginWithGoogle(code).subscribe({
      next: () => void this._router.navigateByUrl(this._returnUrl),
      error: (error) => {
        this.erro =
          error.status === 503
            ? 'O login do Google ainda não está configurado no servidor.'
            : 'Não foi possível validar sua conta Google. Tente novamente.';
        this.carregando = false;
      },
    });
  }
}
