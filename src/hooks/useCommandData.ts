import { useCallback, useMemo, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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
  const queryClient = useQueryClient();
  const key = useMemo(() => ['command-workspace', user?.id], [user?.id]);
  const sessionId = useRef(crypto.randomUUID());
  const warned = useRef(false);
  const query = useQuery({ queryKey: key, enabled: !!user, queryFn: async () => {
    const [s,f,l,c] = await Promise.all([supabase.from('command_settings').select('*').eq('user_id', user!.id).maybeSingle(), supabase.from('camera_feeds').select('*').eq('user_id', user!.id).order('camera_id'), supabase.from('system_logs').select('*').eq('user_id', user!.id).order('timestamp', { ascending: false }).order('id').limit(200), supabase.from('user_conversations').select('*').eq('user_id', user!.id).order('updated_at', { ascending: false }).order('id').limit(50)]);
    if ([s,f,l,c].some(r => r.error)) throw new Error('Monitoring settings could not be loaded.');
    return { settings: s.data ? { ...s.data, shortcuts: (shortcutsSchema.safeParse(s.data.shortcuts).data ?? []).map(s => ({ name: s.name ?? '', prompt: s.prompt ?? '' })) } : emptySettings, feeds: f.data ?? [], logs: l.data ?? [], sessions: c.data ?? [] };
  }});
  const settings = query.data?.settings ?? emptySettings;
  const feeds = query.data?.feeds ?? [];
  const logs = query.data?.logs ?? [];
  const sessions = query.data?.sessions ?? [];
  const loading = query.isLoading;
  const saveSettings = useCallback(async (next: CommandSettings) => {
    if (!user) return false;
    const { error } = await supabase.from('command_settings').upsert({ ...next, user_id: user.id, updated_at: new Date().toISOString() });
    if (error) { toast.error('Settings could not be saved.'); return false; }
    queryClient.setQueryData(key, (prev: typeof query.data) => prev ? { ...prev, settings: next } : prev); toast.success('Settings saved'); return true;
  }, [user, queryClient, key]);
  const saveFeed = useCallback(async (feed: Pick<CameraFeed, 'camera_id' | 'name' | 'url' | 'protocol' | 'latitude' | 'longitude'>) => {
    if (!user) return false;
    const { data, error } = await supabase.from('camera_feeds').upsert({ ...feed, user_id: user.id }, { onConflict: 'user_id,camera_id' }).select().single();
    if (error || !data) { toast.error('Camera settings could not be saved.'); return false; }
    queryClient.setQueryData(key, (prev: typeof query.data) => prev ? { ...prev, feeds: [...prev.feeds.filter(f => f.camera_id !== data.camera_id), data] } : prev); toast.success('Camera saved'); return true;
  }, [user, queryClient, key]);
  const recordEvent = useCallback(async (event: CommandEvent) => {
    if (!user) return;
    const { error } = await supabase.from('system_logs').insert({ ...event, user_id: user.id, session_id: sessionId.current });
    if (error) { if (!warned.current) { toast.warning('Live events are visible, but could not be saved.'); warned.current = true; } return; }
    queryClient.setQueryData(key, (prev: typeof query.data) => prev ? { ...prev, logs: [{ ...event, user_id: user.id, session_id: sessionId.current, created_at: new Date().toISOString(), frame_url: event.frame_url ?? null }, ...prev.logs].slice(0,200) } : prev);
  }, [user, queryClient, key]);
  return { settings, feeds, logs, sessions, loading, error: query.error?.message, refresh: query.refetch, saveSettings, saveFeed, recordEvent };
}
