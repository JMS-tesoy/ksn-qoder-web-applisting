import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const STARTER_FAVORITES = ['KSN01', 'KSNA', 'KSNBL'];

interface FavoritesContextValue {
  favoriteIds: string[];
  count: number;
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => boolean;
  removeFavorite: (id: string) => void;
  clearFavorites: () => void;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [seededFor, setSeededFor] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setFavoriteIds([]);
      setSeededFor(null);
      return;
    }
    if (seededFor !== user.id) {
      setFavoriteIds(STARTER_FAVORITES);
      setSeededFor(user.id);
    }
  }, [user, seededFor]);

  const isFavorite = useCallback((id: string) => favoriteIds.includes(id), [favoriteIds]);

  const toggleFavorite = useCallback(
    (id: string) => {
      if (!user) {
        showToast('Sign in to save parcels.', 'info');
        const from = `${location.pathname}${location.search}`;
        navigate('/login', { state: { from: from.startsWith('/') ? from : '/listings' } });
        return false;
      }
      setFavoriteIds((current) =>
        current.includes(id) ? current.filter((favorite) => favorite !== id) : [id, ...current],
      );
      return true;
    },
    [user, showToast, navigate, location.pathname, location.search],
  );

  const removeFavorite = useCallback(
    (id: string) => {
      if (!user) return;
      setFavoriteIds((current) => current.filter((favorite) => favorite !== id));
    },
    [user],
  );

  const clearFavorites = useCallback(() => {
    if (!user) return;
    setFavoriteIds([]);
  }, [user]);

  const value = useMemo(
    () => ({
      favoriteIds,
      count: favoriteIds.length,
      isFavorite,
      toggleFavorite,
      removeFavorite,
      clearFavorites,
    }),
    [favoriteIds, isFavorite, toggleFavorite, removeFavorite, clearFavorites],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error('useFavorites must be used within FavoritesProvider');
  return context;
}
