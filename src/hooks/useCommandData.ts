import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';
import { shortcutsSchema, type CommandEvent } from '@/lib/command';
import type { Tables } from '@/integrations/supabase/types';
export type CameraFeed = Tables<'camera_feeds'>;
export type CommandSettings = { system_context: string; websocket_url: string; sound_enabled: boolean; shortcuts: { name: string; prompt: string }[] };
export const emptySettings: CommandSettings = { system_context: '', websocket_url: '', sound_enabled: false, shortcuts: [] };
export function useCommandData() {
  const { user } = useAuth();
  const [settings, setSettings] = useState(emptySettings);
  const [feeds, setFeeds] = useState<CameraFeed[]>([]);
  const [logs, setLogs] = useState<Tables<'system_logs'>[]>([]);
  const [sessions, setSessions] = useState<Tables<'user_conversations'>[]>([]);
  const [loading, setLoading] = useState(true);
  const sessionId = useRef(crypto.randomUUID());
  const warned = useRef(false);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    setLoading(true);
    Promise.all([supabase.from('command_settings').select('*').eq('user_id', user.id).maybeSingle(), supabase.from('camera_feeds').select('*').eq('user_id', user.id).order('camera_id'), supabase.from('system_logs').select('*').eq('user_id', user.id).order('timestamp', { ascending: false }).limit(200), supabase.from('user_conversations').select('*').eq('user_id', user.id).order('updated_at', { ascending: false }).limit(50)]).then(([s, f, l, c]) => {
      if (!alive) return;
      if ([s,f,l,c].some(r => r.error)) toast.error('Some monitoring settings could not be loaded.');
      if (s.data) setSettings({ ...s.data, shortcuts: shortcutsSchema.safeParse(s.data.shortcuts).data ?? [] });
      setFeeds(f.data ?? []); setLogs(l.data ?? []); setSessions(c.data ?? []); setLoading(false);
    }); return () => { alive = false; };
  }, [user?.id]);
  const saveSettings = useCallback(async (next: CommandSettings) => {
    if (!user) return false;
    const { error } = await supabase.from('command_settings').upsert({ ...next, user_id: user.id, updated_at: new Date().toISOString() });
    if (error) { toast.error('Settings could not be saved.'); return false; }
    setSettings(next); toast.success('Settings saved'); return true;
  }, [user?.id]);
  const saveFeed = useCallback(async (feed: Pick<CameraFeed, 'camera_id' | 'name' | 'url' | 'protocol' | 'latitude' | 'longitude'>) => {
    if (!user) return false;
    const { data, error } = await supabase.from('camera_feeds').upsert({ ...feed, user_id: user.id }, { onConflict: 'user_id,camera_id' }).select().single();
    if (error || !data) { toast.error('Camera settings could not be saved.'); return false; }
    setFeeds(prev => [...prev.filter(f => f.camera_id !== data.camera_id), data]); toast.success('Camera saved'); return true;
  }, [user?.id]);
  const recordEvent = useCallback(async (event: CommandEvent) => {
    if (!user) return;
    const { error } = await supabase.from('system_logs').insert({ ...event, user_id: user.id, session_id: sessionId.current });
    if (error) { if (!warned.current) { toast.warning('Live events are visible, but could not be saved.'); warned.current = true; } return; }
    setLogs(prev => [{ ...event, user_id: user.id, session_id: sessionId.current, created_at: new Date().toISOString(), frame_url: event.frame_url ?? null }, ...prev].slice(0,200));
  }, [user?.id]);
  return { settings, feeds, logs, sessions, loading, saveSettings, saveFeed, recordEvent };
}
