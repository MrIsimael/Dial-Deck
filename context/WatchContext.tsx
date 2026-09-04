import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { addWatch, getOwnedWatches, getWishlistWatches, moveToVault, Watch, WatchData } from '../lib/db';

type WatchContextValue = {
  ownedWatches: Watch[];
  wishlistWatches: Watch[];
  refreshWatches: () => Promise<void>;
  addWatchToCollection: (watch: WatchData) => Promise<string>;
  moveWatchToVault: (id: string) => Promise<void>;
};

const WatchContext = createContext<WatchContextValue | null>(null);

export function WatchProvider({ children }: PropsWithChildren) {
  const [ownedWatches, setOwnedWatches] = useState<Watch[]>([]);
  const [wishlistWatches, setWishlistWatches] = useState<Watch[]>([]);

  const refreshWatches = useCallback(async () => {
    const [owned, wishlist] = await Promise.all([getOwnedWatches(), getWishlistWatches()]);
    setOwnedWatches(owned);
    setWishlistWatches(wishlist);
  }, []);

  useEffect(() => {
    refreshWatches().catch(() => undefined);
  }, [refreshWatches]);

  const addWatchToCollection = useCallback(async (watch: WatchData) => {
    const id = await addWatch(watch);
    await refreshWatches();
    return id;
  }, [refreshWatches]);

  const moveWatchToVault = useCallback(async (id: string) => {
    await moveToVault(id);
    await refreshWatches();
  }, [refreshWatches]);

  const value = useMemo(() => ({ ownedWatches, wishlistWatches, refreshWatches, addWatchToCollection, moveWatchToVault }), [ownedWatches, wishlistWatches, refreshWatches, addWatchToCollection, moveWatchToVault]);
  return <WatchContext.Provider value={value}>{children}</WatchContext.Provider>;
}

export function useWatchContext() {
  const context = useContext(WatchContext);
  if (!context) throw new Error('useWatchContext must be used inside WatchProvider');
  return context;
}
