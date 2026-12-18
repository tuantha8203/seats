# Seats — web

React + TypeScript + Vite frontend for Seats. See the [root README](../README.md) for what the app does and how to run
the database and API.

```bash
npm ci
npm run dev      # UI on :5173, /api is proxied to :3000
npm run lint     # Oxlint, then ESLint (type-aware)
npm run format   # format with Prettier (format:check only verifies)
npm run build    # type-check, then build to dist/
```

`typescript` in `package.json` is an alias for TypeScript 6, because typescript-eslint does not support TypeScript 7.0
yet. `tsc`, and so the build, comes from `typescript-7`. Once typescript-eslint supports TypeScript 7, go back to a
single `typescript` dependency.

## Structure

```
src/
├── main.tsx       # mounts the app
├── App.tsx        # nav bar and routes
├── api/           # fetch wrapper, response types, one function per endpoint
├── components/    # UI used by more than one page
├── pages/         # one component per route
├── styles/        # tokens, base, layout, components
└── utils/
```

- A component used by a single page lives next to that page (see `pages/EventPage/`). Move it to `components/` once a
  second page needs it.
- Style with classes and design tokens. Inline `style` is only for values computed at runtime, like the seat meter width.
- The visual language is documented in [`docs/DESIGN_SYSTEM.md`](../docs/DESIGN_SYSTEM.md). Update it when a token or
  shared class changes.
