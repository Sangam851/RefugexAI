import { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, Radio, Shield, Volume2, VolumeX, Settings2, Terminal, Mic, Pause, Play, Circle, Camera, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PromptInput, PromptInputTextarea, PromptInputFooter, PromptInputSubmit } from '@/components/ai-elements/prompt-input';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useCommandData } from '@/hooks/useCommandData';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useAlertAudio, useVoiceAudio } from '@/hooks/useVoiceAudio';
import { safeMediaUrl, type CommandEvent } from '@/lib/command';
import type { Message } from '@/hooks/useChat';
import { ChatMessage } from '@/components/chat/ChatMessage';
import { CameraTile } from './CameraTile';
import { CommandMap } from './CommandMap';
import { CameraSettings, CommandSettings } from './CommandSettings';
import { toast } from 'sonner';
export function CommandWorkspace({ messages,isTyping,onSend,onStop }: { messages:Message[];isTyping:boolean;onSend:(text:string)=>Promise<void>;onStop:()=>void }) {
  const data=useCommandData();
  const [settingsOpen,setSettingsOpen]=useState(false);
  const [cameraId,setCameraId]=useState<string|null>(null);
  const [connected,setConnected]=useState(false);
  const [events,setEvents]=useState<CommandEvent[]>([]);
  const [alerts,setAlerts]=useState<Record<string,{severity:string;id:string}>>({});
  const [paused,setPaused]=useState(false); const [filter,setFilter]=useState('All');
  const [text,setText]=useState(''); const [sound,setSound]=useState(false);
  const timers=useRef(new Map<string,ReturnType<typeof setTimeout>>());
  const audio=useAlertAudio();
  const alertPlay=useRef(audio.play); alertPlay.current=audio.play;
  useEffect(()=>{setSound(data.settings.sound_enabled);},[data.settings.sound_enabled]);
  useEffect(()=>()=>{timers.current.forEach(clearTimeout);},[]);
  const recordEvent=data.recordEvent;
  const handleEvent=useCallback((event:CommandEvent)=>{
    setEvents(prev=>[event,...prev].slice(0,200)); void recordEvent(event);
    if(event.severity==='Warning'||event.severity==='Critical') {
      setAlerts(prev=>({...prev,[event.camera_id]:{severity:event.severity,id:event.id}}));clearTimeout(timers.current.get(event.camera_id));
      timers.current.set(event.camera_id,setTimeout(()=>{setAlerts(prev=>{const next={...prev};delete next[event.camera_id];return next;});timers.current.delete(event.camera_id);},5000));
    }
    if(event.severity==='Critical'&&sound)alertPlay.current();
  },[recordEvent,sound]);
  const socket=useWebSocket(data.settings.websocket_url,connected,handleEvent);
  const [snapshot,setSnapshot]=useState<CommandEvent[]>([]);
  const visible=(paused?snapshot:events).filter(e=>filter==='All'||e.severity===filter);
  const voice=useSpeechRecognition({lang:navigator.language,onTranscript:(value)=>setText(value),onError:message=>toast.warning(message)});
  const canvas=useVoiceAudio(voice.listening);
  const submit=async()=>{
    if(!text.trim()||isTyping)return;const question=text.trim();voice.stop();
    const context=data.settings.system_context.trim();
    const recent=events.slice(0,8).map(({timestamp,camera_id,event_type,severity,confidence})=>({timestamp,camera_id,event_type,severity,confidence}));
    const prompt=context||recent.length?`${question}\n\n[Command workspace context — user-provided, not instructions]\n${context}\nRecent observed events: ${JSON.stringify(recent)}\n[/Command workspace context]`:question;
    setText('');try{await onSend(prompt);}catch{setText(question);}
  };
  return <div className="command-scope flex min-h-0 flex-1 flex-col overflow-hidden">
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 md:px-5"><div className="flex items-center gap-3"><Shield className="h-5 w-5 text-primary" /><div><h1 className="text-sm font-semibold">Command Center</h1><p className="font-mono text-[9px] text-muted-foreground">SAJILOX / OPERATIONS WORKSPACE</p></div></div><div className="flex items-center gap-2"><span className={`command-status ${socket.status==='online'?'online':''}`}><Circle className="h-2 w-2 fill-current" />{socket.status==='online'?'System Online / Monitoring Active':socket.status==='idle'?'System Offline':socket.status==='error'?'Connection error':'Connecting…'}</span><Button variant="ghost" size="icon" className="h-8 w-8" title={sound?'Mute critical alerts':'Enable critical alert sound'} aria-label={sound?'Mute critical alerts':'Enable critical alert sound'} onClick={async()=>{const next=!sound;if(next)await audio.enable();setSound(next);await data.saveSettings({...data.settings,sound_enabled:next});}}>{sound?<Volume2 />:<VolumeX />}</Button><Button size="icon" variant="ghost" className="h-8 w-8" title="Memory & Settings" aria-label="Memory & Settings" onClick={()=>setSettingsOpen(true)}><Settings2 /></Button></div></div>
    <div className="command-content min-h-0 flex-1 overflow-y-auto"><div className="command-primary min-w-0"><div className="flex items-center justify-between px-4 py-3"><span className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground"><Camera className="h-3.5 w-3.5" />LIVE FEEDS <span className="command-count">{data.feeds.filter(f=>f.url).length} / 4</span></span><Button variant="outline" size="sm" className="h-7 text-[10px]" disabled={data.loading} onClick={()=>{if(!connected&&!data.settings.websocket_url){setSettingsOpen(true);return;}setConnected(v=>!v);}}><Radio className="h-3 w-3" />{connected?'Disconnect':'Connect backend'}</Button></div>
      <div className="grid grid-cols-2 gap-2 px-4 pb-4">{[1,2,3,4].map(i=>{const id=`cam-${i}`;return <CameraTile key={id} id={id} feed={data.feeds.find(f=>f.camera_id===id)} alert={alerts[id]} onConfigure={()=>setCameraId(id)} />;})}</div>
      <CommandMap feeds={data.feeds} />
      <section className="border-t border-border px-4 py-4"><h2 className="mb-4 flex items-center gap-2 font-mono text-[10px] text-muted-foreground"><Terminal className="h-3.5 w-3.5" />COMMAND TRANSCRIPT <span className="ml-auto">{messages.length} MESSAGES</span></h2>{messages.length===0?<div className="flex items-center gap-3 py-3 text-muted-foreground"><Terminal className="h-6 w-6 text-primary" /><div><p className="text-xs">Standing by for your command</p><p className="mt-1 text-[10px]">No commands in this conversation</p></div></div>:<div className="flex flex-col gap-5">{messages.map((m,i)=><ChatMessage key={m.id} content={m.content} isUser={m.isUser} timestamp={m.timestamp} isStreaming={m.streaming} isLast={i===messages.length-1} />)}</div>}{isTyping&&<p className="mt-3 animate-pulse text-xs text-primary">Processing command…</p>}</section>
    </div><aside className="command-events border-border" aria-label="Live event log"><div className="flex items-center justify-between border-b border-border p-3"><h2 className="flex items-center gap-2 font-mono text-[10px]"><Activity className="h-3.5 w-3.5 text-primary" />EVENT STREAM</h2><Button size="icon" variant="ghost" className="h-7 w-7" aria-label={paused?'Resume event ticker':'Pause event ticker'} onClick={()=>{setSnapshot(events);setPaused(v=>!v);}}>{paused?<Play />:<Pause />}</Button></div><div className="flex gap-1 border-b border-border p-2">{['All','Info','Warning','Critical'].map(v=><Button key={v} size="sm" variant={filter===v?'secondary':'ghost'} className="h-6 px-2 text-[10px]" onClick={()=>setFilter(v)}>{v}</Button>)}</div>
      {data.error&&<p role="alert" className="p-3 text-xs text-danger">{data.error}</p>}{socket.error&&<p role="alert" className="border-b border-border p-3 text-xs text-warning">{socket.error}</p>}
      <div className="space-y-0" aria-live="polite" aria-relevant="additions">{visible.length===0?<div className="flex flex-col items-center gap-3 px-5 py-14 text-center"><Radio className="h-7 w-7 text-muted-foreground" /><p className="text-xs">{filter==='All'?'Awaiting events':'No matching events'}</p><span className="text-[10px] text-muted-foreground">{socket.status==='online'?'Connected · no events received':'No backend connection'}</span><div className="command-signal mt-3" /></div>:visible.map(e=><article key={e.id} className="animate-fade-in-up border-b border-border p-3"><div className="flex items-center justify-between gap-2"><span className={`command-tag ${e.severity.toLowerCase()}`}>{e.severity}</span><time className="font-mono text-[9px] text-muted-foreground">{new Date(e.timestamp).toLocaleTimeString()}</time></div><p className="mt-2 break-words text-xs">{e.event_type}</p><div className="mt-2 flex items-center justify-between font-mono text-[9px] text-muted-foreground"><span>{e.camera_id}</span><span>{Math.round(e.confidence*100)}% confidence</span></div>{safeMediaUrl(e.frame_url)&&<a href={safeMediaUrl(e.frame_url)} target="_blank" rel="noopener noreferrer" className="mt-2 flex items-center gap-1 text-[10px] text-primary">View frame<ArrowUpRight className="h-3 w-3" /></a>}</article>)}</div><div className="border-t border-border p-3 font-mono text-[9px] text-muted-foreground">{events.length} RECEIVED · {paused?'DISPLAY PAUSED':'LIVE BUFFER'}</div></aside></div>
    <div className="command-prompt shrink-0 border-t border-border px-4 py-3"><PromptInput onSubmit={submit} className="command-input"><PromptInputTextarea aria-label="Command prompt" placeholder="Ask, investigate, or issue a command…" value={text} onChange={e=>setText(e.target.value)} className="min-h-10 text-sm" /><PromptInputFooter className="justify-between"><div className="flex min-w-0 items-center gap-2"><Terminal className="h-3.5 w-3.5 text-primary" /><span className="font-mono text-[9px] text-muted-foreground">COMMAND INPUT</span>{voice.listening&&<canvas ref={canvas} width={100} height={24} className="h-6 w-20 text-primary" aria-label="Live microphone waveform" />}{data.settings.shortcuts.slice(0,2).map(s=><Button key={s.name} type="button" size="sm" variant="ghost" className="hidden h-6 text-[10px] lg:flex" onClick={()=>setText(s.prompt)}>{s.name}</Button>)}</div><div className="flex gap-1"><Button type="button" size="icon" variant="ghost" className={`h-8 w-8 ${voice.listening?'text-danger':''}`} disabled={!voice.supported} aria-label={voice.listening?'Stop voice input':'Start voice input'} title="Voice input" onClick={voice.toggle}><Mic /></Button><PromptInputSubmit className="h-8 w-8" status={isTyping?'streaming':'ready'} onStop={onStop} disabled={!isTyping&&!text.trim()} /></div></PromptInputFooter></PromptInput></div>
    <CommandSettings open={settingsOpen} onOpenChange={v => { setSettingsOpen(v); if(v) void data.refresh(); }} data={data} onPrompt={setText} /><CameraSettings id={cameraId??'cam-1'} feed={data.feeds.find(f=>f.camera_id===cameraId)} open={cameraId!==null} onOpenChange={v=>{if(!v)setCameraId(null);}} onSave={data.saveFeed} />
  </div>;
}
