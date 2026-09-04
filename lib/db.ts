import * as SQLite from 'expo-sqlite';

export type WatchStatus = 'owned' | 'wishlist';
export type MovementType = 'Quartz' | 'Automatic' | 'Manual' | 'Solar';
export type WatchPriority = 'High' | 'Medium' | 'Low';

export type Watch = {
  id: string;
  collection_id?: string | null;
  status: WatchStatus;
  brand: string;
  model_name: string;
  reference_number?: string | null;
  movement_type?: MovementType | null;
  battery_type?: string | null;
  last_battery_change?: string | null;
  estimated_battery_years?: number | null;
  target_price?: number | null;
  priority?: WatchPriority | null;
  wishlist_url?: string | null;
  image_uri?: string | null;
  notes?: string | null;
  purchase_price?: number | null;
  purchase_date?: string | null;
  case_diameter?: string | null;
  water_resistance?: string | null;
  lug_width?: string | null;
  worn_count?: number | null;
  created_at?: string;
};

export type WatchData = Omit<Watch, 'id' | 'created_at'> & {
  id?: string;
  created_at?: string;
};

export const databasePromise = SQLite.openDatabaseAsync('dial-deck.db');

export async function initializeDatabase() {
  const database = await databasePromise;
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS watches (
      id TEXT PRIMARY KEY NOT NULL,
      collection_id TEXT,
      status TEXT NOT NULL CHECK (status IN ('owned', 'wishlist')),
      brand TEXT NOT NULL,
      model_name TEXT NOT NULL,
      reference_number TEXT,
      movement_type TEXT CHECK (movement_type IN ('Quartz', 'Automatic', 'Manual', 'Solar')),
      battery_type TEXT,
      last_battery_change TEXT,
      estimated_battery_years REAL DEFAULT 3.0,
      target_price REAL,
      priority TEXT CHECK (priority IN ('High', 'Medium', 'Low')),
      wishlist_url TEXT,
      image_uri TEXT,
      notes TEXT,
      purchase_price REAL,
      purchase_date TEXT,
      case_diameter TEXT,
      water_resistance TEXT,
      lug_width TEXT,
      worn_count INTEGER DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);
  const columns = await database.getAllAsync<{ name: string }>('PRAGMA table_info(watches)');
  if (!columns.some((column) => column.name === 'purchase_price')) await database.execAsync('ALTER TABLE watches ADD COLUMN purchase_price REAL');
  if (!columns.some((column) => column.name === 'purchase_date')) await database.execAsync('ALTER TABLE watches ADD COLUMN purchase_date TEXT');
  if (!columns.some((column) => column.name === 'case_diameter')) await database.execAsync('ALTER TABLE watches ADD COLUMN case_diameter TEXT');
  if (!columns.some((column) => column.name === 'water_resistance')) await database.execAsync('ALTER TABLE watches ADD COLUMN water_resistance TEXT');
  if (!columns.some((column) => column.name === 'lug_width')) await database.execAsync('ALTER TABLE watches ADD COLUMN lug_width TEXT');
  if (!columns.some((column) => column.name === 'worn_count')) await database.execAsync('ALTER TABLE watches ADD COLUMN worn_count INTEGER DEFAULT 0');
  await database.runAsync(
    `INSERT OR IGNORE INTO watches (id, status, brand, model_name, reference_number, movement_type, priority, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?, ?)`,
    'starter-1', 'owned', 'Seiko', 'Prospex Alpinist', 'SPB121J1', 'Automatic', null, '2026-01-01T00:00:00.000Z',
    'starter-2', 'wishlist', 'Cartier', 'Santos Medium', 'WSSA0029', 'Automatic', 'High', '2026-01-02T00:00:00.000Z',
  );
  return database;
}

export async function getOwnedWatches(): Promise<Watch[]> {
  const database = await initializeDatabase();
  return database.getAllAsync<Watch>(
    "SELECT * FROM watches WHERE status = 'owned' ORDER BY created_at DESC",
  );
}

export async function getWishlistWatches(): Promise<Watch[]> {
  const database = await initializeDatabase();
  return database.getAllAsync<Watch>(
    "SELECT * FROM watches WHERE status = 'wishlist' ORDER BY created_at DESC",
  );
}

export async function getWatchById(id: string): Promise<Watch | null> {
  const database = await initializeDatabase();
  return database.getFirstAsync<Watch>('SELECT * FROM watches WHERE id = ?', id);
}

export async function logWearToday(id: string): Promise<void> {
  const database = await initializeDatabase();
  await database.runAsync('UPDATE watches SET worn_count = COALESCE(worn_count, 0) + 1 WHERE id = ?', id);
}

export async function addWatch(watchData: WatchData): Promise<string> {
  const database = await initializeDatabase();
  const id = watchData.id ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const createdAt = watchData.created_at ?? new Date().toISOString();

  await database.runAsync(
    `INSERT INTO watches (
      id, collection_id, status, brand, model_name, reference_number,
      movement_type, battery_type, last_battery_change, estimated_battery_years,
      target_price, priority, wishlist_url, image_uri, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    watchData.collection_id ?? null,
    watchData.status,
    watchData.brand,
    watchData.model_name,
    watchData.reference_number ?? null,
    watchData.movement_type ?? null,
    watchData.battery_type ?? null,
    watchData.last_battery_change ?? null,
    watchData.estimated_battery_years ?? 3,
    watchData.target_price ?? null,
    watchData.priority ?? null,
    watchData.wishlist_url ?? null,
    watchData.image_uri ?? null,
    watchData.notes ?? null,
    createdAt,
  );

  return id;
}

export async function moveToVault(id: string, purchasePrice?: number | null, purchaseDate?: string | null): Promise<void> {
  const database = await initializeDatabase();
  await database.runAsync(
    "UPDATE watches SET status = 'owned', purchase_price = ?, purchase_date = ? WHERE id = ? AND status = 'wishlist'",
    purchasePrice ?? null,
    purchaseDate ?? null,
    id,
  );
}
