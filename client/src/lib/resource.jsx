import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export function useResource(path) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(path));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!path) {
      setData(null);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    api(path)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [path]);

  return { data, loading, error };
}

export function ResourceState({ resource }) {
  if (resource.loading) return <p className="muted">Cargando…</p>;
  if (resource.error) return <p role="alert" className="error">{resource.error}</p>;
  return null;
}
