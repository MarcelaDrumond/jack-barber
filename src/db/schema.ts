export const SCHEMA_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS services (
  id            TEXT    PRIMARY KEY,
  nome          TEXT    NOT NULL,
  duracao_min   INTEGER NOT NULL DEFAULT 30,
  valor_padrao  INTEGER NOT NULL DEFAULT 0,
  ativo         INTEGER NOT NULL DEFAULT 1,
  criado_em     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  atualizado_em TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  sync_status   TEXT    NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS products (
  id            TEXT    PRIMARY KEY,
  nome          TEXT    NOT NULL,
  custo         INTEGER NOT NULL DEFAULT 0,
  valor_venda   INTEGER NOT NULL DEFAULT 0,
  estoque_qtd   INTEGER NOT NULL DEFAULT 0,
  ativo         INTEGER NOT NULL DEFAULT 1,
  criado_em     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  atualizado_em TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  sync_status   TEXT    NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS fixed_costs (
  id                       TEXT    PRIMARY KEY,
  descricao                TEXT    NOT NULL,
  tipo                     TEXT    NOT NULL CHECK (tipo IN ('EXACT','VARIABLE')),
  valor_padrao             INTEGER NOT NULL DEFAULT 0,
  dia_vencimento           INTEGER NOT NULL CHECK (dia_vencimento BETWEEN 1 AND 31),
  dias_antecedencia_alerta INTEGER NOT NULL DEFAULT 3,
  notificacao_ativa        INTEGER NOT NULL DEFAULT 1,
  ativo                    INTEGER NOT NULL DEFAULT 1,
  criado_em                TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  atualizado_em            TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  sync_status              TEXT    NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS sales (
  id                TEXT    PRIMARY KEY,
  data_utc          TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  total_centavos    INTEGER NOT NULL DEFAULT 0,
  metodo_pagamento  TEXT    NOT NULL CHECK (metodo_pagamento IN ('DINHEIRO','PIX','CREDITO','DEBITO')),
  observacao        TEXT,
  sync_status       TEXT    NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS sale_items (
  id                       TEXT    PRIMARY KEY,
  sale_id                  TEXT    NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  tipo                     TEXT    NOT NULL CHECK (tipo IN ('SERVICE','PRODUCT','EXTRA')),
  item_id                  TEXT,
  descricao                TEXT    NOT NULL,
  quantidade               INTEGER NOT NULL DEFAULT 1,
  valor_unitario_centavos  INTEGER NOT NULL DEFAULT 0,
  sync_status              TEXT    NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS variable_expenses (
  id          TEXT    PRIMARY KEY,
  descricao   TEXT    NOT NULL,
  categoria   TEXT    NOT NULL DEFAULT 'OUTROS',
  valor       INTEGER NOT NULL DEFAULT 0,
  data_utc    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  sync_status TEXT    NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS goals (
  id                    TEXT    PRIMARY KEY,
  tipo                  TEXT    NOT NULL CHECK (tipo IN ('DAILY','MONTHLY')),
  valor_centavos        INTEGER NOT NULL DEFAULT 0,
  periodo_ref           TEXT    NOT NULL,
  notificacoes_enviadas TEXT    NOT NULL DEFAULT '[]',
  ativo                 INTEGER NOT NULL DEFAULT 1,
  criado_em             TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  atualizado_em         TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  sync_status           TEXT    NOT NULL DEFAULT 'pending',
  UNIQUE (tipo, periodo_ref)
);

CREATE TABLE IF NOT EXISTS closed_days (
  id          TEXT    PRIMARY KEY,
  data_utc    TEXT    NOT NULL UNIQUE,
  motivo      TEXT,
  criado_em   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  sync_status TEXT    NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS expense_cycles (
  id                  TEXT    PRIMARY KEY,
  fixed_cost_id       TEXT    NOT NULL REFERENCES fixed_costs(id) ON DELETE CASCADE,
  mes_ref             TEXT    NOT NULL,
  status              TEXT    NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','PAID','OVERDUE')),
  valor_devido        INTEGER NOT NULL DEFAULT 0,
  valor_pago          INTEGER          DEFAULT 0,
  data_vencimento_utc TEXT    NOT NULL,
  data_pagamento_utc  TEXT,
  observacao          TEXT,
  criado_em           TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  atualizado_em       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  sync_status         TEXT    NOT NULL DEFAULT 'pending',
  UNIQUE (fixed_cost_id, mes_ref)
);

CREATE TABLE IF NOT EXISTS notifications (
  id          TEXT    PRIMARY KEY,
  titulo      TEXT    NOT NULL,
  mensagem    TEXT    NOT NULL,
  tipo        TEXT    NOT NULL CHECK (tipo IN ('CONTA','META','BACKUP','SISTEMA')),
  lida        INTEGER NOT NULL DEFAULT 0,
  data_utc    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  sync_status TEXT    NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS settings (
  chave         TEXT PRIMARY KEY,
  valor         TEXT NOT NULL,
  atualizado_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_sales_data_utc           ON sales (data_utc);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id       ON sale_items (sale_id);
CREATE INDEX IF NOT EXISTS idx_variable_expenses_data   ON variable_expenses (data_utc);
CREATE INDEX IF NOT EXISTS idx_expense_cycles_mes       ON expense_cycles (mes_ref);
CREATE INDEX IF NOT EXISTS idx_expense_cycles_status    ON expense_cycles (status);
CREATE INDEX IF NOT EXISTS idx_expense_cycles_fc        ON expense_cycles (fixed_cost_id);
CREATE INDEX IF NOT EXISTS idx_notifications_lida       ON notifications (lida);
CREATE INDEX IF NOT EXISTS idx_notifications_data       ON notifications (data_utc DESC);
CREATE INDEX IF NOT EXISTS idx_closed_days_data         ON closed_days (data_utc);
CREATE INDEX IF NOT EXISTS idx_goals_tipo_periodo       ON goals (tipo, periodo_ref);
`;

export const SETTINGS_SEED = `
INSERT OR IGNORE INTO settings (chave, valor) VALUES
  ('meta_diaria_centavos',  '0'),
  ('meta_mensal_centavos',  '0'),
  ('barbearia_aberta',      '0'),
  ('ultimo_backup_utc',     ''),
  ('notificacoes_ativas',   '1'),
  ('timezone',              'America/Sao_Paulo'),
  ('onboarding_completo',   '0'),
  ('tema',                  'dark');
`;
