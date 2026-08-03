import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface AiModel {
  id: string;
  name: string;
  brand: string;
  contextLength: number | null;
  vision: boolean;
}

const STORAGE_KEY = "sajilox.model";

/** Loads the live model catalogue from the backend (Mesh).
 *  Models that Mesh stops returning simply disappear from the selector, and a
 *  stored selection that is no longer available falls back to the default. */
export const useModels = () => {
  const [models, setModels] = useState<AiModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [model, setModelState] = useState<string | null>(
    () => localStorage.getItem(STORAGE_KEY)
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase.functions.invoke("models");
    if (err || data?.error) {
      setError("Model list unavailable");
      setModels([]);
      setLoading(false);
      return;
    }
    const list: AiModel[] = data?.models ?? [];
    setModels(list);
    setModelState((current) => {
      if (current && list.some((m) => m.id === current)) return current;
      const next = data?.defaultModel ?? list[0]?.id ?? null;
      if (next) localStorage.setItem(STORAGE_KEY, next);
      return next;
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setModel = useCallback((id: string) => {
    localStorage.setItem(STORAGE_KEY, id);
    setModelState(id);
  }, []);

  const active = models.find((m) => m.id === model) ?? null;

  return { models, model, active, setModel, loading, error, reload: load };
};