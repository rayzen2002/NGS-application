import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/levantamento/auth";
import { syncClosingStates } from "@/lib/levantamento/sync";

export const maxDuration = 60;

export async function POST(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const input = await request.json().catch(() => ({})) as {
      limit?: number;
      concurrency?: number;
      retryFailed?: boolean;
    };
    const result = await syncClosingStates(input);
    return NextResponse.json(result);
  } catch (error) {
    console.error("[POST /api/v1/levantamento/sync]", error);
    return NextResponse.json({ error: "Erro ao sincronizar fechamentos" }, { status: 500 });
  }
}
