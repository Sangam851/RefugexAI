import { useState } from 'react';
import { MapPin, Plus, Minus, LocateFixed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { CameraFeed } from '@/hooks/useCommandData';
export function CommandMap({ feeds }: { feeds: CameraFeed[] }) {
  const [zoom,setZoom] = useState(1);
  const [selected,setSelected] = useState('');
  const positioned = feeds.filter(f => f.latitude !== null && f.longitude !== null);
  return <section className="command-map relative min-h-44 overflow-hidden border-t border-border" aria-label="Interactive camera map placeholder">
    <div className="absolute left-3 top-3 z-10 flex items-center gap-2 font-mono text-[10px] text-muted-foreground"><MapPin className="h-3 w-3" /> SPATIAL OVERVIEW <span className="command-tag info">PLACEHOLDER</span></div>
    <div className={`map-lines map-zoom-${zoom}`}><svg viewBox="0 0 600 180" className="h-full w-full" aria-hidden="true"><path d="M0 155L155 65L300 105L600 25M40 0L205 180M220 0L395 180M480 0L360 180M0 90L600 120M0 40L600 60" /></svg></div>
    <div className="relative flex min-h-44 flex-col items-center justify-center gap-1 pt-6"><LocateFixed className="h-6 w-6 text-primary" /><span className="text-xs">{selected || (positioned.length ? `${positioned.length} located cameras` : 'No camera locations')}</span><span className="text-[10px] text-muted-foreground">{selected ? 'Camera selected' : 'Spatial canvas · map layer not connected'}</span>
      <div className="mt-2 flex flex-wrap justify-center gap-1">{positioned.map(f => <Button size="sm" variant="outline" key={f.id} onClick={() => setSelected(`${f.name} · ${f.latitude?.toFixed(3)}, ${f.longitude?.toFixed(3)}`)}><MapPin className="h-3 w-3" />{f.name}</Button>)}</div>
    </div>
    <div className="absolute bottom-3 right-3 flex flex-col gap-1"><Button variant="outline" size="icon" className="h-7 w-7" aria-label="Zoom in" disabled={zoom===3} onClick={() => setZoom(v=>Math.min(3,v+1))}><Plus /></Button><Button variant="outline" size="icon" className="h-7 w-7" aria-label="Zoom out" disabled={zoom===1} onClick={() => setZoom(v=>Math.max(1,v-1))}><Minus /></Button></div>
  </section>;
}
