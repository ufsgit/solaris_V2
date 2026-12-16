import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, inject, provideZoneChangeDetection } from '@angular/core';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter, withHashLocation, withViewTransitions } from '@angular/router';

import { routes } from './app.routes';
import { TransitionService } from './services/transition.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      withHashLocation(),
      withViewTransitions({
        onViewTransitionCreated: ({ transition }) => {
          const transitionService = inject(TransitionService);
          const root = document.documentElement;

          // Keep login-to-dashboard ripple/iris-wipe & theme ink-bleed untouched
          if (
            transitionService.isActive() ||
            root.classList.contains('theme-transitioning')
          ) {
            transition.skipTransition();
            return;
          }

          root.classList.add('route-transitioning');
          transition.finished.finally(() => {
            root.classList.remove('route-transitioning');
          });
        },
      })
    ),
    provideHttpClient(),
    provideAnimationsAsync(),
  ],
};
