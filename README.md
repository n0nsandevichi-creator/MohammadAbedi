# deepseekcode

Offline-first accounting app for bakery MVP.

## Status

- Phase 0: Documentation — DONE
- Phase 1: Project skeleton & tooling — DONE
- Phase 2: Core base contracts — DONE
- Phase 3: Storage — DONE

## Architecture

See docs/ARCHITECTURE.md — version 4.3.2 (locked).

## Roadmap

See docs/ROADMAP_MVP_1.0.md.

## Project tree

See docs/PROJECT_TREE.md.

## Development

### Prerequisites

- Node.js >= 20
- npm >= 10

### Setup

    npm install

### Scripts

| Command | Description |
|---|---|
| npm run dev | Start Vite dev server |
| npm run build | Build for production |
| npm run preview | Preview production build |
| npm run test | Run unit tests (Vitest) |
| npm run test:watch | Run tests in watch mode |
| npm run lint | Run ESLint |
| npm run lint:fix | Run ESLint with autofix |

## Storage layer (Phase 3)

- `src/core/storage/key_codec.js` — composite key encoding/decoding
- `src/core/storage/schema.js` — object store definitions
- `src/core/storage/storage.js` — Storage interface + context validation
- `src/core/storage/adapters/memory.js` — in-memory adapter (tests)
- `src/core/storage/adapters/indexeddb.js` — IndexedDB adapter (browser)

## License

Private — all rights reserved.