This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
# Levantamento de fechamentos por estado

O dashboard administrativo está disponível em `/admin/levantamento`. Antes do primeiro uso:

1. aplique as migrations do Drizzle (`npx drizzle-kit migrate`);
2. configure `TRELLO_API_KEY` e `TRELLO_API_TOKEN` somente no ambiente do servidor;
3. use **Sincronizar próximo lote** na página para executar o backfill em lotes de 50.

A sincronização também pode ser acionada por uma automação autenticada com `POST /api/v1/levantamento/sync`. Ela é idempotente: por padrão processa apenas registros ainda não sincronizados; `{"retryFailed":true}` reprocessa falhas para conferir URLs ou títulos corrigidos.

## Processamento automático

O arquivo `vercel.json` agenda diariamente, às 06:00 UTC, uma chamada a `GET /api/cron/levantamento`. Cada execução processa até 50 fechamentos pendentes, sempre dos mais recentes para os mais antigos, com duas consultas simultâneas ao Trello.

Configure no ambiente de produção um segredo aleatório com pelo menos 16 caracteres:

```env
CRON_SECRET=um-segredo-longo-e-aleatorio
```

Na Vercel, o segredo é enviado automaticamente no cabeçalho `Authorization`. Outros agendadores podem chamar o mesmo endpoint usando `Authorization: Bearer <CRON_SECRET>`.
