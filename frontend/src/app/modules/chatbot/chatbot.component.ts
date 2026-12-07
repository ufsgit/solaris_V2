import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { AuthService } from '../../services/auth.service';
import { ChatbotSocketService } from './services/chatbot-socket.service';

@Component({
  selector: 'app-chatbot',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet, AppNavbarComponent],
  templateUrl: './chatbot.component.html',
  styleUrl: './chatbot.component.scss',
})
export class ChatbotComponent implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly socketService = inject(ChatbotSocketService);
  private readonly router = inject(Router);

  @ViewChild('menuAnchor') menuAnchor?: ElementRef<HTMLElement>;

  readonly isAuthenticated = computed(() => this.authService.isAuthenticated());
  readonly currentUser = this.authService.currentUser;
  readonly menuOpen = signal(false);

  readonly isAdmin = computed(() => {
    if (!this.isAuthenticated()) return true;
    const role = (this.currentUser()?.role || '').toLowerCase();
    return role === 'admin' || role === 'superadmin';
  });

  isBotsRouteActive(): boolean {
    const url = this.router.url.split('?')[0];
    return url === '/chatbot' || /^\/chatbot\/\d+\/flow$/.test(url);
  }

  toggleMenu(event: Event): void {
    event.stopPropagation();
    this.menuOpen.update((open) => !open);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.menuOpen()) return;
    const target = event.target as Node | null;
    if (this.menuAnchor && target && !this.menuAnchor.nativeElement.contains(target)) {
      this.menuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.menuOpen.set(false);
  }

  ngOnInit(): void {
    if (this.isAuthenticated()) {
      this.socketService.connect();
    }
  }

  ngOnDestroy(): void {
    this.socketService.disconnect();
  }
}
