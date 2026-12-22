import { useEffect, useRef, useState, useCallback } from 'react';
import { eventSchema, socketUrlValid, type CommandEvent } from '@/lib/command';
export function useWebSocket(url: string, enabled: boolean, onEvent: (event: CommandEvent) => void) {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'online' | 'reconnecting' | 'error'>('idle');
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const handler = useRef(onEvent); handler.current = onEvent;
  useEffect(() => {
    setError(''); if (!enabled) { setStatus('idle'); return; }
    if (!socketUrlValid(url)) { setStatus('error'); setError('Enter a valid secure WebSocket URL.'); return; }
    let disposed = false; let socket: WebSocket | undefined; let timer: ReturnType<typeof setTimeout> | undefined; let attempt = 0;
    const connect = () => {
      if (disposed) return;
      setStatus(attempt ? 'reconnecting' : 'connecting');
      try { socket = new WebSocket(url); } catch { setStatus('error'); setError('Connection could not be opened.'); return; }
      socket.onopen = () => { attempt = 0; setError(''); setStatus('online'); };
      socket.onmessage = (message) => {
        if (typeof message.data !== 'string' || message.data.length > 100000) { setError('Unsupported event payload.'); return; }
        try { const result = eventSchema.safeParse(JSON.parse(message.data)); if (!result.success) { setError('An invalid event was ignored.'); return; } handler.current({ ...result.data, timestamp: result.data.timestamp!, camera_id: result.data.camera_id!, event_type: result.data.event_type!, confidence: result.data.confidence!, id: crypto.randomUUID() }); }
        catch { setError('An invalid event was ignored.'); }
      };
      socket.onerror = () => setError('Connection failed. Check the server URL and access permissions.');
      socket.onclose = () => { if (disposed) return; setStatus('reconnecting'); timer = setTimeout(connect, Math.min(30000, 1000 * 2 ** attempt++)); };
    };
    connect();
    return () => { disposed = true; clearTimeout(timer); if (socket) { socket.onclose = null; socket.onmessage = null; socket.onopen = null; socket.onerror = null; socket.close(); } };
  }, [url, enabled, retry]);
  return { status, error, reconnect: useCallback(() => setRetry(v => v + 1), []) };
}
