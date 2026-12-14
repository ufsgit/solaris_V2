import {
  Directive,
  ElementRef,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
} from '@angular/core';

@Directive({
  selector: '[appRowGlider]',
  standalone: true,
})
export class RowGliderDirective implements OnInit, OnChanges, OnDestroy {
  @Input('appRowGlider') enabled: boolean | '' = true;

  private glider?: HTMLDivElement;
  private activeRow?: HTMLElement;
  private visible = false;
  private observer?: MutationObserver;
  private cleanupListeners: Array<() => void> = [];

  constructor(
    private readonly el: ElementRef<HTMLElement>,
    private readonly ngZone: NgZone,
  ) {}

  private get isEnabled(): boolean {
    return this.enabled !== false;
  }

  ngOnInit(): void {
    this.ngZone.runOutsideAngular(() => {
      const host = this.el.nativeElement;
      if (getComputedStyle(host).position === 'static') {
        host.style.position = 'relative';
      }

      const glider = document.createElement('div');
      glider.className = 'row-glider';
      glider.setAttribute('aria-hidden', 'true');
      host.prepend(glider);
      this.glider = glider;

      const onMouseOver = (ev: MouseEvent) => {
        if (!this.isEnabled) return;
        const target = ev.target as HTMLElement | null;
        const row = target?.closest('tbody tr:not(.empty-row)') as HTMLElement | null;
        if (!row || !host.contains(row)) return;
        if (row === this.activeRow) return;
        this.moveGlider(row);
      };

      const onMouseLeave = () => {
        this.hide();
      };

      const onResize = () => {
        this.hide();
      };

      host.addEventListener('mouseover', onMouseOver, { passive: true });
      host.addEventListener('mouseleave', onMouseLeave, { passive: true });
      window.addEventListener('resize', onResize, { passive: true });

      this.cleanupListeners.push(
        () => host.removeEventListener('mouseover', onMouseOver),
        () => host.removeEventListener('mouseleave', onMouseLeave),
        () => window.removeEventListener('resize', onResize),
      );

      this.observer = new MutationObserver(() => {
        if (this.activeRow && !host.contains(this.activeRow)) {
          this.hide();
        }
      });
      this.observer.observe(host, { childList: true, subtree: true });
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['enabled'] && !this.isEnabled) {
      this.hide();
    }
  }

  private moveGlider(row: HTMLElement): void {
    const host = this.el.nativeElement;
    const g = this.glider;
    if (!g) return;

    const wr = host.getBoundingClientRect();
    const rr = row.getBoundingClientRect();
    const y = rr.top - wr.top + host.scrollTop;

    if (!this.visible) {
      g.style.transition = 'none';
      g.style.height = `${rr.height}px`;
      g.style.transform = `translateY(${y}px)`;
      void g.offsetHeight;
      g.style.transition = '';
      this.visible = true;
    } else {
      g.style.height = `${rr.height}px`;
      g.style.transform = `translateY(${y}px)`;
    }

    g.style.opacity = '1';

    this.activeRow?.classList.remove('is-active');
    row.classList.add('is-active');
    this.activeRow = row;
  }

  hide(): void {
    if (this.glider) {
      this.glider.style.opacity = '0';
    }
    this.activeRow?.classList.remove('is-active');
    this.activeRow = undefined;
    this.visible = false;
  }

  ngOnDestroy(): void {
    this.hide();
    this.observer?.disconnect();
    this.cleanupListeners.forEach((fn) => fn());
    this.cleanupListeners = [];
    this.glider?.remove();
    this.glider = undefined;
  }
}
