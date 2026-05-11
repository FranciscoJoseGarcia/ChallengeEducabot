import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest'
import metricsHandler from './metrics'
import { Request, Response } from 'express'
import { BooksProvider } from '../providers/books'
import { Book } from '../models/book'
import { MetricsResponse } from '../models/metrics'

type MetricsRequest = Request<{}, MetricsResponse, {}, { author?: string }>
type MetricsResponseExpress = Response<MetricsResponse>

describe('metricsHandler', () => {
  const mockBooks: Book[] = [
    { id: '1', name: 'Book 1', author: 'Author 1', unitsSold: 100, price: 20 },
    { id: '2', name: 'Book 2', author: 'Author 2', unitsSold: 200, price: 15 },
    { id: '3', name: 'Book 3', author: 'Author 1', unitsSold: 300, price: 25 }
  ]

  const mockBooksProvider: BooksProvider = {
    getBooks: vi.fn().mockResolvedValue(mockBooks)
  }

  const handler = metricsHandler(mockBooksProvider)

  let mockReq: Partial<MetricsRequest>
  let mockRes: Partial<MetricsResponseExpress>
  let jsonMock: Mock
  let statusMock: Mock

  beforeEach(() => {
    jsonMock = vi.fn()
    statusMock = vi.fn().mockReturnThis()
    mockRes = {
      status: statusMock as unknown as MetricsResponseExpress['status'],
      json: jsonMock as unknown as MetricsResponseExpress['json'],
    }
    mockReq = {
      query: {},
    }
  })

  describe('get', () => {
    it('should return metrics with empty author query', async () => {
      await handler.get(
        mockReq as MetricsRequest,
        mockRes as MetricsResponseExpress,
      )

      expect(mockBooksProvider.getBooks).toHaveBeenCalled()
      expect(statusMock).toHaveBeenCalledWith(200)
      expect(jsonMock).toHaveBeenCalledWith({
        mean_units_sold: 200,
        cheapest_book: mockBooks[1],
        books_written_by_author: []
      })
    })

    it('should return metrics with author query', async () => {
      mockReq.query = { author: 'Author 1' }

      await handler.get(
        mockReq as MetricsRequest,
        mockRes as MetricsResponseExpress,
      )

      expect(mockBooksProvider.getBooks).toHaveBeenCalled()
      expect(statusMock).toHaveBeenCalledWith(200)
      expect(jsonMock).toHaveBeenCalledWith({
        mean_units_sold: 200,
        cheapest_book: mockBooks[1],
        books_written_by_author: [
          mockBooks[0],
          mockBooks[2]
        ]
      })
    })
  })
})
