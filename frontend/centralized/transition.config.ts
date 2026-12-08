// Single source of truth for login-to-dashboard transition timings (in milliseconds).
// Keep aligned with --anim-splash-* and --anim-reveal-* tokens in _theme.scss.
export const TRANSITION_TIMINGS = {
  splashHoldMs: 1900,
  revealWindowMs: 2400,
} as const;
