"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, MapPinned, RefreshCw, Trophy, XCircle } from "lucide-react";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type DashboardData = {
  summary: {
    total: number;
    identified: number;
    unidentified: number;
    distinctStates: number;
    topState: string | null;
  };
  ranking: { state: string; count: number; percentage: number }[];
  stateColumns: string[];
  bySeller: {
    sellerId: number;
    sellerName: string;
    total: number;
    identified: number;
    states: Record<string, number>;
    percentages: Record<string, number>;
    topState: string | null;
  }[];
  problems: {
    reportId: number;
    customer: string;
    seller: string;
    trelloUrl: string | null;
    status: string;
    error: string | null;
  }[];
  problemCount: number;
  sellers: { id: number; name: string }[];
  states: string[];
};

function localDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const number = new Intl.NumberFormat("pt-BR");
const percent = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export default function LevantamentoPage() {
  const now = new Date();
  const [start, setStart] = useState(localDate(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [end, setEnd] = useState(localDate(now));
  const [sellerId, setSellerId] = useState("");
  const [state, setState] = useState("");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ start, end });
    if (sellerId) params.set("sellerId", sellerId);
    if (state) params.set("state", state);
    try {
      const response = await fetch(`/api/v1/levantamento?${params}`, { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Falha ao carregar levantamento");
      setData(payload);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Falha ao carregar levantamento");
    } finally {
      setLoading(false);
    }
  }, [end, sellerId, start, state]);

  useEffect(() => { void load(); }, [load]);

  function submit(event: FormEvent) {
    event.preventDefault();
    void load();
  }

  async function synchronize(retryFailed = false) {
    setSyncing(true);
    setSyncMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/v1/levantamento/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ limit: 50, concurrency: 3, retryFailed }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Falha na sincronização");
      const details = Object.entries(result.statuses as Record<string, number>)
        .map(([status, count]) => `${status}: ${count}`).join(" · ");
      setSyncMessage(
        result.processed
          ? `${result.processed} fechamento(s) processado(s)${details ? ` — ${details}` : ""}${result.hasMore ? ". Há mais registros para o próximo lote." : "."}`
          : "Nenhum fechamento pendente neste lote.",
      );
      await load();
    } catch (syncError) {
      setError(syncError instanceof Error ? syncError.message : "Falha na sincronização");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <SidebarProvider>
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <main className="flex flex-1 flex-col gap-6 p-4 md:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">Fechamentos por estado</h1>
              <p className="text-sm text-muted-foreground">Distribuição geográfica dos fechamentos e desempenho por vendedor.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" disabled={syncing} onClick={() => void synchronize(true)}>
                <RefreshCw className={`size-4 ${syncing ? "animate-spin" : ""}`} /> Reprocessar falhas
              </Button>
              <Button disabled={syncing} onClick={() => void synchronize(false)}>
                <RefreshCw className={`size-4 ${syncing ? "animate-spin" : ""}`} /> Sincronizar próximo lote
              </Button>
            </div>
          </div>

          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">Filtros</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
                <label className="grid gap-1.5 text-sm">Data inicial
                  <input type="date" required value={start} onChange={(e) => setStart(e.target.value)} className="h-9 rounded-md border bg-background px-3" />
                </label>
                <label className="grid gap-1.5 text-sm">Data final
                  <input type="date" required value={end} onChange={(e) => setEnd(e.target.value)} className="h-9 rounded-md border bg-background px-3" />
                </label>
                <label className="grid gap-1.5 text-sm">Vendedor
                  <select value={sellerId} onChange={(e) => setSellerId(e.target.value)} className="h-9 rounded-md border bg-background px-3">
                    <option value="">Todos</option>
                    {data?.sellers.map((seller) => <option key={seller.id} value={seller.id}>{seller.name}</option>)}
                  </select>
                </label>
                <label className="grid gap-1.5 text-sm">Estado
                  <select value={state} onChange={(e) => setState(e.target.value)} className="h-9 rounded-md border bg-background px-3">
                    <option value="">Todos</option>
                    {data?.states.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                <Button type="submit" disabled={loading}>Aplicar filtros</Button>
              </form>
            </CardContent>
          </Card>

          {error && <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
          {syncMessage && <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700">{syncMessage}</div>}
          {loading && !data ? <p className="text-sm text-muted-foreground">Carregando levantamento...</p> : data && <>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <SummaryCard label="Total de fechamentos" value={number.format(data.summary.total)} icon={<MapPinned />} />
              <SummaryCard label="Estados identificados" value={number.format(data.summary.identified)} icon={<CheckCircle2 />} />
              <SummaryCard label="Sem estado" value={number.format(data.summary.unidentified)} icon={<XCircle />} />
              <SummaryCard label="Estados diferentes" value={number.format(data.summary.distinctStates)} icon={<MapPinned />} />
              <SummaryCard label="Estado líder" value={data.summary.topState ?? "—"} icon={<Trophy />} />
            </section>

            <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
              <Card>
                <CardHeader><CardTitle>Distribuição por vendedor</CardTitle><CardDescription>As colunas são geradas pelos estados encontrados no período.</CardDescription></CardHeader>
                <CardContent className="overflow-x-auto">
                  <Table>
                    <TableHeader><TableRow><TableHead>Vendedor</TableHead><TableHead className="text-right">Total</TableHead>{data.stateColumns.map((item) => <TableHead key={item} className="text-right">{item}</TableHead>)}<TableHead>Principal</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {data.bySeller.map((seller) => <TableRow key={seller.sellerId}>
                        <TableCell className="font-medium">{seller.sellerName}</TableCell>
                        <TableCell className="text-right">{number.format(seller.total)}</TableCell>
                        {data.stateColumns.map((item) => <TableCell key={item} className="text-right tabular-nums" title={`${percent.format(seller.percentages[item] ?? 0)}% dos fechamentos`}>
                          {seller.states[item] ?? 0} <span className="text-xs text-muted-foreground">({percent.format(seller.percentages[item] ?? 0)}%)</span>
                        </TableCell>)}
                        <TableCell>{seller.topState ? <Badge variant="secondary">{seller.topState}</Badge> : "—"}</TableCell>
                      </TableRow>)}
                      {!data.bySeller.length && <TableRow><TableCell colSpan={data.stateColumns.length + 3} className="h-24 text-center text-muted-foreground">Nenhum fechamento no período.</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle>Ranking por estado</CardTitle><CardDescription>Percentual sobre todos os fechamentos filtrados.</CardDescription></CardHeader>
                <CardContent>
                  <Table><TableHeader><TableRow><TableHead>Estado</TableHead><TableHead className="text-right">Fechamentos</TableHead><TableHead className="text-right">% total</TableHead></TableRow></TableHeader>
                    <TableBody>{data.ranking.map((item, index) => <TableRow key={item.state}><TableCell className="font-medium">{index + 1}. {item.state}</TableCell><TableCell className="text-right">{number.format(item.count)}</TableCell><TableCell className="text-right">{percent.format(item.percentage)}%</TableCell></TableRow>)}
                    {!data.ranking.length && <TableRow><TableCell colSpan={3} className="h-24 text-center text-muted-foreground">Nenhum estado identificado.</TableCell></TableRow>}</TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="size-5 text-amber-500" /> Registros para conferência</CardTitle><CardDescription>{number.format(data.problemCount)} registro(s) sem estado. Exibindo no máximo 100.</CardDescription></CardHeader>
              <CardContent className="overflow-x-auto">
                <Table><TableHeader><TableRow><TableHead>Cliente</TableHead><TableHead>Vendedor</TableHead><TableHead>Report ID</TableHead><TableHead>Status</TableHead><TableHead>Motivo</TableHead><TableHead>Trello</TableHead></TableRow></TableHeader>
                  <TableBody>{data.problems.map((problem) => <TableRow key={problem.reportId}><TableCell className="font-medium">{problem.customer}</TableCell><TableCell>{problem.seller}</TableCell><TableCell>#{problem.reportId}</TableCell><TableCell><Badge variant={problem.status === "PENDING" ? "outline" : "destructive"}>{problem.status}</Badge></TableCell><TableCell className="max-w-xs truncate" title={problem.error ?? undefined}>{problem.error ?? "Aguardando sincronização"}</TableCell><TableCell>{problem.trelloUrl ? <a className="text-primary underline underline-offset-4" href={problem.trelloUrl} target="_blank" rel="noreferrer">Abrir card</a> : "—"}</TableCell></TableRow>)}
                  {!data.problems.length && <TableRow><TableCell colSpan={6} className="h-24 text-center text-muted-foreground">Nenhuma pendência encontrada.</TableCell></TableRow>}</TableBody>
                </Table>
              </CardContent>
            </Card>
          </>}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

function SummaryCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardDescription>{label}</CardDescription><span className="text-muted-foreground [&>svg]:size-4">{icon}</span></CardHeader><CardContent><div className="text-2xl font-semibold tabular-nums">{value}</div></CardContent></Card>;
}
