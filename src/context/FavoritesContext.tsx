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
import { supabase } from '../lib/supabase';
import { errorMessage } from '../lib/db';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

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

  useEffect(() => {
    if (!user) {
      setFavoriteIds([]);
      return;
    }
    let cancelled = false;
    const userId = user.id;

    supabase
      .from('favorites')
      .select('listing_id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          showToast('Unable to load your saved lots right now.', 'info');
          return;
        }
        setFavoriteIds(((data ?? []) as { listing_id: string }[]).map((row) => row.listing_id));
      });

    return () => {
      cancelled = true;
    };
  }, [user, showToast]);

  const isFavorite = useCallback((id: string) => favoriteIds.includes(id), [favoriteIds]);

  const toggleFavorite = useCallback(
    (id: string) => {
      if (!user) {
        showToast('Sign in to save parcels.', 'info');
        const from = `${location.pathname}${location.search}`;
        navigate('/login', { state: { from: from.startsWith('/') ? from : '/listings' } });
        return false;
      }

      const wasSaved = favoriteIds.includes(id);
      const nextIds = wasSaved
        ? favoriteIds.filter((favorite) => favorite !== id)
        : [id, ...favoriteIds];
      setFavoriteIds(nextIds);

      const write = wasSaved
        ? supabase.from('favorites').delete().eq('user_id', user.id).eq('listing_id', id)
        : supabase.from('favorites').insert({ user_id: user.id, listing_id: id });

      void write.then(({ error }) => {
        if (!error) return;
        setFavoriteIds((current) =>
          wasSaved ? [id, ...current.filter((value) => value !== id)] : current.filter((value) => value !== id),
        );
        showToast(errorMessage(error, 'Unable to update your saved lots.'), 'info');
      });

      return true;
    },
    [user, favoriteIds, showToast, navigate, location.pathname, location.search],
  );

  const removeFavorite = useCallback(
    (id: string) => {
      if (!user) return;
      setFavoriteIds((current) => current.filter((favorite) => favorite !== id));
      void supabase
        .from('favorites')
        .delete()
        .eq('user_id', user.id)
        .eq('listing_id', id)
        .then(({ error }) => {
          if (error) {
            setFavoriteIds((current) => [id, ...current.filter((value) => value !== id)]);
            showToast(errorMessage(error, 'Unable to update your saved lots.'), 'info');
          }
        });
    },
    [user, showToast],
  );

  const clearFavorites = useCallback(() => {
    if (!user) return;
    const previous = favoriteIds;
    setFavoriteIds([]);
    void supabase
      .from('favorites')
      .delete()
      .eq('user_id', user.id)
      .then(({ error }) => {
        if (error) {
          setFavoriteIds(previous);
          showToast(errorMessage(error, 'Unable to clear your saved lots.'), 'info');
        }
      });
  }, [user, favoriteIds, showToast]);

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
