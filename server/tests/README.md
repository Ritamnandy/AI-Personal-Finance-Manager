# Server tests

The server uses TypeScript, ESM, Express 5, Zod, and Bun. Tests use Bun's built-in runner; no network services or database are needed.

## Layout and naming

- `tests/unit/*.test.ts` covers deterministic functions and schemas in isolation.
- `tests/integration/*.test.ts` exercises middleware together with the real validation schemas.
- Name test files after the module or behavior they cover, ending in `.test.ts`.

## Run locally

From `server/`:

```sh
bun install
bun run test
bun run test:coverage
bun run build
```

`test:coverage` asks Bun to enforce an 80% coverage threshold. Add tests for new behavior beside the corresponding module; keep external services stubbed or out of unit tests.

## Coverage priorities and safeguards

Prioritize validation boundaries, authentication and authorization decisions, error mapping, and repository interactions. Keep tests independent of wall-clock time, random values, and shared state. These validation tests also check that unknown privilege fields are rejected, supporting protection against mass-assignment bugs. When UI tests are added in the client project, include keyboard and accessible-name checks there; this server has no UI layer.
