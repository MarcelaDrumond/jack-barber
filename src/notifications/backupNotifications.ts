import { scheduleLocalNotification } from './setup';
import { getDb } from '../db/client';
import { generateId } from '../utils/uuid';

const THIRTY_DAYS_MS = 30 * 86_400_000;

export async function checkBackupReminder(): Promise<void> {
  try {
    const db = getDb();

    // Verifica quando foi o último lembrete enviado (não o backup em si)
    const lastReminderRow = await db.getFirstAsync<{ valor: string }>(
      `SELECT valor FROM settings WHERE chave='ultimo_lembrete_backup_utc'`
    );
    const lastReminder = lastReminderRow?.valor ?? '';
    const msSinceReminder = lastReminder
      ? Date.now() - new Date(lastReminder).getTime()
      : Infinity;

    // Só envia 1 vez por mês
    if (msSinceReminder < THIRTY_DAYS_MS) return;

    // Verifica se o backup está desatualizado
    const backupRow = await db.getFirstAsync<{ valor: string }>(
      `SELECT valor FROM settings WHERE chave='ultimo_backup_utc'`
    );
    const lastBackup = backupRow?.valor ?? '';
    const msSinceBackup = lastBackup
      ? Date.now() - new Date(lastBackup).getTime()
      : Infinity;

    if (msSinceBackup < THIRTY_DAYS_MS) return;

    const msg = lastBackup
      ? 'Já faz mais de 30 dias desde o último backup. Exporte seus dados!'
      : 'Você ainda não fez backup. Exporte seus dados para não perdê-los.';

    await scheduleLocalNotification('Backup pendente', msg, 'backup');
    await db.runAsync(
      `INSERT INTO notifications (id, titulo, mensagem, tipo) VALUES (?,?,?,'BACKUP')`,
      [generateId(), 'Backup pendente', msg]
    );

    // Registra quando o lembrete foi enviado
    await db.runAsync(
      `INSERT INTO settings (chave, valor) VALUES ('ultimo_lembrete_backup_utc', ?)
       ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor,
       atualizado_em=strftime('%Y-%m-%dT%H:%M:%SZ','now')`,
      [new Date().toISOString()]
    );
  } catch {}
}
