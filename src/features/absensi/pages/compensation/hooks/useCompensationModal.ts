'use client';

import { useCallback, useState } from 'react';

type Mode = 'create' | 'edit';

export function useCompensationModal() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('create');
  const [activeId, setActiveId] = useState<string | null>(null);

  const openCreate = useCallback(() => {
    setMode('create');
    setActiveId(null);
    setOpen(true);
  }, []);

  const openEdit = useCallback((id: string) => {
    setMode('edit');
    setActiveId(id);
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
  }, []);

  return {
    open,
    setOpen,

    mode,
    activeId,

    openCreate,
    openEdit,
    close,
  };
}
