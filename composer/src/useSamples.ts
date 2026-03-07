import { useState, useEffect, useCallback } from 'react';

const SAMPLER_URL = 'http://localhost:5432';

export function useSamples() {
  const [sounds, setSounds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const map: Record<string, unknown> = await fetch(SAMPLER_URL).then((r) => r.json());
      setSounds(
        Object.keys(map)
          .filter((k) => k !== '_base')
          .sort()
      );
    } catch {
      setSounds([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return { sounds, loading, refresh };
}
