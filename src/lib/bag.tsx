import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type BagLine = { productId: string; sizeMl: number; quantity: number };

type BagContextValue = {
  lines: BagLine[];
  count: number;
  ready: boolean;
  add: (productId: string, sizeMl: number, quantity?: number) => void;
  setQuantity: (productId: string, sizeMl: number, quantity: number) => void;
  remove: (productId: string, sizeMl: number) => void;
  clear: () => void;
};

const STORAGE_KEY = "sipora-bag-v1";
export const MAX_QUANTITY = 20;

const BagContext = createContext<BagContextValue | null>(null);

function readStored(): BagLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((entry: unknown) => {
      if (typeof entry !== "object" || entry === null) return [];
      const { productId, sizeMl, quantity } = entry as Record<string, unknown>;
      if (typeof productId !== "string" || typeof sizeMl !== "number" || typeof quantity !== "number") return [];
      if (!Number.isInteger(quantity) || quantity < 1) return [];
      return [{ productId, sizeMl, quantity: Math.min(quantity, MAX_QUANTITY) }];
    });
  } catch {
    return [];
  }
}

export function BagProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<BagLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setLines(readStored());
    setReady(true);
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setLines(readStored());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // storage can be unavailable (private mode); the bag then lasts for this visit only
    }
  }, [lines, ready]);

  const add = useCallback((productId: string, sizeMl: number, quantity = 1) => {
    setLines((current) => {
      const existing = current.find((l) => l.productId === productId && l.sizeMl === sizeMl);
      if (!existing) return [...current, { productId, sizeMl, quantity: Math.min(quantity, MAX_QUANTITY) }];
      return current.map((l) =>
        l === existing ? { ...l, quantity: Math.min(l.quantity + quantity, MAX_QUANTITY) } : l,
      );
    });
  }, []);

  const setQuantity = useCallback((productId: string, sizeMl: number, quantity: number) => {
    setLines((current) =>
      quantity < 1
        ? current.filter((l) => !(l.productId === productId && l.sizeMl === sizeMl))
        : current.map((l) =>
            l.productId === productId && l.sizeMl === sizeMl
              ? { ...l, quantity: Math.min(quantity, MAX_QUANTITY) }
              : l,
          ),
    );
  }, []);

  const remove = useCallback((productId: string, sizeMl: number) => {
    setLines((current) => current.filter((l) => !(l.productId === productId && l.sizeMl === sizeMl)));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const value = useMemo<BagContextValue>(
    () => ({
      lines,
      count: lines.reduce((sum, l) => sum + l.quantity, 0),
      ready,
      add,
      setQuantity,
      remove,
      clear,
    }),
    [lines, ready, add, setQuantity, remove, clear],
  );

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export function useBag(): BagContextValue {
  const value = useContext(BagContext);
  if (!value) throw new Error("useBag must be used inside BagProvider");
  return value;
}
