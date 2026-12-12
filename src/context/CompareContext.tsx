import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

const MAX_COMPARE = 4;

export type CompareResult = 'added' | 'removed' | 'full';

interface CompareContextValue {
  compareIds: string[];
  count: number;
  maxCompare: number;
  isComparing: (id: string) => boolean;
  toggleCompare: (id: string) => CompareResult;
  removeCompare: (id: string) => void;
  clearCompare: () => void;
}

const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const isComparing = useCallback(
    (id: string) => compareIds.includes(id),
    [compareIds],
  );

  const toggleCompare = useCallback(
    (id: string): CompareResult => {
      if (compareIds.includes(id)) {
        setCompareIds((current) => current.filter((item) => item !== id));
        return 'removed';
      }
      if (compareIds.length >= MAX_COMPARE) return 'full';
      setCompareIds((current) => [...current, id]);
      return 'added';
    },
    [compareIds],
  );

  const removeCompare = useCallback((id: string) => {
    setCompareIds((current) => current.filter((item) => item !== id));
  }, []);

  const clearCompare = useCallback(() => setCompareIds([]), []);

  const value = useMemo(
    () => ({
      compareIds,
      count: compareIds.length,
      maxCompare: MAX_COMPARE,
      isComparing,
      toggleCompare,
      removeCompare,
      clearCompare,
    }),
    [compareIds, isComparing, toggleCompare, removeCompare, clearCompare],
  );

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  const context = useContext(CompareContext);
  if (!context) throw new Error('useCompare must be used within CompareProvider');
  return context;
}
