import { create } from 'zustand';
import * as Haptics from 'expo-haptics';
import { getDb } from '../db/client';
import type { CartItem, ToastConfig, PaymentMethod } from './types';
import { generateId } from '../utils/uuid';

interface UIState {
  barbeariaAberta: boolean;
  isLoadingSettings: boolean;
  unreadNotificationsCount: number;
  activeToasts: ToastConfig[];
  cart: CartItem[];
  pdvSelectedPayment: PaymentMethod;
  lastBackupUtc: string | null;
  backupReminderDue: boolean;

  loadUISettings: () => Promise<void>;
  setBarbeariaAberta: (open: boolean) => Promise<void>;
  loadUnreadCount: () => Promise<void>;
  decrementUnread: (by?: number) => void;
  showToast: (config: Omit<ToastConfig, 'id'>) => void;
  dismissToast: (id: string) => void;
  addToCart: (item: Omit<CartItem, 'cartId'>) => void;
  removeFromCart: (cartId: string) => void;
  updateCartQty: (cartId: string, quantidade: number) => void;
  clearCart: () => void;
  setPdvPayment: (method: PaymentMethod) => void;
  markBackupDone: () => Promise<void>;
  cartTotal: () => number;
  persistCart: () => Promise<void>;
  clearCartDraft: () => Promise<void>;
}

export const useUIStore = create<UIState>((set, get) => ({
  barbeariaAberta: false,
  isLoadingSettings: false,
  unreadNotificationsCount: 0,
  activeToasts: [],
  cart: [],
  pdvSelectedPayment: 'PIX',
  lastBackupUtc: null,
  backupReminderDue: false,

  loadUISettings: async () => {
    set({ isLoadingSettings: true });
    try {
      const db = getDb();
      const rows = await db.getAllAsync<{ chave: string; valor: string }>(
        `SELECT chave, valor FROM settings WHERE chave IN ('barbearia_aberta','ultimo_backup_utc','cart_draft')`
      );
      const map: Record<string, string> = {};
      for (const r of rows) map[r.chave] = r.valor;
      // restore cart draft if any
      if (map['cart_draft']) {
        try {
          const draft = JSON.parse(map['cart_draft']);
          if (Array.isArray(draft.cart) && draft.cart.length > 0) {
            set({ cart: draft.cart, pdvSelectedPayment: draft.pdvSelectedPayment ?? 'PIX' });
          }
        } catch {}
      }
      const lastBackupUtc = map['ultimo_backup_utc'] || null;
      const msSinceBackup = lastBackupUtc
        ? Date.now() - new Date(lastBackupUtc).getTime()
        : Infinity;
      set({
        barbeariaAberta: map['barbearia_aberta'] === '1',
        lastBackupUtc,
        backupReminderDue: msSinceBackup > 7 * 86_400_000,
        isLoadingSettings: false,
      });
    } catch {
      set({ isLoadingSettings: false });
    }
  },

  setBarbeariaAberta: async (open) => {
    const db = getDb();
    await db.runAsync(
      `INSERT INTO settings (chave,valor) VALUES ('barbearia_aberta',?)
       ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor,
       atualizado_em=strftime('%Y-%m-%dT%H:%M:%SZ','now')`,
      [open ? '1' : '0']
    );
    set({ barbeariaAberta: open });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  },

  loadUnreadCount: async () => {
    try {
      const db = getDb();
      const row = await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) AS count FROM notifications WHERE lida=0`
      );
      set({ unreadNotificationsCount: row?.count ?? 0 });
    } catch {}
  },

  decrementUnread: (by = 1) =>
    set((s) => ({ unreadNotificationsCount: Math.max(0, s.unreadNotificationsCount - by) })),

  showToast: (config) => {
    const id = generateId();
    const toast: ToastConfig = { ...config, id };
    set((s) => ({ activeToasts: [...s.activeToasts, toast] }));
    setTimeout(() => get().dismissToast(id), config.duration ?? 2500);
  },

  dismissToast: (id) =>
    set((s) => ({ activeToasts: s.activeToasts.filter((t) => t.id !== id) })),

  addToCart: (item) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    set((s) => {
      if (item.tipo !== 'EXTRA' && item.itemId) {
        const existing = s.cart.find(
          (c) => c.tipo === item.tipo && c.itemId === item.itemId
        );
        if (existing) {
          return {
            cart: s.cart.map((c) =>
              c.cartId === existing.cartId
                ? { ...c, quantidade: c.quantidade + 1 }
                : c
            ),
          };
        }
      }
      return { cart: [...s.cart, { ...item, cartId: generateId() }] };
    });
    void get().persistCart();
  },

  removeFromCart: (cartId) => {
    set((s) => ({ cart: s.cart.filter((c) => c.cartId !== cartId) }));
    void get().persistCart();
  },

  updateCartQty: (cartId, quantidade) => {
    if (quantidade <= 0) { get().removeFromCart(cartId); return; }
    set((s) => ({
      cart: s.cart.map((c) => c.cartId === cartId ? { ...c, quantidade } : c),
    }));
    void get().persistCart();
  },

  clearCart: () => {
    set({ cart: [], pdvSelectedPayment: 'PIX' });
    void get().clearCartDraft();
  },

  setPdvPayment: (method) => set({ pdvSelectedPayment: method }),

  markBackupDone: async () => {
    const now = new Date().toISOString();
    const db = getDb();
    await db.runAsync(
      `INSERT INTO settings (chave,valor) VALUES ('ultimo_backup_utc',?)
       ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor,
       atualizado_em=strftime('%Y-%m-%dT%H:%M:%SZ','now')`,
      [now]
    );
    set({ lastBackupUtc: now, backupReminderDue: false });
  },

  cartTotal: () =>
    get().cart.reduce((acc, i) => acc + i.valorUnitarioCentavos * i.quantidade, 0),

  persistCart: async () => {
    try {
      const { cart, pdvSelectedPayment } = get();
      const db = getDb();
      await db.runAsync(
        `INSERT INTO settings (chave,valor) VALUES ('cart_draft',?)
         ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor,
         atualizado_em=strftime('%Y-%m-%dT%H:%M:%SZ','now')`,
        [JSON.stringify({ cart, pdvSelectedPayment })]
      );
    } catch {}
  },

  clearCartDraft: async () => {
    try {
      const db = getDb();
      await db.runAsync(`DELETE FROM settings WHERE chave='cart_draft'`);
    } catch {}
  },
}));
