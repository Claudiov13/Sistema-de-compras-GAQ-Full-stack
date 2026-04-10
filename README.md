# GAQ Demandas

Aplicacao web para gestao de requisicoes de contratacao publica, com frontend em Next.js, backend via Route Handlers, banco em Supabase/PostgreSQL, fluxo parametrico e painel administrativo sem codigo.

## Escopo entregue

- cadastro e acompanhamento de requisicoes
- wizard de nova requisicao com calculo de modalidade em tempo real
- roteamento de aprovacao orientado a dados
- snapshots de configuracao, fluxo e documentos no envio
- logs de auditoria e historico de aprovacoes
- painel admin para regras, campos, roteamento, mapeamentos e configuracoes globais
- configuracao de abertura SD e fechamento SD editavel pelo admin
- estrutura preparada para deploy na Vercel

## Arquitetura

- frontend: Next.js 16 + React 19
- backend: Route Handlers em `src/app/api`
- banco: Supabase PostgreSQL
- auth: Supabase Auth
- deploy: Vercel

## Estrutura principal

```text
src/
  app/
    (auth)/
      admin/
      aprovacoes/
      dashboard/
      requisicoes/
    api/
      aprovacoes/
      requisicoes/
  components/
  lib/
supabase/
  migrations/
```

## Migrations do banco

As migrations do schema estao em:

- `supabase/migrations/001_initial_schema.sql`
- `supabase/migrations/002_admin_driven_workflow.sql`

Elas criam:

- enums de papel, status e aprovacao
- tabelas centrais de requisicoes, aprovacoes, documentos e auditoria
- tabelas de configuracao admin-driven:
  - `configuracoes_sistema`
  - `campos_requisicao_admin`
  - `fluxos_aprovacao`
  - `etapas_fluxo`
  - `mapeamentos_colunas_externas`
  - `snapshot_fluxo_etapas`

## Configuracoes SD e Excel

O ponto pedido para SD ficou assim:

- `configuracoes_sistema.abertura_sd_padrao`
- `configuracoes_sistema.fechamento_sd_padrao`

Esses valores sao lidos automaticamente no wizard de nova requisicao e aplicados em novos processos quando o usuario nao informar datas diferentes.

O admin consegue editar isso pela tela:

- `/admin/configuracoes`

O mapeamento entre colunas de Excel e campos do schema PostgreSQL fica em:

- `/admin/mapeamentos`

Os campos do formulario e suas colunas de destino ficam em:

- `/admin/campos`

## Setup local

1. Instale as dependencias:

```bash
npm install
```

2. Crie o arquivo `.env.local` com base em `.env.local.example`.

3. Rode as migrations no seu projeto Supabase.

Opcoes comuns:

- via Supabase CLI
- via SQL Editor do painel Supabase

4. Inicie a aplicacao:

```bash
npm run dev
```

5. Acesse:

```text
http://localhost:3000
```

## Variaveis de ambiente

Use estas variaveis localmente e na Vercel:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Observacao:

- o projeto usa placeholders apenas para permitir `next build` sem travar em ambiente sem `.env`
- em execucao real, configure as chaves corretas no ambiente

## Deploy na Vercel

1. Importe o repositorio na Vercel.
2. Defina as 3 variaveis de ambiente do Supabase.
3. Mantenha o framework como `Next.js`.
4. Faça o deploy.

O arquivo `vercel.json` ja define:

- framework `nextjs`
- regiao `gru1`
- `Cache-Control: no-store` nas rotas `/api/*`

## Fluxo administrativo sem codigo

O admin consegue alterar sem editar codigo:

- regras de modalidade
- regras de documentos
- perguntas de classificacao
- campos do formulario
- datas SD e configuracoes globais
- fluxos e etapas de aprovacao
- mapeamentos de colunas de Excel

## Validacao executada

Comandos rodados com sucesso neste estado:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Observacoes operacionais

- o shell autenticado foi ajustado para desktop e mobile
- o layout usa paleta quente inspirada nas referencias visuais recebidas
- a pagina `/admin/configuracoes` centraliza as datas SD e parametros padrao
- a aplicacao permanece dependente de dados corretos no Supabase para auth, usuarios e regras
