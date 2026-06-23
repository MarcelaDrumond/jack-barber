import { scheduleLocalNotification } from './setup';
import { formatBRL } from '../utils/currency';
import { getDb } from '../db/client';
import { generateId } from '../utils/uuid';

export async function scheduleGoalNotification(
  tipo: 'DAILY' | 'MONTHLY',
  threshold: number,
  meta: number
): Promise<void> {
  const label = tipo === 'DAILY' ? 'diária' : 'mensal';
  const title = threshold < 100
    ? `🎯 ${threshold}% da meta ${label}!`
    : `🏆 Meta ${label} batida!`;
  const body = threshold < 100
    ? `Você atingiu ${threshold}% da sua meta ${label} de ${formatBRL(meta)}.`
    : `Parabéns! Meta ${label} de ${formatBRL(meta)} concluída!`;

  await scheduleLocalNotification(title, body, 'metas');

  // Registra na tabela de notificações
  try {
    const db = getDb();
    await db.runAsync(
      `INSERT INTO notifications (id, titulo, mensagem, tipo) VALUES (?,?,?,'META')`,
      [generateId(), title, body]
    );
  } catch {}
}
