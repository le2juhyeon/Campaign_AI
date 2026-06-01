# Workspace

## Overview

Campaign AI - 디지털 마케팅 캠페인용 AI 기반 WBS 생성 및 QA 분석 웹 애플리케이션.
pnpm workspace monorepo using TypeScript.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: Replit AI Integrations (OpenAI GPT-5.2) via `@workspace/integrations-openai-ai-server`
- **Frontend**: React + Vite + Tailwind CSS + framer-motion + lucide-react

## Features

1. **QA 분석 (Landing Page QA Analysis)**
   - URL 입력 + 컨텍스트 + 체크항목 선택
   - AI가 전문 QA 리포트 생성 (score, pass/fail/warn/info 항목)
   - 결과 복사, 히스토리 저장

2. **WBS 생성 (Campaign WBS Generator)**
   - 템플릿 선택 (신제품 런칭, 프로모션/할인, 브랜드 캠페인 등)
   - 캠페인 정보 입력 → AI가 WBS 생성
   - 테이블 뷰 + 간트차트 뷰 전환
   - CSV 복사, 히스토리 저장

3. **히스토리 (History Panel)**
   - QA/WBS 작업 히스토리 보관 및 재조회
   - 개별 삭제 가능

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server
│   └── campaign-ai/        # React + Vite frontend
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   │   └── src/schema/
│   │       ├── qa_history.ts   # QA analysis history table
│   │       └── wbs_history.ts  # WBS generation history table
│   └── integrations-openai-ai-server/  # OpenAI client (Replit AI Integrations)
├── scripts/
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## API Routes

- `GET /api/healthz` - Health check
- `POST /api/ai/qa-analyze` - AI QA analysis
- `POST /api/ai/wbs-generate` - AI WBS generation
- `GET /api/history/qa` - List QA history
- `GET /api/history/wbs` - List WBS history
- `GET /api/history/qa/:id/result` - Get QA result by id
- `GET /api/history/wbs/:id/result` - Get WBS result by id
- `DELETE /api/history/qa/:id` - Delete QA history item
- `DELETE /api/history/wbs/:id` - Delete WBS history item

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

## Environment Variables

- `DATABASE_URL` — PostgreSQL connection string (auto-provisioned by Replit)
- `AI_INTEGRATIONS_OPENAI_BASE_URL` — Replit AI Integrations proxy URL (auto-set)
- `AI_INTEGRATIONS_OPENAI_API_KEY` — Replit AI Integrations API key (auto-set)
- `PORT` — Service port (auto-assigned per artifact)

## Commands

- `pnpm run typecheck` — Full typecheck
- `pnpm --filter @workspace/api-spec run codegen` — Regenerate API client from OpenAPI spec
- `pnpm --filter @workspace/db run push` — Push DB schema changes
- `pnpm --filter @workspace/api-server run dev` — Run API server
- `pnpm --filter @workspace/campaign-ai run dev` — Run frontend dev server
