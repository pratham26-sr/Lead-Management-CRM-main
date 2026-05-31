const API_BASE = '/api/v1';

export class RealtimeService {
  private eventSource: EventSource | null = null;
  private listeners: Map<string, Array<(data: any) => void>> = new Map();

  public connect(): void {
    if (this.eventSource && this.eventSource.readyState !== EventSource.CLOSED) return;

    if (this.eventSource) {
      this.eventSource.close();
    }

    const token = localStorage.getItem('accessToken');
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';
    
    // EventSource cannot send custom headers (like Authorization), so we pass the token in the query
    this.eventSource = new EventSource(`${API_BASE}/realtime/stream?token=${token || ''}`, {
      withCredentials: true,
    });

    this.eventSource.onopen = () => {
      console.log('[Realtime] SSE Connection established');
    };

    this.eventSource.onerror = (error) => {
      console.error('[Realtime] SSE Connection error. Browser will auto-reconnect.', error);
      // EventSource auto-reconnects, no explicit restart needed.
    };

    // Generic listener for all custom events
    this.eventSource.onmessage = () => {
      // EventSource triggers onmessage for default unnamed events. 
      // We are sending named events (e.g. event: LEAD_ASSIGNED) so they won't hit here.
    };

    // Setup catch-all listener registry for named events
    const supportedEvents = ['LEAD_CREATED', 'LEAD_STATUS_CHANGED', 'LEAD_ASSIGNED', 'ACTIVITY_ADDED'];
    
    supportedEvents.forEach((eventType) => {
      this.eventSource?.addEventListener(eventType, (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          this.notifyListeners(eventType, data);
        } catch (e) {
          console.error(`[Realtime] Failed to parse payload for ${eventType}`, e);
        }
      });
    });
  }

  public disconnect(): void {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
      console.log('[Realtime] SSE Connection closed manually');
    }
  }

  public subscribe(eventType: string, callback: (data: any) => void): () => void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, []);
    }
    
    this.listeners.get(eventType)!.push(callback);

    // Return unsubscribe function
    return () => {
      const currentListeners = this.listeners.get(eventType) || [];
      this.listeners.set(eventType, currentListeners.filter((cb) => cb !== callback));
    };
  }

  private notifyListeners(eventType: string, data: any): void {
    const callbacks = this.listeners.get(eventType) || [];
    callbacks.forEach((cb) => cb(data));
  }
}

export const realtimeService = new RealtimeService();
