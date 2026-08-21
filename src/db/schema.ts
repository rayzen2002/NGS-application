import { pgEnum, pgTable, integer, varchar, timestamp, boolean, index } from "drizzle-orm/pg-core";
// Definindo ENUMs
export const userRoleEnum = pgEnum("user_role", ["admin", "backofficer", "supervisor", "seller"]);
export const activityTypeEnum = pgEnum("activity_type", ["cotacao", "fechamento", "servico"]);

// Tabela de Usuários
export const usersTable = pgTable("users", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }).notNull(),
  role: userRoleEnum(),
  username: varchar({length: 255}).unique().notNull(),
  password: varchar({length: 255}).notNull()
});

// Tabela de Relatórios (Atividades diárias dos Backofficers)
export const reportsTable = pgTable("reports", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  backofficer_id: integer().notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  seller_id: integer().notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  started_at: timestamp().notNull(),
  finished_at: timestamp(),
  activity_type: activityTypeEnum(),
  customer: varchar({ length: 255 }).notNull(),
  trello_card_url: varchar({ length: 500 }),
  state: varchar({ length: 2 }),
  trello_card_title: varchar({ length: 1000 }),
  state_synced_at: timestamp(),
  state_sync_status: varchar({ length: 32 }),
  state_sync_error: varchar({ length: 500 }),
  additional_info: varchar({ length: 1000 }), // campo opcional para observações
}, (table) => [
  index("reports_closing_state_idx").on(table.activity_type, table.state),
  index("reports_state_sync_status_idx").on(table.activity_type, table.state_sync_status),
  index("reports_started_at_idx").on(table.started_at),
]);

export const fechamentoPagamentosTable = pgTable("fechamento_pagamentos", {
  report_id: integer().primaryKey().references(() => reportsTable.id, { onDelete: "cascade" }),
  pago: boolean().notNull().default(false), 
  marcado_por: integer().references(() => usersTable.id, { onDelete: "set null" }),
  marcado_em: timestamp().defaultNow(),
  dealer_id: integer().references(() => dealersTable.id, { onDelete: "set null" }), // ← novo campo
});


export const dealersTable = pgTable("dealers", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }),
  routing: varchar({ length:255 }),
  account: varchar({ length: 255 }),
  zelle: varchar({ length: 255 }), 
});

export const sellersReports = pgTable("sellers_reports", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  seller_id: integer().notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  started_at: timestamp().notNull(),
  activity_type: activityTypeEnum(),
  customer: varchar({ length: 255 }).notNull(),
  additional_info: varchar({ length: 1000 }), 
});
