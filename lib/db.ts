import * as SQLite from 'expo-sqlite';

export type WatchStatus = 'owned' | 'wishlist';
export type MovementType = 'Quartz' | 'Automatic' | 'Manual' | 'Solar' | 'Kinetic / Spring Drive / Other';
export type WatchPriority = 'High' | 'Medium' | 'Low' | 'Grail';

export type WatchCollection = {
  id: string;
  name: string;
  description?: string | null;
  color?: string | null;
  created_at?: string;
};

export type Watch = {
  id: string;
  collection_id?: string | null;
  status: WatchStatus;
  brand: string;
  model_name: string;
  nickname?: string | null;
  reference_number?: string | null;
  movement_type?: MovementType | null;
  battery_type?: string | null;
  last_battery_change?: string | null;
  estimated_battery_years?: number | null;
  target_price?: number | null;
  priority?: WatchPriority | null;
  wishlist_url?: string | null;
  image_uri?: string | null;
  images?: string | string[] | null;
  notes?: string | null;
  colorway?: string | null;
  purchase_price?: number | null;
  purchase_date?: string | null;
  seller?: string | null;
  case_diameter?: string | null;
  water_resistance?: string | null;
  lug_width?: string | null;
  lug_to_lug?: string | null;
  caliber?: string | null;
  power_reserve?: string | null;
  last_worn?: string | null;
  last_service_date?: string | null;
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
      nickname TEXT,
      reference_number TEXT,
      movement_type TEXT CHECK (movement_type IN ('Quartz', 'Automatic', 'Manual', 'Solar', 'Kinetic / Spring Drive / Other')),
      battery_type TEXT,
      last_battery_change TEXT,
      estimated_battery_years REAL DEFAULT 3.0,
      target_price REAL,
      priority TEXT CHECK (priority IN ('High', 'Medium', 'Low', 'Grail')),
      wishlist_url TEXT,
      image_uri TEXT,
      images TEXT,
      notes TEXT,
      colorway TEXT,
      purchase_price REAL,
      purchase_date TEXT,
      seller TEXT,
      case_diameter TEXT,
      water_resistance TEXT,
      lug_width TEXT,
      lug_to_lug TEXT,
      caliber TEXT,
      power_reserve TEXT,
      last_worn TEXT,
      last_service_date TEXT,
      worn_count INTEGER DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      color TEXT,
      created_at TEXT NOT NULL
    );
  `);

  const columns = await database.getAllAsync<{ name: string }>('PRAGMA table_info(watches)');
  if (!columns.some((column) => column.name === 'images')) {
  await database.execAsync('ALTER TABLE watches ADD COLUMN images TEXT').catch(() => undefined);
  }
  if (!columns.some((column) => column.name === 'purchase_price')) await database.execAsync('ALTER TABLE watches ADD COLUMN purchase_price REAL');
  if (!columns.some((column) => column.name === 'purchase_date')) await database.execAsync('ALTER TABLE watches ADD COLUMN purchase_date TEXT');
  if (!columns.some((column) => column.name === 'case_diameter')) await database.execAsync('ALTER TABLE watches ADD COLUMN case_diameter TEXT');
  if (!columns.some((column) => column.name === 'water_resistance')) await database.execAsync('ALTER TABLE watches ADD COLUMN water_resistance TEXT');
  if (!columns.some((column) => column.name === 'lug_width')) await database.execAsync('ALTER TABLE watches ADD COLUMN lug_width TEXT');
  if (!columns.some((column) => column.name === 'worn_count')) await database.execAsync('ALTER TABLE watches ADD COLUMN worn_count INTEGER DEFAULT 0');
  if (!columns.some((column) => column.name === 'colorway')) await database.execAsync('ALTER TABLE watches ADD COLUMN colorway TEXT');
  if (!columns.some((column) => column.name === 'lug_to_lug')) await database.execAsync('ALTER TABLE watches ADD COLUMN lug_to_lug TEXT');
  if (!columns.some((column) => column.name === 'caliber')) await database.execAsync('ALTER TABLE watches ADD COLUMN caliber TEXT');
  if (!columns.some((column) => column.name === 'power_reserve')) await database.execAsync('ALTER TABLE watches ADD COLUMN power_reserve TEXT');
  if (!columns.some((column) => column.name === 'last_worn')) await database.execAsync('ALTER TABLE watches ADD COLUMN last_worn TEXT');
  if (!columns.some((column) => column.name === 'last_service_date')) await database.execAsync('ALTER TABLE watches ADD COLUMN last_service_date TEXT');
  if (!columns.some((column) => column.name === 'nickname')) await database.execAsync('ALTER TABLE watches ADD COLUMN nickname TEXT').catch(() => undefined);
  if (!columns.some((column) => column.name === 'seller')) await database.execAsync('ALTER TABLE watches ADD COLUMN seller TEXT').catch(() => undefined);

  const colColumns = await database.getAllAsync<{ name: string }>('PRAGMA table_info(collections)');
  if (!colColumns.some((col) => col.name === 'color')) await database.execAsync('ALTER TABLE collections ADD COLUMN color TEXT');

  await database.runAsync(
    `INSERT OR IGNORE INTO collections (id, name, description, color, created_at) VALUES 
      (?, ?, ?, ?, ?), 
      (?, ?, ?, ?, ?), 
      (?, ?, ?, ?, ?)`,
    'all', 'All Watches', 'All timepieces in your vault', '#171717', '2026-01-01T00:00:00.000Z',
    'casio-ga2100', 'Casio GA-2100 Colorways', 'Octagonal modern classics and custom colorways', '#9A3412', '2026-01-01T00:01:00.000Z',
    'vintage-divers', 'Vintage Divers', 'Tool watches engineered for the deep ocean', '#047857', '2026-01-01T00:02:00.000Z'
  );

  await database.runAsync(
    `INSERT OR IGNORE INTO watches (
      id, collection_id, status, brand, model_name, reference_number, movement_type, colorway,
      caliber, case_diameter, lug_to_lug, lug_width, water_resistance, power_reserve,
      last_battery_change, estimated_battery_years, priority, created_at
    ) VALUES 
      (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?), 
      (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?),
      (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?),
      (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    'starter-1', 'vintage-divers', 'owned', 'Seiko', 'Prospex Alpinist', 'SPB121J1', 'Automatic', 'Forest Green Sunburst', '6R35', '39.5mm', '46.4mm', '20mm', '200m / 20 bar', '70 Hours', null, null, null, '2026-01-01T00:00:00.000Z',
    'starter-2', null, 'wishlist', 'Cartier', 'Santos Medium', 'WSSA0029', 'Automatic', 'Silver Opaline', '1847 MC', '35.1mm', '41.9mm', 'QuickSwitch', '100m / 10 bar', '42 Hours', null, null, 'High', '2026-01-02T00:00:00.000Z',
    'starter-3', 'casio-ga2100', 'owned', 'Casio', 'G-Shock GA-2100', 'GA-2100-1A1', 'Quartz', 'Stealth Black', 'Module 5611', '45.4mm', '48.5mm', '16mm Resin', '200m / 20 bar', null, '2025-06-01', 3.0, null, '2026-01-03T00:00:00.000Z',
    'starter-4', 'casio-ga2100', 'owned', 'Casio', 'G-Shock GM-B2100', 'GM-B2100D-1A', 'Solar', 'Full Metal Silver', 'Module 5689', '44.4mm', '49.8mm', 'Integrated', '200m / 20 bar', null, '2026-01-01', 10.0, null, '2026-01-04T00:00:00.000Z'
  );

  await database.runAsync(
    "UPDATE watches SET collection_id = 'vintage-divers', colorway = 'Forest Green Sunburst', caliber = '6R35', case_diameter = '39.5mm', lug_to_lug = '46.4mm', lug_width = '20mm', water_resistance = '200m / 20 bar', power_reserve = '70 Hours' WHERE id = 'starter-1' AND (caliber IS NULL OR collection_id IS NULL)"
  ).catch(() => undefined);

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
  const now = new Date().toISOString();
  await database.runAsync(
    'UPDATE watches SET worn_count = COALESCE(worn_count, 0) + 1, last_worn = ? WHERE id = ?',
    now,
    id
  );
}

export async function deleteWatch(id: string): Promise<void> {
  const database = await initializeDatabase();
  await database.runAsync('DELETE FROM watches WHERE id = ?', id);
}

export async function logBatteryReplacement(id: string, date?: string): Promise<void> {
  const database = await initializeDatabase();
  const batteryDate = date ?? new Date().toISOString().slice(0, 10);
  await database.runAsync('UPDATE watches SET last_battery_change = ? WHERE id = ?', batteryDate, id);
}

export async function logService(id: string, date?: string): Promise<void> {
  const database = await initializeDatabase();
  const serviceDate = date ?? new Date().toISOString().slice(0, 10);
  await database.runAsync('UPDATE watches SET last_service_date = ? WHERE id = ?', serviceDate, id);
}

export async function getCollections(): Promise<WatchCollection[]> {
  const database = await initializeDatabase();
  return database.getAllAsync<WatchCollection>('SELECT * FROM collections ORDER BY created_at ASC');
}

export async function createCollection(name: string, description?: string, color?: string): Promise<string> {
  const database = await initializeDatabase();
  const id = `col-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  await database.runAsync(
    'INSERT INTO collections (id, name, description, color, created_at) VALUES (?, ?, ?, ?, ?)',
    id,
    name.trim(),
    description?.trim() || null,
    color?.trim() || null,
    new Date().toISOString()
  );
  return id;
}

export async function assignWatchToCollection(watchId: string, collectionId: string | null): Promise<void> {
  const database = await initializeDatabase();
  await database.runAsync('UPDATE watches SET collection_id = ? WHERE id = ?', collectionId, watchId);
}

export async function addWatch(watchData: WatchData): Promise<string> {
  const database = await initializeDatabase();
  const id = watchData.id ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const createdAt = watchData.created_at ?? new Date().toISOString();

  // Ensure images array is converted to JSON string for SQLite
  const imagesValue = Array.isArray(watchData.images)
    ? JSON.stringify(watchData.images)
    : watchData.images ?? null;

  await database.runAsync(
    `INSERT INTO watches (
      id, collection_id, status, brand, model_name, nickname, reference_number,
      movement_type, battery_type, last_battery_change, estimated_battery_years,
      target_price, priority, wishlist_url, image_uri, images, notes, colorway,
      case_diameter, water_resistance, lug_width, lug_to_lug, caliber, power_reserve,
      purchase_price, purchase_date, seller, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    watchData.collection_id ?? null,
    watchData.status,
    watchData.brand,
    watchData.model_name,
    watchData.nickname ?? null,
    watchData.reference_number ?? null,
    watchData.movement_type ?? null,
    watchData.battery_type ?? null,
    watchData.last_battery_change ?? null,
    watchData.estimated_battery_years ?? 3,
    watchData.target_price ?? null,
    watchData.priority ?? null,
    watchData.wishlist_url ?? null,
    watchData.image_uri ?? null,
    imagesValue,
    watchData.notes ?? null,
    watchData.colorway ?? null,
    watchData.case_diameter ?? null,
    watchData.water_resistance ?? null,
    watchData.lug_width ?? null,
    watchData.lug_to_lug ?? null,
    watchData.caliber ?? null,
    watchData.power_reserve ?? null,
    watchData.purchase_price ?? null,
    watchData.purchase_date ?? null,
    watchData.seller ?? null,
    createdAt,
  );

  return id;
}

export async function updateWatch(id: string, watchData: Partial<WatchData>): Promise<void> {
  const database = await initializeDatabase();

  // Ensure images array is converted to JSON string for SQLite
  const imagesValue = Array.isArray(watchData.images)
    ? JSON.stringify(watchData.images)
    : watchData.images !== undefined ? watchData.images : null;

  await database.runAsync(
    `UPDATE watches SET
      collection_id = COALESCE(?, collection_id),
      status = COALESCE(?, status),
      brand = COALESCE(?, brand),
      model_name = COALESCE(?, model_name),
      nickname = ?,
      reference_number = ?,
      movement_type = ?,
      battery_type = ?,
      last_battery_change = ?,
      estimated_battery_years = ?,
      target_price = ?,
      priority = ?,
      wishlist_url = ?,
      image_uri = ?,
      images = COALESCE(?, images),
      notes = ?,
      colorway = ?,
      case_diameter = ?,
      water_resistance = ?,
      lug_width = ?,
      lug_to_lug = ?,
      caliber = ?,
      power_reserve = ?,
      purchase_price = ?,
      purchase_date = ?,
      seller = ?
    WHERE id = ?`,
    watchData.collection_id !== undefined ? watchData.collection_id : null,
    watchData.status !== undefined ? watchData.status : null,
    watchData.brand !== undefined ? watchData.brand : null,
    watchData.model_name !== undefined ? watchData.model_name : null,
    watchData.nickname !== undefined ? watchData.nickname : null,
    watchData.reference_number ?? null,
    watchData.movement_type ?? null,
    watchData.battery_type ?? null,
    watchData.last_battery_change ?? null,
    watchData.estimated_battery_years ?? 3,
    watchData.target_price ?? null,
    watchData.priority ?? null,
    watchData.wishlist_url ?? null,
    watchData.image_uri ?? null,
    imagesValue,
    watchData.notes ?? null,
    watchData.colorway ?? null,
    watchData.case_diameter ?? null,
    watchData.water_resistance ?? null,
    watchData.lug_width ?? null,
    watchData.lug_to_lug ?? null,
    watchData.caliber ?? null,
    watchData.power_reserve ?? null,
    watchData.purchase_price ?? null,
    watchData.purchase_date ?? null,
    watchData.seller !== undefined ? watchData.seller : null,
    id
  );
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