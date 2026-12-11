import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../../services/auth.service';
import { TransitionService } from '../../../services/transition.service';

@Component({
  selector: 'app-login-transition',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (transition.isActive()) {
      <div
        class="login-splash-curtain"
        [class.is-revealing]="transition.isRevealing()"
        [style.--origin-x]="originX()"
        [style.--origin-y]="originY()"
        aria-hidden="true"
      >
        <div class="splash-glow"></div>

        <div class="splash-center">
          <div class="splash-logo-ring">
            @if (companyLogo()) {
              <img
                [src]="companyLogo()!"
                [alt]="(companyName() || 'Workspace') + ' logo'"
                class="splash-logo-img"
              />
            } @else {
              <span class="splash-monogram">{{ initials() }}</span>
            }
          </div>

          <h2 class="splash-title">{{ companyName() || 'Solaris Workspace' }}</h2>

          <div class="splash-status">
            <span class="splash-dot"></span>
            <span>Opening dashboard</span>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .login-splash-curtain {
        position: fixed;
        inset: 0;
        z-index: 9990;
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(
          --color-auth-panel-gradient,
          linear-gradient(135deg, #021d78 0%, #0d4bf4 100%)
        );
        overflow: hidden;
        animation: splashExpandFromOrigin var(--anim-splash-duration, 0.55s)
          var(--anim-splash-ease, cubic-bezier(0.4, 0, 0.2, 1)) both;
        transition:
          opacity var(--anim-splash-exit-duration, 0.45s)
            var(--anim-splash-ease, cubic-bezier(0.4, 0, 0.2, 1)),
          transform var(--anim-splash-exit-duration, 0.45s)
            var(--anim-splash-ease, cubic-bezier(0.4, 0, 0.2, 1));
        pointer-events: all;
      }

      .login-splash-curtain.is-revealing {
        pointer-events: none;
        opacity: 0;
        transform: scale(1.03);
      }

      .splash-glow {
        position: absolute;
        width: 460px;
        height: 460px;
        border-radius: 50%;
        background: radial-gradient(
          circle,
          var(--color-splash-glow, rgba(255, 255, 255, 0.18)) 0%,
          var(--color-splash-glow-secondary, rgba(96, 165, 250, 0.08)) 45%,
          transparent 72%
        );
        filter: blur(24px);
        animation: splashGlowPulse 1.8s ease-in-out infinite alternate;
      }

      .splash-center {
        position: relative;
        z-index: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 14px;
        text-align: center;
        animation: splashLogoEnter var(--anim-splash-logo-duration, 0.45s)
          var(--anim-card-ease, cubic-bezier(0.22, 1, 0.36, 1))
          var(--anim-splash-logo-delay, 0.1s) both;
      }

      .login-splash-curtain.is-revealing .splash-center {
        transition:
          transform var(--anim-splash-exit-duration, 0.35s)
            var(--anim-splash-ease, cubic-bezier(0.4, 0, 0.2, 1)),
          opacity 0.3s ease;
        transform: scale(0.92);
        opacity: 0;
      }

      .splash-logo-ring {
        width: 76px;
        height: 76px;
        border-radius: 22px;
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.18);
        box-shadow:
          0 16px 40px rgba(0, 0, 0, 0.35),
          inset 0 1px 0 rgba(255, 255, 255, 0.2);
        backdrop-filter: blur(12px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 12px;
      }

      .splash-logo-img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        border-radius: 10px;
      }

      .splash-monogram {
        font-size: 26px;
        font-weight: 800;
        letter-spacing: 0.05em;
        color: #ffffff;
      }

      .splash-title {
        margin: 0;
        font-size: 20px;
        font-weight: 600;
        letter-spacing: -0.02em;
        color: #ffffff;
      }

      .splash-status {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 5px 14px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.14);
        border: 1px solid rgba(255, 255, 255, 0.24);
        font-size: 12px;
        font-weight: 500;
        color: rgba(255, 255, 255, 0.92);
        letter-spacing: 0.01em;
      }

      .splash-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--color-splash-dot, #93c5fd);
        box-shadow: 0 0 10px #ffffff;
        animation: splashDotBlink 1s ease-in-out infinite;
      }

      @keyframes splashExpandFromOrigin {
        from {
          clip-path: circle(0px at var(--origin-x, 50%) var(--origin-y, 50%));
        }
        to {
          clip-path: circle(160vmax at var(--origin-x, 50%) var(--origin-y, 50%));
        }
      }

      @keyframes splashLogoEnter {
        from {
          opacity: 0;
          transform: translateY(14px) scale(0.9);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }

      @keyframes splashGlowPulse {
        from {
          transform: scale(0.94);
          opacity: 0.75;
        }
        to {
          transform: scale(1.08);
          opacity: 1;
        }
      }

      @keyframes splashDotBlink {
        0%,
        100% {
          opacity: 0.45;
          transform: scale(0.85);
        }
        50% {
          opacity: 1;
          transform: scale(1.15);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .login-splash-curtain,
        .splash-center,
        .splash-glow,
        .splash-dot {
          animation: none !important;
        }
      }
    `,
  ],
})
export class LoginTransitionComponent {
  readonly transition = inject(TransitionService);
  private readonly authService = inject(AuthService);

  readonly companyName = this.authService.companyName;
  readonly companyLogo = this.authService.companyLogo;
  readonly originX = computed(() => {
    const pt = this.transition.origin();
    return pt ? `${pt.x}px` : '50%';
  });
  readonly originY = computed(() => {
    const pt = this.transition.origin();
    return pt ? `${pt.y}px` : '50%';
  });
  readonly initials = computed(() => {
    const source = (this.companyName() || this.authService.companyCode() || 'SW').trim();
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  });
}
