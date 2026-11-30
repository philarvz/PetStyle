import { Client, type IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

export type RealtimeMode = 'socket' | 'polling';

export function getRealtimeMode(): RealtimeMode {
  const mode = (import.meta.env.VITE_REALTIME_MODE ?? 'socket') as RealtimeMode;
  return mode === 'polling' ? 'polling' : 'socket';
}

const WS_URL = import.meta.env.VITE_WS_URL ?? 'http://localhost:8089/ws';

type SubscriptionHandler = (message: IMessage) => void;

/**
 * Cliente STOMP con plan de contingencia en 3 capas:
 *
 *   1. socket+SockJS → negocia WebSocket; si el proxy no permite
 *      upgrade, SockJS cae a HTTP streaming o long-polling solo.
 *   2. reconexion con backoff y limite de intentos. Si se agotan,
 *      onFallback() avisa a la app para que apague el realtime.
 *   3. fuera de esta clase, cada vista usa TanStack Query con
 *      refetchInterval (ver REALTIME_REFETCH_INTERVAL_MS) como
 *      fuente de datos siempre fresca.
 *
 * Si VITE_REALTIME_MODE=polling la clase no conecta en absoluto.
 */
export class RealtimeClient {
  private client: Client | null = null;
  private maxAttempts = 5;
  private attempt = 0;
  private onFallback?: () => void;

  connect(onFallback?: () => void) {
    this.onFallback = onFallback;
    if (getRealtimeMode() === 'polling') {
      this.onFallback?.();
      return;
    }

    this.client = new Client({
      webSocketFactory: () => new SockJS(WS_URL),
      reconnectDelay: 3_000,
      heartbeatIncoming: 10_000,
      heartbeatOutgoing: 10_000,
      debug: () => {},
    });

    this.client.onStompError = () => this.handleFailure();
    this.client.onWebSocketError = () => this.handleFailure();

    this.client.activate();
  }

  subscribe(topic: string, handler: SubscriptionHandler): () => void {
    if (!this.client) return () => {};
    const sub = this.client.subscribe(topic, handler);
    return () => sub.unsubscribe();
  }

  disconnect() {
    this.client?.deactivate();
    this.client = null;
    this.attempt = 0;
  }

  private handleFailure() {
    this.attempt += 1;
    if (this.attempt >= this.maxAttempts) {
      this.disconnect();
      this.onFallback?.();
    }
  }
}

export const realtime = new RealtimeClient();
