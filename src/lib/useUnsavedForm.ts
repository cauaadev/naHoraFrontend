import { useCallback, useEffect, useMemo, useState } from "react";

export function useUnsavedForm<T>(source: T | null) {
  const [initial, setInitial] = useState<T | null>(source);
  const [form, setForm] = useState<T | null>(source);

  useEffect(() => {
    setInitial(source);
    setForm(source);
  }, [source]);

  const dirty = useMemo(() => form !== null && initial !== null && JSON.stringify(form) !== JSON.stringify(initial), [form, initial]);

  const discard = useCallback(() => setForm(initial), [initial]);
  const commit = useCallback((value: T) => {
    setInitial(value);
    setForm(value);
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  return { form, setForm, dirty, discard, commit };
}
