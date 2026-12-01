import type { SocketStageEvent } from '../types/aigameria';

type SocketListener = (event: SocketStageEvent) => void;

function resolveWebSocketUrl(): string {
  const configured = (import.meta.env.VITE_WS_URL || '').trim();
  if (configured) return configured;

  if (typeof window !== 'undefined') {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/api/v1/ws`;
  }
  return 'ws://localhost:3000/api/v1/ws';
}

export class AigameriaSocketClient {
  private socket: WebSocket | null = null;
  private listeners = new Set<SocketListener>();
  private reconnectTimer: number | null = null;
  private closedByClient = false;

  connect(): void {
    if (typeof window === 'undefined' || this.socket) return;
    this.closedByClient = false;

    try {
      const ws = new WebSocket(resolveWebSocketUrl());
      this.socket = ws;

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(String(event.data)) as SocketStageEvent;
          if (parsed && typeof parsed.type === 'string') {
            for (const listener of this.listeners) {
              listener(parsed);
            }
          }
        } catch {
          // Ignore malformed non-JSON frames
        }
      };

      ws.onclose = () => {
        this.socket = null;
        if (!this.closedByClient && typeof window !== 'undefined') {
          this.reconnectTimer = window.setTimeout(() => {
            this.connect();
          }, 4000);
        }
      };

      ws.onerror = () => {
        // Handled quietly via onclose reconnect
      };
    } catch {
      this.socket = null;
    }
  }

  subscribe(listener: SocketListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  send(event: SocketStageEvent): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(event));
    }
  }

  disconnect(): void {
    this.closedByClient = true;
    if (this.reconnectTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      try {
        this.socket.close();
      } catch {
        // Ignore close errors
      }
      this.socket = null;
    }
  }
}

export const aigameriaSocketClient = new AigameriaSocketClient();
