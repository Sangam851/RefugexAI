import { renderHook, act, waitFor } from '@testing-library/react';
import { vi, it, expect } from 'vitest';
import { useWebSocket } from './useWebSocket';
it('validates incoming events and closes on unmount', async()=>{
 let socket: { onopen?: ()=>void; onmessage?: (m:{data:string})=>void; onclose?:()=>void; close: ReturnType<typeof vi.fn> };
 class MockSocket { close=vi.fn(); constructor(){socket=this;} }
 vi.stubGlobal('WebSocket',MockSocket);
 const onEvent=vi.fn(); const {result,unmount}=renderHook(()=>useWebSocket('wss://example.com/events',true,onEvent));
 act(()=>socket.onopen?.()); expect(result.current.status).toBe('online');
 act(()=>socket.onmessage?.({data:JSON.stringify({timestamp:'2026-10-18T06:00:00Z',camera_id:'cam-3',event_type:'Critical',confidence:0.98})}));
 expect(onEvent.mock.calls[0][0].camera_id).toBe('cam-3');expect(onEvent.mock.calls[0][0].severity).toBe('Critical');
 act(()=>socket.onmessage?.({data:'invalid'})); await waitFor(()=>expect(result.current.error).toContain('invalid'));expect(onEvent).toHaveBeenCalledTimes(1);
 unmount();expect(socket.close).toHaveBeenCalled();vi.unstubAllGlobals();
});
