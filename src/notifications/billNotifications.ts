import { scheduleLocalNotification } from './setup';
import { getDb } from '../db/client';
import { generateId } from '../utils/uuid';
import { formatBRL } from '../utils/currency';
import { toLocalDateString } from '../utils/date';

export async function scheduleBillNotifications(): Promise<void> {
  try {
    const db = getDb();
    const today = toLocalDateString(new Date());

    // Esta função roda toda vez que o Dashboard ganha foco — sem essa trava,
    // o mesmo alerta de conta a vencer seria disparado repetidamente no mesmo dia.
    const lastRunRow = await db.getFirstAsync<{ valor: string }>(
      `SELECT valor FROM settings WHERE chave='ultima_verificacao_contas'`
    );
    if (lastRunRow?.valor === today) return;

    const cycles = await db.getAllAsync<{
      id: string; descricao: string; valor_devido: number;
      data_vencimento_utc: string; dias_antecedencia_alerta: number;
    }>(
      `SELECT ec.id, fc.descricao, ec.valor_devido, ec.data_vencimento_utc,
              fc.dias_antecedencia_alerta
       FROM expense_cycles ec
       JOIN fixed_costs fc ON fc.id = ec.fixed_cost_id
       WHERE ec.status = 'PENDING' AND fc.notificacao_ativa = 1`
    );

    for (const cycle of cycles) {
      const venc = cycle.data_vencimento_utc.substring(0, 10);
      const daysLeft = Math.round(
        (new Date(venc).getTime() - new Date(today).getTime()) / 86_400_000
      );
      if (daysLeft <= cycle.dias_antecedencia_alerta && daysLeft >= 0) {
        const msg = daysLeft === 0
          ? `${cycle.descricao} vence HOJE — ${formatBRL(cycle.valor_devido)}`
          : `${cycle.descricao} vence em ${daysLeft} dia(s) — ${formatBRL(cycle.valor_devido)}`;

        await scheduleLocalNotification('💸 Conta a vencer', msg, 'contas');
        await db.runAsync(
          `INSERT INTO notifications (id, titulo, mensagem, tipo) VALUES (?,?,?,'CONTA')`,
          [generateId(), '💸 Conta a vencer', msg]
        );
      }
    }

    await db.runAsync(
      `INSERT INTO settings (chave, valor) VALUES ('ultima_verificacao_contas', ?)
       ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor,
       atualizado_em=strftime('%Y-%m-%dT%H:%M:%SZ','now')`,
      [today]
    );
  } catch {}
}
