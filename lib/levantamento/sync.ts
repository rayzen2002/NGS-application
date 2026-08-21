import { and, desc, eq, inArray, isNull, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { reportsTable } from "@/src/db/schema";
import { extractStateFromTrelloTitle, getStateCandidate } from "./state";
import { extractTrelloCardId, fetchTrelloCardTitle, TrelloError } from "./trello";

export type StateSyncStatus =
  | "SUCCESS"
  | "INVALID_TRELLO_URL"
  | "CARD_NOT_FOUND"
  | "TRELLO_API_ERROR"
  | "STATE_NOT_FOUND"
  | "INVALID_STATE";

type SyncResult = { reportId: number; status: StateSyncStatus };

const RETRYABLE: StateSyncStatus[] = [
  "INVALID_TRELLO_URL",
  "CARD_NOT_FOUND",
  "TRELLO_API_ERROR",
  "STATE_NOT_FOUND",
  "INVALID_STATE",
];

function errorMessage(error: unknown): string {
  return (error instanceof Error ? error.message : String(error)).slice(0, 500);
}

async function persist(
  reportId: number,
  values: {
    state: string | null;
    trello_card_title?: string | null;
    state_sync_status: StateSyncStatus;
    state_sync_error?: string | null;
  },
) {
  await db.update(reportsTable).set({
    ...values,
    state_synced_at: new Date(),
  }).where(eq(reportsTable.id, reportId));
}

export async function syncReportState(report: {
  id: number;
  trello_card_url: string | null;
}): Promise<SyncResult> {
  const cardId = report.trello_card_url ? extractTrelloCardId(report.trello_card_url) : null;
  if (!cardId) {
    await persist(report.id, {
      state: null,
      state_sync_status: "INVALID_TRELLO_URL",
      state_sync_error: "URL do Trello ausente ou inválida",
    });
    return { reportId: report.id, status: "INVALID_TRELLO_URL" };
  }

  try {
    const title = await fetchTrelloCardTitle(cardId);
    const state = extractStateFromTrelloTitle(title);
    if (state) {
      await persist(report.id, {
        state,
        trello_card_title: title,
        state_sync_status: "SUCCESS",
        state_sync_error: null,
      });
      return { reportId: report.id, status: "SUCCESS" };
    }

    const candidate = getStateCandidate(title);
    const status: StateSyncStatus = candidate ? "INVALID_STATE" : "STATE_NOT_FOUND";
    await persist(report.id, {
      state: null,
      trello_card_title: title,
      state_sync_status: status,
      state_sync_error: candidate
        ? `Sigla final não reconhecida: ${candidate.slice(0, 20)}`
        : "Título sem estado após a última vírgula",
    });
    return { reportId: report.id, status };
  } catch (error) {
    const status = error instanceof TrelloError ? error.code : "TRELLO_API_ERROR";
    await persist(report.id, {
      state: null,
      state_sync_status: status,
      state_sync_error: errorMessage(error),
    });
    return { reportId: report.id, status };
  }
}

export async function syncClosingStates(options?: {
  limit?: number;
  concurrency?: number;
  retryFailed?: boolean;
}) {
  const limit = Math.min(Math.max(options?.limit ?? 50, 1), 200);
  const concurrency = Math.min(Math.max(options?.concurrency ?? 3, 1), 5);

  const pendingCondition = options?.retryFailed
    ? or(isNull(reportsTable.state_sync_status), inArray(reportsTable.state_sync_status, RETRYABLE))
    : isNull(reportsTable.state_sync_status);

  const reports = await db.select({
    id: reportsTable.id,
    trello_card_url: reportsTable.trello_card_url,
  }).from(reportsTable).where(and(
    eq(reportsTable.activity_type, "fechamento"),
    isNull(reportsTable.state),
    pendingCondition,
  )).orderBy(desc(reportsTable.started_at), desc(reportsTable.id)).limit(limit);

  const results: SyncResult[] = [];
  let cursor = 0;
  async function worker() {
    while (cursor < reports.length) {
      const report = reports[cursor++];
      results.push(await syncReportState(report));
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, reports.length) }, worker));

  const statuses = results.reduce<Record<string, number>>((summary, item) => {
    summary[item.status] = (summary[item.status] ?? 0) + 1;
    return summary;
  }, {});
  return { processed: results.length, statuses, hasMore: reports.length === limit };
}
