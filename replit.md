# Quiz Practice App (Ứng dụng luyện thi)

A Vietnamese-language multiple-choice quiz practice app with subject management, chapters, history tracking, bookmarks, and quick practice mode.

## Run & Operate

- `pnpm --filter @workspace/quiz-app run dev` — run the quiz frontend (port assigned via workflow)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Wouter routing, shadcn/ui, Tailwind CSS, framer-motion
- State: localStorage only — no backend, no database
- Icons: lucide-react
- Build: Vite (static)

## Where things live

- `artifacts/quiz-app/src/` — quiz frontend
- `artifacts/quiz-app/src/lib/storage.ts` — all localStorage read/write helpers
- `artifacts/quiz-app/src/lib/quiz-params.ts` — module-level quiz param storage
- `artifacts/quiz-app/src/contexts/ThemeContext.tsx` — dark mode provider
- `artifacts/quiz-app/src/pages/` — all page components

## Architecture decisions

- **No backend** — all data stored in localStorage (subjects, questions, chapters, history, bookmarks)
- **quiz-params.ts module variable** — quiz params (chapterId, count) passed via module-level state, NOT history.state (which gets overwritten by wouter's pushState)
- **Dark mode default** — app defaults to dark mode on first visit, persisted to localStorage
- **Answer shuffling** — both question order and A/B/C/D options are shuffled per quiz session; scoring tracks by content not position

## Product

- Home page with subject cards
- Settings page (manage subjects, danger zone)
- Question management page (manual add, JSON import/export, chapters)
- Chapter selection → question count dialog → quiz
- Quiz page with shuffled questions and answers, back button, bookmarks
- Results page with score, explanations, quick practice link
- History page with per-subject stats and progress bars
- Quick practice (Học nhanh) for wrong answers
- Bookmarks page

## User preferences

- Vietnamese interface throughout
- No emojis in UI (use lucide-react icons)
- Dark mode as default

## Gotchas

- Do NOT use history.state to pass quiz params — wouter overwrites it. Use quiz-params.ts module variable.
- All localStorage keys prefixed with `quiz_` 
- JSON import format: `[{ question, A, B, C, D, correctAnswer, explanation }]`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
