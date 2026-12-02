import { CommonModule } from '@angular/common';
import { Component, ElementRef, ViewChild, inject } from '@angular/core';
import { ThemeService } from '../../../services/theme.service';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './theme-toggle.component.html',
  styleUrl: './theme-toggle.component.scss',
})
export class ThemeToggleComponent {
  private readonly themeService = inject(ThemeService);

  @ViewChild('toggleBtn', { static: true })
  private readonly toggleBtn!: ElementRef<HTMLButtonElement>;

  readonly isDark = this.themeService.isDark;

  onToggle(event: MouseEvent): void {
    // Keyboard activation (Enter/Space) fires click with clientX === 0 && clientY === 0
    if (event.clientX === 0 && event.clientY === 0) {
      const rect = this.toggleBtn.nativeElement.getBoundingClientRect();
      this.themeService.toggle(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2
      );
      return;
    }

    this.themeService.toggle(event.clientX, event.clientY);
  }
}
