import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { LoaderComponent } from '../loader/loader.component';

@Component({
  selector: 'app-card',
  standalone: true,
  imports: [CommonModule, LoaderComponent],
  template: `
    <section class="card">
      @if (title || subtitle) {
        <header class="card-header">
          @if (title) {
            <h2 class="card-title">{{ title }}</h2>
          }
          @if (subtitle) {
            <p class="card-subtitle">{{ subtitle }}</p>
          }
        </header>
      }

      <div class="card-body">
        @if (loading) {
          <app-loader [overlay]="true" size="md" [label]="loadingText"></app-loader>
        }
        <ng-content></ng-content>
      </div>
    </section>
  `,
  styles: [
    `
      .card {
        position: relative;
        background: var(--color-surface);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        box-shadow: var(--shadow-card);
        padding: 1.75rem;
      }

      .card-header {
        margin-bottom: 1.25rem;
      }

      .card-title {
        margin: 0;
        font-size: 1.25rem;
        font-weight: 700;
        color: var(--color-text);
      }

      .card-subtitle {
        margin: 0.35rem 0 0;
        font-size: 0.9rem;
        color: var(--color-text-muted);
      }

      .card-body {
        position: relative;
        min-height: 2rem;
      }
    `,
  ],
})
export class CardComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() loading = false;
  @Input() loadingText = 'Loading...';
}
