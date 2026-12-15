import { Injectable, OnDestroy, inject, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { Socket, io } from 'socket.io-client';
import { ApiService } from '../../../services/api.service';
import { AuthService } from '../../../services/auth.service';
import {
  SocketConversationEvent,
  SocketLeadCreatedEvent,
  SocketMessageEvent,
} from './chatbot.models';

@Injectable({ providedIn: 'root' })
export class ChatbotSocketService implements OnDestroy {
  private readonly api = inject(ApiService);
  private readonly authService = inject(AuthService);

  private socket: Socket | null = null;

  readonly connected = signal(false);
  readonly messageNew$ = new Subject<SocketMessageEvent>();
  readonly conversationUpdated$ = new Subject<SocketConversationEvent>();
  readonly leadCreated$ = new Subject<SocketLeadCreatedEvent>();

  connect(): void {
    const token = this.authService.token();
    if (!token) {
      this.disconnect();
      return;
    }

    if (this.socket?.connected) {
      return;
    }

    this.disconnect();

    const origin = this.api.getApiOrigin();
    this.socket = io(origin, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1500,
    });

    this.socket.on('connect', () => {
      this.connected.set(true);
    });

    this.socket.on('disconnect', () => {
      this.connected.set(false);
    });

    this.socket.on('connect_error', () => {
      this.connected.set(false);
    });

    this.socket.on('message:new', (payload: SocketMessageEvent) => {
      this.messageNew$.next(payload);
    });

    this.socket.on('conversation:updated', (payload: SocketConversationEvent) => {
      this.conversationUpdated$.next(payload);
    });

    this.socket.on('lead:created', (payload: SocketLeadCreatedEvent) => {
      this.leadCreated$.next(payload);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.connected.set(false);
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}
