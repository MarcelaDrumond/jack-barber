import * as SQLite from 'expo-sqlite';
import { SCHEMA_SQL, SETTINGS_SEED } from './schema';

let _db: SQLite.SQLiteDatabase | null = null;

export async function initDatabase(): Promise<void> {
  _db = await SQLite.openDatabaseAsync('jack_barber.db');
  await _db.execAsync(SCHEMA_SQL);
  await _db.execAsync(SETTINGS_SEED);
  await dedupeContaNotifications(_db);
}

export function getDb(): SQLite.SQLiteDatabase {
  if (!_db) throw new Error('DB não inicializado. Chame initDatabase() no App.tsx.');
  return _db;
}

/**
 * Remove duplicatas de notificações de "conta a vencer" criadas antes da trava de
 * uma-por-dia existir (scheduleBillNotifications rodava a cada foco do Dashboard).
 * Mantém apenas o primeiro registro por mensagem+dia. Idempotente e barato após a
 * primeira execução — pode rodar em todo start sem custo relevante.
 */
async function dedupeContaNotifications(db: SQLite.SQLiteDatabase): Promise<void> {
  try {
    await db.runAsync(
      `DELETE FROM notifications
       WHERE tipo='CONTA' AND id NOT IN (
         SELECT MIN(id) FROM notifications
         WHERE tipo='CONTA'
         GROUP BY mensagem, substr(data_utc,1,10)
       )`
    );
  } catch {}
}
