import "dotenv/config";
import { and, desc, eq, gte, isNull, lte } from "drizzle-orm";
import { db } from "@/lib/db";
import { syncReportState } from "@/lib/levantamento/sync";
import { reportsTable } from "@/src/db/schema";

const [startInput, endInput] = process.argv.slice(2);
if (!/^\d{4}-\d{2}-\d{2}$/.test(startInput ?? "") || !/^\d{4}-\d{2}-\d{2}$/.test(endInput ?? "")) {
  throw new Error("Uso: tsx scripts/backfill-closing-states.ts YYYY-MM-DD YYYY-MM-DD");
}

async function main() {
  const start = new Date(`${startInput}T00:00:00`);
  const end = new Date(`${endInput}T23:59:59.999`);
  const batchSize = 50;
  const concurrency = 2;
  const totals: Record<string, number> = {};
  let processed = 0;

  while (true) {
    const reports = await db.select({
      id: reportsTable.id,
      trello_card_url: reportsTable.trello_card_url,
    }).from(reportsTable).where(and(
      eq(reportsTable.activity_type, "fechamento"),
      gte(reportsTable.started_at, start),
      lte(reportsTable.started_at, end),
      isNull(reportsTable.state),
      isNull(reportsTable.state_sync_status),
    )).orderBy(desc(reportsTable.started_at), desc(reportsTable.id)).limit(batchSize);

    if (!reports.length) break;
    let cursor = 0;
    async function worker() {
      while (cursor < reports.length) {
        const report = reports[cursor++];
        const result = await syncReportState(report);
        totals[result.status] = (totals[result.status] ?? 0) + 1;
        processed++;
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
    }
    await Promise.all(Array.from({ length: Math.min(concurrency, reports.length) }, worker));
    console.log(JSON.stringify({ processed, statuses: totals }));
  }

  console.log(JSON.stringify({ complete: true, processed, statuses: totals }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
