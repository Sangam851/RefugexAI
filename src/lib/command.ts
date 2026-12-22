import { z } from 'zod';
export const severitySchema = z.enum(['Info', 'Warning', 'Critical']);
export const eventSchema = z.object({
  timestamp: z.string().refine(v => Number.isFinite(Date.parse(v)), 'Invalid timestamp'),
  camera_id: z.string().min(1).max(100), event_type: z.string().min(1).max(200),
  confidence: z.number().min(0).max(1), frame_url: z.string().url().optional().nullable(),
  severity: severitySchema.optional(),
}).transform(v => ({ ...v, severity: v.severity ?? (/critical/i.test(v.event_type) ? 'Critical' : /warning/i.test(v.event_type) ? 'Warning' : 'Info') }));
export type CommandEvent = Required<Pick<z.infer<typeof eventSchema>, 'timestamp' | 'camera_id' | 'event_type' | 'confidence' | 'severity'>> & { id: string; frame_url?: string | null };
export const telemetrySchema = z.object({ type: z.literal('telemetry'), cpu: z.number().min(0).max(100), gpu: z.number().min(0).max(100), network_mbps: z.number().nonnegative(), logs: z.object({ info: z.number().nonnegative(), warning: z.number().nonnegative(), critical: z.number().nonnegative() }) });
export function parseTelemetry(content: string) { try { return telemetrySchema.safeParse(JSON.parse(content.replace(/^```(?:json|telemetry)?\s*|\s*```$/g, ''))).data ?? null; } catch { return null; } }
export const shortcutsSchema = z.array(z.object({ name: z.string().min(1).max(80), prompt: z.string().min(1).max(4000) })).max(30);
export function safeMediaUrl(url?: string | null) { if (!url) return undefined; try { const u = new URL(url); return ['https:', 'http:'].includes(u.protocol) ? u.href : undefined; } catch { return undefined; } }
export function socketUrlValid(url: string) { try { const u = new URL(url); return ['ws:', 'wss:'].includes(u.protocol) && !(location.protocol === 'https:' && u.protocol === 'ws:'); } catch { return false; } }
export function sandboxDocument(code: string, language: string) {
  const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none';">`;
  if (/^(html|svg)$/i.test(language)) return policy + code;
  if (/^(js|javascript)$/i.test(language)) return policy + '<pre id="output"></pre><script>const out=document.getElementById("output");console.log=(...a)=>out.textContent+=a.map(x=>typeof x==="object"?JSON.stringify(x):String(x)).join(" ")+"\\n";try{' + code.replace(/<\/script/gi, '<\\/script') + '}catch(e){out.textContent+=e.message}</script>';
  if (language === 'css') return policy + '<style>' + code.replace(/<\/style/gi, '<\\/style') + '</style><h1>Style preview</h1><p>Preview content</p><button>Button</button>';
  return null;
}
