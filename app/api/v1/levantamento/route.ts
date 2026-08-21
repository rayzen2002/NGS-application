import { and, asc, eq, gte, lte } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/levantamento/auth";
import { isValidUSState, US_STATES } from "@/lib/levantamento/state";
import { reportsTable, usersTable } from "@/src/db/schema";

function parseDate(value: string | null, endOfDay = false): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00"}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function GET(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const startParam = searchParams.get("start");
  const endParam = searchParams.get("end");
  const sellerParam = searchParams.get("sellerId");
  const stateParam = searchParams.get("state")?.toUpperCase() ?? null;
  const sellerId = sellerParam ? Number(sellerParam) : null;

  const today = new Date();
  const defaultStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const startDate = startParam ? parseDate(startParam) : defaultStart;
  const endDate = endParam ? parseDate(endParam, true) : today;

  if (!startDate || !endDate || startDate > endDate) {
    return NextResponse.json({ error: "Período inválido" }, { status: 400 });
  }
  if (sellerParam && (!Number.isInteger(sellerId) || (sellerId ?? 0) <= 0)) {
    return NextResponse.json({ error: "Vendedor inválido" }, { status: 400 });
  }
  if (stateParam && !isValidUSState(stateParam)) {
    return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
  }

  try {
    const sellers = await db.select({ id: usersTable.id, name: usersTable.name })
      .from(usersTable)
      .where(eq(usersTable.role, "seller"))
      .orderBy(asc(usersTable.name));

    const conditions = [
      eq(reportsTable.activity_type, "fechamento"),
      eq(usersTable.role, "seller"),
      gte(reportsTable.started_at, startDate),
      lte(reportsTable.started_at, endDate),
    ];
    if (sellerId) conditions.push(eq(reportsTable.seller_id, sellerId));
    if (stateParam) conditions.push(eq(reportsTable.state, stateParam));

    const closings = await db.select({
      id: reportsTable.id,
      customer: reportsTable.customer,
      trelloUrl: reportsTable.trello_card_url,
      state: reportsTable.state,
      syncStatus: reportsTable.state_sync_status,
      syncError: reportsTable.state_sync_error,
      syncedAt: reportsTable.state_synced_at,
      sellerId: usersTable.id,
      sellerName: usersTable.name,
    }).from(reportsTable)
      .innerJoin(usersTable, eq(usersTable.id, reportsTable.seller_id))
      .where(and(...conditions));

    const total = closings.length;
    const identified = closings.filter((item) => item.state !== null).length;
    const stateCounts = new Map<string, number>();
    for (const item of closings) {
      if (item.state) stateCounts.set(item.state, (stateCounts.get(item.state) ?? 0) + 1);
    }
    const ranking = [...stateCounts.entries()]
      .map(([state, count]) => ({ state, count, percentage: total ? (count / total) * 100 : 0 }))
      .sort((a, b) => b.count - a.count || a.state.localeCompare(b.state));

    const sellerMap = new Map<number, {
      sellerId: number;
      sellerName: string;
      total: number;
      identified: number;
      states: Record<string, number>;
    }>();
    for (const item of closings) {
      const current = sellerMap.get(item.sellerId) ?? {
        sellerId: item.sellerId,
        sellerName: item.sellerName,
        total: 0,
        identified: 0,
        states: {},
      };
      current.total++;
      if (item.state) {
        current.identified++;
        current.states[item.state] = (current.states[item.state] ?? 0) + 1;
      }
      sellerMap.set(item.sellerId, current);
    }
    const bySeller = [...sellerMap.values()].map((seller) => {
      const topState = Object.entries(seller.states).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
      const percentages = Object.fromEntries(Object.entries(seller.states).map(
        ([state, count]) => [state, seller.total ? (count / seller.total) * 100 : 0],
      ));
      return { ...seller, topState, percentages };
    }).sort((a, b) => b.total - a.total || a.sellerName.localeCompare(b.sellerName));

    const problems = closings.filter((item) => item.state === null).slice(0, 100).map((item) => ({
      reportId: item.id,
      customer: item.customer,
      seller: item.sellerName,
      trelloUrl: item.trelloUrl,
      status: item.syncStatus ?? "PENDING",
      error: item.syncError,
      syncedAt: item.syncedAt,
    }));

    return NextResponse.json({
      period: { start: startDate.toISOString(), end: endDate.toISOString() },
      filters: { sellerId, state: stateParam },
      summary: {
        total,
        identified,
        unidentified: total - identified,
        distinctStates: stateCounts.size,
        topState: ranking[0]?.state ?? null,
      },
      ranking,
      stateColumns: ranking.map((item) => item.state),
      bySeller,
      problems,
      problemCount: total - identified,
      sellers,
      states: US_STATES,
    });
  } catch (error) {
    console.error("[GET /api/v1/levantamento]", error);
    return NextResponse.json({ error: "Erro ao carregar o levantamento" }, { status: 500 });
  }
}
