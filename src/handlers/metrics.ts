import { Request, Response } from 'express'
import { BooksProvider } from '../providers/books.ts'
import { MetricsResponse } from '../models/metrics.ts'
import { buildMetricsResponse } from '../services/metricsService.ts'

interface GetMetricsQuery {
  author?: string
}

const metricsHandler = (metricsProvider: BooksProvider) => {
  const get = async (
    req: Request<{}, MetricsResponse, {}, GetMetricsQuery>,
    res: Response<MetricsResponse>,
  ): Promise<void> => {
    const { author } = req.query
    const books = await metricsProvider.getBooks()
    const body = buildMetricsResponse(books, author)

    res.status(200).json(body)
  }

  return {
    get,
  }
}

export default metricsHandler
