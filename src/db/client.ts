import * as SQLite from 'expo-sqlite';
import { SCHEMA_SQL, SETTINGS_SEED } from './schema';

let _db: SQLite.SQLiteDatabase | null = null;

export async function initDatabase(): Promise<void> {
  _db = await SQLite.openDatabaseAsync('jack_barber.db');
  await _db.execAsync(SCHEMA_SQL);
  await _db.execAsync(SETTINGS_SEED);
}

export function getDb(): SQLite.SQLiteDatabase {
  if (!_db) throw new Error('DB não inicializado. Chame initDatabase() no App.tsx.');
  return _db;
}
