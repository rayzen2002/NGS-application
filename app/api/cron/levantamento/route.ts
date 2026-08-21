import { NextResponse } from "next/server";
import { syncClosingStates } from "@/lib/levantamento/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");

  if (!secret || authorization !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const startedAt = new Date();
    const result = await syncClosingStates({
      limit: 50,
      concurrency: 2,
      retryFailed: false,
    });

    return NextResponse.json({
      ok: true,
      startedAt: startedAt.toISOString(),
      finishedAt: new Date().toISOString(),
      ...result,
    });
  } catch (error) {
    console.error("[GET /api/cron/levantamento]", error);
    return NextResponse.json({ error: "Erro ao processar lote do levantamento" }, { status: 500 });
  }
}
