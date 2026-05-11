# Bookshop API — Métricas de libros

API HTTP en Node.js + TypeScript que expone métricas calculadas a partir de un catálogo de libros
obtenido desde un servicio externo (MockAPI). Resuelve el [challenge técnico de Educabot](docs/original-challenge.md).

## Prerrequisitos

- **Node.js 20+** (se usan `process.env`, `dotenv` y `fetch`/`axios` modernos).
- **npm 10+** (viene con Node 20).
- Acceso a internet para consultar el endpoint público del MockAPI desde el server en runtime.

## Instalación y configuración

```bash
npm install
cp .env.example .env   # en Windows: copy .env.example .env
```

### Variables de entorno

| Variable        | Default                                                                 | Descripción |
|-----------------|-------------------------------------------------------------------------|-------------|
| `BOOKS_API_URL` | `https://6781684b85151f714b0aa5db.mockapi.io/api/v1/books` (fallback)   | URL del MockAPI que provee los libros. |
| `PORT`          | `3000`                                                                  | Puerto donde escucha el server Express. |

El archivo `.env` está ignorado por git; `.env.example` queda versionado como plantilla.

## Scripts

```bash
npm start              # build + arranque del server (npm run build && node dist/index.cjs)
npm test               # ejecuta toda la suite con Vitest
npm run test:watch     # tests en modo watch (útil en desarrollo)
npm run test:coverage  # ejecuta los tests y genera un reporte de cobertura con @vitest/coverage-v8
npm run dev            # server en modo desarrollo con vite-plugin-node
npm run build          # build SSR de producción a dist/index.cjs
```

`npm run test:coverage` genera la carpeta `coverage/` (texto en consola + HTML navegable en
`coverage/index.html` + JSON). La carpeta es regenerable y está incluida en `.gitignore`.

Endpoint principal: **`GET /`** → `MetricsResponse` (ver [Contrato del endpoint](#contrato-del-endpoint)).

## Estructura del proyecto

```
src/
├── index.ts                          # bootstrap Express + dotenv + wiring
├── handlers/
│   └── metrics.ts                    # capa HTTP: parseo de query, status, JSON
├── services/
│   └── metricsService.ts             # capa de dominio: cálculo de métricas (sin Express)
├── repositories/
│   ├── booksProvider.ts              # provider HTTP real (axios) + errores tipados
│   └── mocks/booksProvider.ts        # provider en memoria, útil para tests
├── providers/books.ts                # contrato BooksProvider
└── models/
    ├── book.ts                       # entidad Book
    └── metrics.ts                    # MetricsResponse + ApiErrorResponse
```

Cada `*.test.ts` vive junto al archivo que cubre (`services/metricsService.test.ts`,
`handlers/metrics.test.ts`, `repositories/booksProvider.test.ts`).

## Contrato del endpoint

`GET /` acepta el query opcional `?author=<nombre>` y responde:

- **200** → `MetricsResponse`

  ```json
  {
    "mean_units_sold": 200,
    "cheapest_book": { "id": "2", "name": "...", "author": "...", "unitsSold": 200, "price": 15 },
    "books_written_by_author": [ /* libros del autor solicitado, [] si no hay query */ ]
  }
  ```

- **502** → falla del upstream (red, status no-2xx, body no parseable). `code` ∈
  `BooksProviderNetworkError | BooksProviderHttpError | BooksProviderParseError`.
- **500** → configuración faltante (`BooksProviderConfigError`) o error inesperado.

  Cuerpo de error siempre con la misma forma:

  ```json
  { "error": { "code": "BooksProviderHttpError", "message": "..." } }
  ```

## Cumplimiento del enunciado

- Enunciado original: [`docs/original-challenge.md`](docs/original-challenge.md).
- Registro de conversaciones con IA: [`docs/ai-conversations.md`](docs/ai-conversations.md).
- `npm install` + `npm start`: funcionan sin pasos extra (fallback de URL en `index.ts`).
- `npm test`: 28 tests, todos en verde.
- Cobertura (`npm run test:coverage`): 100% statements / 100% lines en el código de aplicación; las
  ramas no cubiertas son guardas defensivas documentadas.
