import { useState } from 'react';
import { Play, Copy, Cpu, Network, Activity } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Button } from '@/components/ui/button';
import { Tool, ToolHeader, ToolContent } from '@/components/ai-elements/tool';
import { sandboxDocument, telemetrySchema } from '@/lib/command';
import type { z } from 'zod';
import { toast } from 'sonner';
export function LiveCodePreview({ code,language }: { code:string;language:string }) {
  const [document,setDocument]=useState<string|null>(null);
  const [run,setRun]=useState(0);
  const supported=/^(html|svg|js|javascript|css)$/.test(language);
  return <div className="not-prose border-t border-border p-2"><div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{supported?'Isolated browser sandbox':'Preview unavailable for this language'}</span><div className="flex gap-1"><Button size="sm" variant="ghost" aria-label="Copy code" onClick={()=>{void navigator.clipboard.writeText(code).then(()=>toast.success('Code copied')).catch(()=>toast.error('Could not copy code'));}}><Copy /></Button><Button size="sm" variant="secondary" disabled={!supported} onClick={()=>{setDocument(sandboxDocument(code,language));setRun(v=>v+1);}}><Play />Run</Button></div></div>{document && <iframe key={run} title="Live code sandbox" sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={document} className="mt-2 h-64 w-full rounded-md border border-border bg-background" />}</div>;
}
export function TelemetryOutput({ data }: { data:z.infer<typeof telemetrySchema> }) {
  const distribution=[{name:'Info',count:data.logs.info,color:'hsl(var(--command-info))'},{name:'Warning',count:data.logs.warning,color:'hsl(var(--warning))'},{name:'Critical',count:data.logs.critical,color:'hsl(var(--danger))'}];
  return <div className="not-prose space-y-3" aria-label="System telemetry"><div className="grid grid-cols-1 gap-3 sm:grid-cols-3">{[{name:'CPU',value:data.cpu,icon:Cpu},{name:'GPU',value:data.gpu,icon:Activity}].map(m=><div key={m.name} className="rounded-md border border-border p-3"><div className="flex items-center gap-2 text-xs text-muted-foreground"><m.icon className="h-4 w-4" />{m.name}</div><div className="mt-2 font-mono text-xl">{m.value}%</div><progress aria-label={`${m.name} usage`} max={100} value={m.value} className="mt-2 h-1 w-full accent-primary" /></div>)}<div className="rounded-md border border-border p-3"><div className="flex items-center gap-2 text-xs text-muted-foreground"><Network className="h-4 w-4" />Network</div><div className="mt-2 font-mono text-xl">{data.network_mbps}<span className="ml-1 text-xs text-muted-foreground">Mbps</span></div></div></div><div className="h-44 w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={distribution}><XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={11} /><YAxis allowDecimals={false} stroke="hsl(var(--muted-foreground))" fontSize={11} /><Tooltip contentStyle={{background:'hsl(var(--popover))',borderColor:'hsl(var(--border))',color:'hsl(var(--foreground))'}} /><Bar dataKey="count" radius={[4,4,0,0]}>{distribution.map(d=><Cell key={d.name} fill={d.color} />)}</Bar></BarChart></ResponsiveContainer></div><Tool defaultOpen={false}><ToolHeader type="dynamic-tool" toolName="system-telemetry" title="System telemetry · raw output" state="output-available" /><ToolContent><pre className="overflow-x-auto text-xs">{JSON.stringify(data,null,2)}</pre></ToolContent></Tool></div>;
}
