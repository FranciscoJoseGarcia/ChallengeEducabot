import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
  type Mock,
} from 'vitest'
import { Request, Response } from 'express'
import metricsHandler from './metrics'
import { BooksProvider } from '../providers/books'
import { Book } from '../models/book'
import { ApiErrorResponse, MetricsResponse } from '../models/metrics'
import {
  BooksProviderConfigError,
  BooksProviderHttpError,
  BooksProviderNetworkError,
  BooksProviderParseError,
} from '../repositories/booksProvider'

type MetricsHandlerResponse = MetricsResponse | ApiErrorResponse
type MetricsRequest = Request<{}, MetricsHandlerResponse, {}, { author?: string }>
type MetricsResponseExpress = Response<MetricsHandlerResponse>

const mockBooks: Book[] = [
  { id: '1', name: 'Book 1', author: 'Author 1', unitsSold: 100, price: 20 },
  { id: '2', name: 'Book 2', author: 'Author 2', unitsSold: 200, price: 15 },
  { id: '3', name: 'Book 3', author: 'Author 1', unitsSold: 300, price: 25 },
]

const buildProvider = (
  impl: () => Promise<Book[]>,
): BooksProvider => ({ getBooks: vi.fn(impl) })

const buildResMocks = () => {
  const jsonMock: Mock = vi.fn()
  const statusMock: Mock = vi.fn().mockReturnThis()
  const res: Partial<MetricsResponseExpress> = {
    status: statusMock as unknown as MetricsResponseExpress['status'],
    json: jsonMock as unknown as MetricsResponseExpress['json'],
  }
  return { res, jsonMock, statusMock }
}

describe('metricsHandler', () => {
  let mockReq: Partial<MetricsRequest>
  let mockRes: Partial<MetricsResponseExpress>
  let jsonMock: Mock
  let statusMock: Mock
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    const r = buildResMocks()
    mockRes = r.res
    jsonMock = r.jsonMock
    statusMock = r.statusMock
    mockReq = { query: {} }
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
  })

  describe('happy path', () => {
    it('returns 200 with the MetricsResponse shape (no author)', async () => {
      const provider = buildProvider(async () => mockBooks)
      const handler = metricsHandler(provider)

      await handler.get(mockReq as MetricsRequest, mockRes as MetricsResponseExpress)

      expect(provider.getBooks).toHaveBeenCalledTimes(1)
      expect(statusMock).toHaveBeenCalledWith(200)
      expect(jsonMock).toHaveBeenCalledWith({
        mean_units_sold: 200,
        cheapest_book: mockBooks[1],
        books_written_by_author: [],
      })
    })

    it('returns 200 filtering by author query', async () => {
      const provider = buildProvider(async () => mockBooks)
      const handler = metricsHandler(provider)
      mockReq.query = { author: 'Author 1' }

      await handler.get(mockReq as MetricsRequest, mockRes as MetricsResponseExpress)

      expect(statusMock).toHaveBeenCalledWith(200)
      expect(jsonMock).toHaveBeenCalledWith({
        mean_units_sold: 200,
        cheapest_book: mockBooks[1],
        books_written_by_author: [mockBooks[0], mockBooks[2]],
      })
    })
  })

  // Error contract:
  //  - Upstream issues (network / non-2xx / parse) → 502 Bad Gateway
  //  - Local config issues                       → 500 Internal Server Error
  //  - Anything unexpected                       → 500 Internal Server Error
  //  - Body shape always: { error: { code, message } }
  describe('error mapping', () => {
    it('returns 502 when the provider has a network failure', async () => {
      const provider = buildProvider(async () => {
        throw new BooksProviderNetworkError('boom')
      })
      const handler = metricsHandler(provider)

      await handler.get(mockReq as MetricsRequest, mockRes as MetricsResponseExpress)

      expect(statusMock).toHaveBeenCalledWith(502)
      expect(jsonMock).toHaveBeenCalledWith({
        error: { code: 'BooksProviderNetworkError', message: 'boom' },
      })
    })

    it('returns 502 when the upstream responds non-2xx', async () => {
      const provider = buildProvider(async () => {
        throw new BooksProviderHttpError(503, 'upstream 503')
      })
      const handler = metricsHandler(provider)

      await handler.get(mockReq as MetricsRequest, mockRes as MetricsResponseExpress)

      expect(statusMock).toHaveBeenCalledWith(502)
      expect(jsonMock).toHaveBeenCalledWith({
        error: { code: 'BooksProviderHttpError', message: 'upstream 503' },
      })
    })

    it('returns 502 when the upstream payload is unparseable', async () => {
      const provider = buildProvider(async () => {
        throw new BooksProviderParseError('bad shape')
      })
      const handler = metricsHandler(provider)

      await handler.get(mockReq as MetricsRequest, mockRes as MetricsResponseExpress)

      expect(statusMock).toHaveBeenCalledWith(502)
      expect(jsonMock).toHaveBeenCalledWith({
        error: { code: 'BooksProviderParseError', message: 'bad shape' },
      })
    })

    it('returns 500 when the provider is misconfigured', async () => {
      const provider = buildProvider(async () => {
        throw new BooksProviderConfigError('missing URL')
      })
      const handler = metricsHandler(provider)

      await handler.get(mockReq as MetricsRequest, mockRes as MetricsResponseExpress)

      expect(statusMock).toHaveBeenCalledWith(500)
      expect(jsonMock).toHaveBeenCalledWith({
        error: { code: 'BooksProviderConfigError', message: 'missing URL' },
      })
    })

    it('returns 500 for unknown errors with a generic body', async () => {
      const provider = buildProvider(async () => {
        throw new Error('something else')
      })
      const handler = metricsHandler(provider)

      await handler.get(mockReq as MetricsRequest, mockRes as MetricsResponseExpress)

      expect(statusMock).toHaveBeenCalledWith(500)
      expect(jsonMock).toHaveBeenCalledWith({
        error: { code: 'InternalServerError', message: 'Unexpected error' },
      })
    })
  })
})
