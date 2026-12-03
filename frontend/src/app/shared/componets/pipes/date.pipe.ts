import { Pipe, PipeTransform, inject } from '@angular/core';
import { DatePipe as AngularDatePipe } from '@angular/common';
import { TranslateService } from '@ngx-translate/core';

@Pipe({
  name: 'date',
  standalone: true,
  pure: false,
})
export class DatePipe implements PipeTransform {
  private _translate = inject(TranslateService);

  public transform(
    value: string | number | Date | null | undefined,
    format?: string,
    timezone?: string,
  ): string | null {
    const idioma = this._translate.currentLang() ?? 'pt-BR';

    return new AngularDatePipe(idioma).transform(value, format, timezone);
  }
}
