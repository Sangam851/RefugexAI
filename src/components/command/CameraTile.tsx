import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { Video, Settings2, Radio } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { safeMediaUrl } from '@/lib/command';
import type { CameraFeed } from '@/hooks/useCommandData';
export function CameraTile({ id, feed, alert, onConfigure }: { id: string; feed?: CameraFeed; alert?: { severity: string; id: string }; onConfigure: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState('Not connected');
  useEffect(() => {
    const el = video.current; const url = safeMediaUrl(feed?.url);
    if (!el || !url || !feed) { setState(feed?.protocol === 'rtsp' ? 'RTSP gateway required' : 'Not connected'); return; }
    let hls: Hls | undefined; let peer: RTCPeerConnection | undefined; let resource: string | undefined; const abort = new AbortController();
    setState('Connecting');
    if (feed.protocol === 'hls') {
      if (el.canPlayType('application/vnd.apple.mpegurl')) el.src = url;
      else if (Hls.isSupported()) { hls = new Hls(); hls.loadSource(url); hls.attachMedia(el); hls.on(Hls.Events.ERROR, (_,data) => { if (data.fatal) setState('Stream unavailable'); }); }
      else { el.src = url; }
    } else if (feed.protocol === 'webrtc') {
      peer = new RTCPeerConnection(); peer.addTransceiver('video', { direction: 'recvonly' });
      peer.ontrack = event => { el.srcObject = event.streams[0] ?? new MediaStream([event.track]); };
      const pc = peer;
      (async () => {
        await pc.setLocalDescription(await pc.createOffer());
        await new Promise<void>(resolve => { if (pc.iceGatheringState === 'complete') return resolve(); const timer = setTimeout(resolve,3000); pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') { clearTimeout(timer); resolve(); } }; abort.signal.addEventListener('abort', () => { clearTimeout(timer); resolve(); }, { once:true }); });
        if (abort.signal.aborted || !pc.localDescription?.sdp) return;
        const response = await fetch(url,{ method:'POST', headers:{ 'Content-Type':'application/sdp' }, body: pc.localDescription.sdp, signal:abort.signal });
        if (!response.ok) throw new Error('WHEP failed');
        const location = response.headers.get('Location'); if (location) resource = new URL(location,url).href;
        await pc.setRemoteDescription({ type:'answer',sdp:await response.text() });
      })().catch(() => { if (!abort.signal.aborted) setState('WHEP stream unavailable'); });
    } else setState('RTSP gateway required');
    return () => { abort.abort(); hls?.destroy(); peer?.close(); el.srcObject = null; el.removeAttribute('src'); el.load(); if (resource) void fetch(resource,{method:'DELETE'}).catch(() => {}); };
  }, [feed?.url, feed?.protocol]);
  const canPlay = safeMediaUrl(feed?.url) && feed?.protocol !== 'rtsp';
  return <section key={alert?.id ?? id} className={`camera-tile ${alert ? `camera-alert-${alert.severity.toLowerCase()}` : ''}`} aria-label={`Camera ${id}`}>
    <div className="absolute inset-0 camera-grid" />
    <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-3">
      <div className="flex min-w-0 items-center gap-2 text-xs"><span className="command-camera-id">{id.replace('cam-', '').padStart(2,'0')}</span><span className="truncate">{feed?.name ?? `Camera ${id.replace('cam-','').padStart(2,'0')}`}</span></div>
      <Button size="icon" variant="ghost" className="h-7 w-7" title="Configure camera" aria-label={`Configure camera ${id}`} onClick={onConfigure}><Settings2 /></Button>
    </div>
    {canPlay ? <video ref={video} muted autoPlay playsInline controls onPlaying={() => setState('Live')} onError={() => setState('Stream unavailable')} className="absolute inset-0 h-full w-full object-contain" /> : <div className="relative flex h-full flex-col items-center justify-center gap-3 text-muted-foreground"><div className="command-crosshair"><Video className="h-6 w-6" /></div><span className="font-mono text-[10px]">AWAITING SIGNAL</span></div>}
    <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between p-3 font-mono text-[10px]"><span className={state === 'Live' ? 'text-success' : 'text-muted-foreground'}><Radio className="mr-1 inline h-3 w-3" />{state}</span><span className="text-muted-foreground">{feed?.protocol.toUpperCase() ?? 'NO FEED'}</span></div>
  </section>;
}
