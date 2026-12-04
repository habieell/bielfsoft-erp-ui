import { useEffect, useRef, useState } from 'react';

export function useDebounce<T>(value: T, delay = 500): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);

  return debounced;
}

export function useDebouncedEffect(effect: () => void, delay = 400, ...deps: unknown[]) {
  const effectRef = useRef(effect);
  const first = useRef(true);

  useEffect(() => {
    effectRef.current = effect;
  }, [effect]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }

    const handler = setTimeout(() => {
      effectRef.current();
    }, delay);

    return () => clearTimeout(handler);

    // 🔥 ESLint tidak bisa analisis spread deps, ini DISENGAJA
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delay, ...deps]);
}
