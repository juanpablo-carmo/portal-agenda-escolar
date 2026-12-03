
import { afterNextRender, Component } from '@angular/core';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
} from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { COMMONS_MODULES } from './shared';
import { LoadingService } from './core/services/loading.service';
import { ModalComponent } from './shared/componets/modal/modal.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [COMMONS_MODULES, ModalComponent],
  templateUrl: './app.html'
})
export class App {
  constructor(
    protected loading: LoadingService,
    private _router: Router,
  ) {
    afterNextRender(() => this.loading.onInitialRenderCompleted());

    this._router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.loading.onNavigationStarted();
      } else if (
        event instanceof NavigationEnd ||
        event instanceof NavigationCancel ||
        event instanceof NavigationError
      ) {
        this.loading.onNavigationCompleted();
      }
    });
  }
}
