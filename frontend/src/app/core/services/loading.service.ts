import {
  afterNextRender,
  inject,
  Injectable,
  Injector,
  runInInjectionContext,
  signal,
} from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  public isLoading = signal(true);

  private _injector = inject(Injector);
  private _pendingRequests = 0;
  private _initialRenderComplete = false;
  private _navigationComplete = false;
  private _startupComplete = false;
  private _readinessCheckId = 0;

  public onInitialRenderCompleted(): void {
    this._initialRenderComplete = true;
    this._scheduleReadinessCheck();
  }

  public onNavigationStarted(): void {
    if (this._startupComplete) return;

    this._navigationComplete = false;
    this.isLoading.set(true);
    this._readinessCheckId++;
  }

  public onNavigationCompleted(): void {
    if (this._startupComplete) return;

    this._navigationComplete = true;
    this._scheduleReadinessCheck();
  }

  public onRequestStarted(): void {
    this._pendingRequests++;
    if (!this._startupComplete) {
      this.isLoading.set(true);
      this._readinessCheckId++;
    }
  }

  public onRequestFinished(): void {
    this._pendingRequests = Math.max(0, this._pendingRequests - 1);
    if (this._startupComplete) return;

    this._scheduleReadinessCheck();
  }

  private _scheduleReadinessCheck(): void {
    if (this._pendingRequests > 0 || !this._initialRenderComplete || !this._navigationComplete) {
      return;
    }

    const checkId = ++this._readinessCheckId;
    runInInjectionContext(this._injector, () => {
      afterNextRender(() => {
        if (checkId !== this._readinessCheckId || this._pendingRequests > 0) {
          return;
        }

        void this._waitForPageAssets().catch(() => undefined).then(() => {
          if (
            checkId === this._readinessCheckId &&
            this._pendingRequests === 0 &&
            this._navigationComplete
          ) {
            this._startupComplete = true;
            this.isLoading.set(false);
          }
        });
      });
    });
  }

  private async _waitForPageAssets(): Promise<void> {
    const images = Array.from(document.images).filter((image) => {
      if (!image.currentSrc && !image.src) return false;
      if (image.loading !== 'lazy') return true;

      const bounds = image.getBoundingClientRect();
      return (
        bounds.width > 0 &&
        bounds.height > 0 &&
        bounds.bottom > 0 &&
        bounds.top < window.innerHeight
      );
    });
    const imageDecodes = images.map((image) =>
      image.decode ? image.decode().catch(() => undefined) : this._waitForImage(image),
    );
    const fontsReady = document.fonts?.ready.catch(() => undefined) ?? Promise.resolve();

    let timeout: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
      Promise.all([...imageDecodes, fontsReady]),
      new Promise<void>((resolve) => {
        timeout = setTimeout(resolve, 4000);
      }),
    ]);
    if (timeout) clearTimeout(timeout);
  }

  private _waitForImage(image: HTMLImageElement): Promise<void> {
    if (image.complete) {
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      let timeout: ReturnType<typeof setTimeout>;
      const finish = (): void => {
        clearTimeout(timeout);
        image.removeEventListener('load', finish);
        image.removeEventListener('error', finish);
        resolve();
      };
      timeout = setTimeout(finish, 4000);
      image.addEventListener('load', finish, { once: true });
      image.addEventListener('error', finish, { once: true });
    });
  }
}
