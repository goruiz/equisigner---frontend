import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import { DialogService } from 'primeng/dynamicdialog';
import { routes } from './app.routes';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { EquisignerPreset } from './core/theme/equisigner.preset';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })),
    provideHttpClient(withFetch(), withInterceptors([errorInterceptor])),
    providePrimeNG({
      theme: { preset: EquisignerPreset, options: { darkModeSelector: '.app-dark' } },
    }),
    MessageService,
    ConfirmationService,
    DialogService,
  ],
};
