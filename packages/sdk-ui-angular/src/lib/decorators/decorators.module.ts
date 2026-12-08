import { NgModule } from '@angular/core';

import { SisenseContextService } from '../services/sisense-context.service';

/**
 * Module that captures the injected {@link SisenseContextService} in a static field, so that the
 * tracking decorators, which run outside Angular dependency injection, can reach the Sisense app.
 * It is imported by `SdkUiModule`.
 */
@NgModule({
  declarations: [],
  exports: [],
})
export class DecoratorsModule {
  static sisenseContextService: SisenseContextService;

  constructor(sisenseContextService: SisenseContextService) {
    DecoratorsModule.sisenseContextService = sisenseContextService;
  }
}
