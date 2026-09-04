export {
  addWatch,
  databasePromise,
  getOwnedWatches,
  getWishlistWatches,
  initializeDatabase,
  moveToVault,
} from './lib/db';
export type {
  MovementType,
  Watch,
  WatchData,
  WatchPriority,
  WatchStatus,
} from './lib/db';
