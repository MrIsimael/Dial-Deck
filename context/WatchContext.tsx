import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  addWatch as dbAddWatch,
  assignWatchToCollection as dbAssignWatchToCollection,
  createCollection as dbCreateCollection,
  deleteWatch as dbDeleteWatch,
  getCollections as dbGetCollections,
  getOwnedWatches,
  getWishlistWatches,
  logBatteryReplacement as dbLogBatteryReplacement,
  logService as dbLogService,
  logWearToday as dbLogWearToday,
  moveToVault,
  updateWatch as dbUpdateWatch,
  Watch,
  WatchCollection,
  WatchData,
} from '../lib/db';

export { WatchCollection };

type WatchContextValue = {
  ownedWatches: Watch[];
  wishlistWatches: Watch[];
  collections: WatchCollection[];
  refreshWatches: () => Promise<void>;
  addWatchToCollection: (watch: WatchData) => Promise<string>;
  addWatch: (watch: WatchData) => Promise<string>;
  updateWatch: (id: string, watch: Partial<WatchData>) => Promise<void>;
  moveWatchToVault: (id: string, purchasePrice?: number | null, purchaseDate?: string | null) => Promise<void>;
  logWearToday: (id: string) => Promise<void>;
  deleteWatch: (id: string) => Promise<void>;
  logBatteryReplacement: (id: string, date?: string) => Promise<void>;
  logService: (id: string, date?: string) => Promise<void>;
  createCollection: (name: string, description?: string, color?: string) => Promise<string>;
  assignWatchToCollection: (watchId: string, collectionId: string | null) => Promise<void>;
};

const INITIAL_COLLECTIONS: WatchCollection[] = [
  { id: 'all', name: 'All Watches', description: 'All timepieces in your vault', color: '#171717' },
  {
    id: 'casio-ga2100',
    name: 'Casio GA-2100 Colorways',
    description: 'Octagonal modern classics and custom colorways',
    color: '#9A3412',
  },
  {
    id: 'vintage-divers',
    name: 'Vintage Divers',
    description: 'Tool watches engineered for the deep ocean',
    color: '#047857',
  },
];

const WatchContext = createContext<WatchContextValue | null>(null);

export function WatchProvider({ children }: PropsWithChildren) {
  const [ownedWatches, setOwnedWatches] = useState<Watch[]>([]);
  const [wishlistWatches, setWishlistWatches] = useState<Watch[]>([]);
  const [collections, setCollections] = useState<WatchCollection[]>(INITIAL_COLLECTIONS);

  const refreshWatches = useCallback(async () => {
    try {
      const [owned, wishlist, dbCols] = await Promise.all([
        getOwnedWatches(),
        getWishlistWatches(),
        dbGetCollections(),
      ]);
      setOwnedWatches(owned);
      setWishlistWatches(wishlist);

      if (dbCols && dbCols.length > 0) {
        setCollections((prev) => {
          const map = new Map<string, WatchCollection>();
          INITIAL_COLLECTIONS.forEach((c) => map.set(c.id, c));
          prev.forEach((c) => map.set(c.id, c));
          dbCols.forEach((c) => map.set(c.id, c));
          return Array.from(map.values());
        });
      }
    } catch (err) {
      console.error('Failed to load watches from database:', err);
    }
  }, []);

  useEffect(() => {
    refreshWatches();
  }, [refreshWatches]);

  const addWatchToCollection = useCallback(
  async (watch: WatchData) => {
    // Convert the images array to a JSON string before storing in SQLite
    const formattedWatch = {
      ...watch,
      images: Array.isArray(watch.images)
        ? JSON.stringify(watch.images)
        : watch.images,
    };

    const id = await dbAddWatch(formattedWatch);
    await refreshWatches();
    return id;
  },
  [refreshWatches]
);

  const updateWatchAction = useCallback(
    async (id: string, watch: Partial<WatchData>) => {
      const formattedWatch = {
      ...watch,
      images: Array.isArray(watch.images)
        ? JSON.stringify(watch.images)
        : watch.images,
      };
        
      await dbUpdateWatch(id, formattedWatch);
      await refreshWatches();
    },
    [refreshWatches]
  );

  const moveWatchToVault = useCallback(
    async (id: string, purchasePrice?: number | null, purchaseDate?: string | null) => {
      await moveToVault(id, purchasePrice, purchaseDate);
      await refreshWatches();
    },
    [refreshWatches]
  );

  const logWearTodayAction = useCallback(
    async (id: string) => {
      await dbLogWearToday(id);
      await refreshWatches();
    },
    [refreshWatches]
  );

  const deleteWatchAction = useCallback(
    async (id: string) => {
      await dbDeleteWatch(id);
      await refreshWatches();
    },
    [refreshWatches]
  );

  const logBatteryReplacementAction = useCallback(
    async (id: string, date?: string) => {
      await dbLogBatteryReplacement(id, date);
      await refreshWatches();
    },
    [refreshWatches]
  );

  const logServiceAction = useCallback(
    async (id: string, date?: string) => {
      await dbLogService(id, date);
      await refreshWatches();
    },
    [refreshWatches]
  );

  const createCollectionAction = useCallback(
    async (name: string, description?: string, color?: string) => {
      const id = await dbCreateCollection(name, description, color);
      await refreshWatches();
      return id;
    },
    [refreshWatches]
  );

  const assignWatchToCollectionAction = useCallback(
    async (watchId: string, collectionId: string | null) => {
      await dbAssignWatchToCollection(watchId, collectionId);
      await refreshWatches();
    },
    [refreshWatches]
  );

  const value = useMemo(
    () => ({
      ownedWatches,
      wishlistWatches,
      collections,
      refreshWatches,
      addWatchToCollection,
      addWatch: addWatchToCollection,
      updateWatch: updateWatchAction,
      moveWatchToVault,
      logWearToday: logWearTodayAction,
      deleteWatch: deleteWatchAction,
      logBatteryReplacement: logBatteryReplacementAction,
      logService: logServiceAction,
      createCollection: createCollectionAction,
      assignWatchToCollection: assignWatchToCollectionAction,
    }),
    [
      ownedWatches,
      wishlistWatches,
      collections,
      refreshWatches,
      addWatchToCollection,
      updateWatchAction,
      moveWatchToVault,
      logWearTodayAction,
      deleteWatchAction,
      logBatteryReplacementAction,
      logServiceAction,
      createCollectionAction,
      assignWatchToCollectionAction,
    ]
  );

  return <WatchContext.Provider value={value}>{children}</WatchContext.Provider>;
}

export function useWatchContext() {
  const context = useContext(WatchContext);
  if (!context) throw new Error('useWatchContext must be used inside WatchProvider');
  return context;
}
