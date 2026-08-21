export class TrelloError extends Error {
  constructor(
    public readonly code: "CARD_NOT_FOUND" | "TRELLO_API_ERROR",
    message: string,
  ) {
    super(message);
    this.name = "TrelloError";
  }
}

export function extractTrelloCardId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== "trello.com" && parsed.hostname !== "www.trello.com") return null;
    const match = parsed.pathname.match(/^\/c\/([A-Za-z0-9]+)(?:\/|$)/);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

export async function fetchTrelloCardTitle(cardId: string): Promise<string> {
  const key = process.env.TRELLO_API_KEY;
  const token = process.env.TRELLO_API_TOKEN;
  if (!key || !token) {
    throw new TrelloError("TRELLO_API_ERROR", "Credenciais do Trello não configuradas");
  }

  const endpoint = new URL(`https://api.trello.com/1/cards/${encodeURIComponent(cardId)}`);
  endpoint.searchParams.set("key", key);
  endpoint.searchParams.set("token", token);
  endpoint.searchParams.set("fields", "name");

  let response: Response;
  try {
    response = await fetch(endpoint, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
  } catch (error) {
    throw new TrelloError(
      "TRELLO_API_ERROR",
      error instanceof Error ? error.message : "Falha de rede ao consultar o Trello",
    );
  }

  if (response.status === 404) throw new TrelloError("CARD_NOT_FOUND", "Card não encontrado");
  if (!response.ok) {
    throw new TrelloError("TRELLO_API_ERROR", `Trello respondeu com HTTP ${response.status}`);
  }

  const data = (await response.json()) as { name?: unknown };
  if (typeof data.name !== "string") {
    throw new TrelloError("TRELLO_API_ERROR", "Resposta do Trello sem o título do card");
  }
  return data.name;
}
