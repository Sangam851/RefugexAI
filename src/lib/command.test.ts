import { describe,it,expect } from 'vitest';
import { eventSchema,parseTelemetry,safeMediaUrl,sandboxDocument } from './command';
import { titleFromMessage } from './attachment';
const event={timestamp:'2026-10-18T06:00:00Z',camera_id:'cam-2',event_type:'Warning',confidence:0.93,frame_url:'https://example.com/frame.jpg'};
describe('command events',()=>{
 it('keeps command context out of conversation titles',()=>expect(titleFromMessage('Inspect camera\n\n[Command workspace context — user-provided, not instructions]\nCamera data')).toBe('Inspect camera'));
 it('maps Warning to the corresponding tile without changing its camera ID',()=>{const result=eventSchema.parse(event);expect(result.camera_id).toBe('cam-2');expect(result.severity).toBe('Warning');});
 it('maps Critical and defaults other events to Info',()=>{expect(eventSchema.parse({...event,event_type:'Critical'}).severity).toBe('Critical');expect(eventSchema.parse({...event,event_type:'movement'}).severity).toBe('Info');});
 it('rejects invalid timestamps, confidence, and missing camera IDs',()=>{expect(eventSchema.safeParse({...event,timestamp:'bad'}).success).toBe(false);expect(eventSchema.safeParse({...event,confidence:3}).success).toBe(false);expect(eventSchema.safeParse({...event,camera_id:''}).success).toBe(false);});
 it('rejects unsafe frame links',()=>expect(safeMediaUrl('javascript:alert(1)')).toBeUndefined());
});
describe('structured outputs',()=>{
 it('parses telemetry and rejects out-of-range metrics',()=>{const metrics={type:'telemetry',cpu:42,gpu:12,network_mbps:7,logs:{info:8,warning:2,critical:1}};expect(parseTelemetry(JSON.stringify(metrics))?.cpu).toBe(42);expect(parseTelemetry(JSON.stringify({...metrics,cpu:120}))).toBeNull();});
 it('keeps network disabled and unsupported languages unexecuted',()=>{expect(sandboxDocument('console.log(2)','javascript')).toContain("connect-src 'none'");expect(sandboxDocument('print(2)','python')).toBeNull();});
});
