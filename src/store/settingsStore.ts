import { create } from 'zustand';
import { getDb } from '../db/client';

interface SettingsState {
  onboardingCompleto: boolean;
  notificacoesAtivas: boolean;
  timezone: string;
  tema: string;
  isLoading: boolean;

  loadSettings: () => Promise<void>;
  setSetting: (chave: string, valor: string) => Promise<void>;
  getSetting: (chave: string) => Promise<string>;
  completeOnboarding: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  onboardingCompleto: false,
  notificacoesAtivas: true,
  timezone: 'America/Sao_Paulo',
  tema: 'dark',
  isLoading: false,

  loadSettings: async () => {
    set({ isLoading: true });
    try {
      const db = getDb();
      const rows = await db.getAllAsync<{ chave: string; valor: string }>(
        'SELECT chave, valor FROM settings'
      );
      const map: Record<string, string> = {};
      for (const row of rows) map[row.chave] = row.valor;
      set({
        onboardingCompleto: map['onboarding_completo'] === '1',
        notificacoesAtivas: map['notificacoes_ativas'] !== '0',
        timezone: map['timezone'] ?? 'America/Sao_Paulo',
        tema: map['tema'] ?? 'dark',
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  setSetting: async (chave, valor) => {
    const db = getDb();
    await db.runAsync(
      `INSERT INTO settings (chave, valor) VALUES (?, ?)
       ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor,
       atualizado_em=strftime('%Y-%m-%dT%H:%M:%SZ','now')`,
      [chave, valor]
    );
    await get().loadSettings();
  },

  getSetting: async (chave) => {
    const db = getDb();
    const row = await db.getFirstAsync<{ valor: string }>(
      'SELECT valor FROM settings WHERE chave = ?',
      [chave]
    );
    return row?.valor ?? '';
  },

  completeOnboarding: async () => {
    await get().setSetting('onboarding_completo', '1');
  },
}));
