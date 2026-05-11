# Challenge Técnico Node.js - Educabot
¡Bienvenido a este coding challenge de Node! Recomendamos leer este archivo completo antes de empezar.

## Condiciones
- El tiempo de resolución es de 2 horas.
- Podés usar cualquier IDE (cursor, windsurf, VS Code, etc).
- Podés modificar cualquier archivo dentro del proyecto.
- Podés ayudarte con cualquier recurso externo (google, código propio, AI, etc).
- La aplicación debe poder ejecutarse con `npm install` y `npm start`.
- Los tests deben poder ejecutarse con `npm test` y pasar todos.
- Todas las conversaciones con la IA deben ser documentadas en este repositorio o en un link aparte.

## Consejos
- No sobrepensar las soluciones, el challenge es simple a propósito.
- Priorizar la calidad del código y las buenas prácticas.
- Un buen uso de IA es algo que se ve con buenos ojos.

## Instrucciones
En este proyecto encontrarás una pequeña API perfectamente funcional, pero con algunos problemas de arquitectura y pocas
buenas prácticas. Pensando en que este proyecto crezca a futuro, tu misión es mejorar la calidad del código y la
estructura del proyecto mediante los siguientes objetivos.

1. Implementá un **BooksProvider** que obtenga información de libros desde un servicio externo. Debe realizar la solicitud HTTP, procesar la respuesta y manejar correctamente los posibles errores. Luego, integrá esta implementación en el flujo principal del programa. Los datos están disponibles en: https://6781684b85151f714b0aa5db.mockapi.io/api/v1/books.

2. Separá la lógica de negocio de la lógica de presentación, aplicando principios de separación por capas. Hoy ambas están mezcladas dentro del archivo `src/handlers/metrics.ts`, y el objetivo es desacoplarlas.

3. Reemplazá los usos de `any` por tipos más precisos y apropiados. Entre ellos, asegurate de definir el tipo `MetricsResponse`, que corresponde a la respuesta del handler.

4. Garantizá una buena cobertura de tests. Actualizá las pruebas existentes para reflejar los cambios en la lógica de negocio e incorporá nuevos casos que validen el manejo de errores. Alcanzá la mayor cobertura posible.


## Arquitectura

El proyecto está organizado por capas; cada archivo tiene una responsabilidad única:

- **Capa HTTP / presentación** (Express):
  - `src/index.ts` — bootstrap del server, carga `.env`, cablea provider + handler en la ruta `GET /`.
  - `src/handlers/metrics.ts` — handler HTTP: lee query, llama al provider, invoca el servicio de dominio, mapea errores conocidos a códigos de estado y serializa el JSON. No tiene lógica de negocio.

- **Capa de dominio** (sin Express, puro TS):
  - `src/services/metricsService.ts` — `getMeanUnitsSold`, `getCheapestBook`, `getBooksWrittenByAuthor` y `buildMetricsResponse`.
  - `src/models/book.ts` — entidad de dominio `Book`.
  - `src/models/metrics.ts` — `MetricsResponse` (contrato JSON del endpoint) y `ApiErrorResponse` (cuerpo de error).

- **Capa de acceso a datos** (integración externa):
  - `src/providers/books.ts` — contrato `BooksProvider` que consume el handler.
  - `src/repositories/booksProvider.ts` — implementación real con `axios`, validación de shape y errores tipados (`BooksProviderNetworkError`, `BooksProviderHttpError`, `BooksProviderParseError`, `BooksProviderConfigError`).
  - `src/repositories/mocks/booksProvider.ts` — provider en memoria para uso en tests/desarrollo.

### Contrato de respuesta y errores del endpoint `GET /`

- **200** → `MetricsResponse`
  ```json
  { "mean_units_sold": 0, "cheapest_book": { ... } | null, "books_written_by_author": [ ... ] }
  ```
- **502** → fallas del upstream (red, status no-2xx, body no parseable). `code` ∈ `BooksProviderNetworkError | BooksProviderHttpError | BooksProviderParseError`.
- **500** → configuración faltante (`BooksProviderConfigError`) o error inesperado.

  Cuerpo de error:
  ```json
  { "error": { "code": "BooksProviderHttpError", "message": "..." } }
  ```

### Configuración

`BOOKS_API_URL` se lee desde `.env` (ver `.env.example`). En `index.ts` hay un fallback al endpoint público del MockAPI para que `npm start` funcione sin configuración previa.
