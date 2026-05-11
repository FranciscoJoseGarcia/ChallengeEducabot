import { Request, Response } from 'express'
import { BooksProvider } from '../providers/books.ts'
import { ApiErrorResponse, MetricsResponse } from '../models/metrics.ts'
import { buildMetricsResponse } from '../services/metricsService.ts'
import {
  BooksProviderConfigError,
  BooksProviderHttpError,
  BooksProviderNetworkError,
  BooksProviderParseError,
} from '../repositories/booksProvider.ts'

interface GetMetricsQuery {
  author?: string
}

type MetricsHandlerResponse = MetricsResponse | ApiErrorResponse

const mapError = (
  error: unknown,
): { status: number; body: ApiErrorResponse } => {
  if (
    error instanceof BooksProviderNetworkError ||
    error instanceof BooksProviderHttpError ||
    error instanceof BooksProviderParseError
  ) {
    return {
      status: 502,
      body: {
        error: {
          code: error.name,
          message: error.message,
        },
      },
    }
  }

  if (error instanceof BooksProviderConfigError) {
    return {
      status: 500,
      body: {
        error: {
          code: error.name,
          message: error.message,
        },
      },
    }
  }

  return {
    status: 500,
    body: {
      error: {
        code: 'InternalServerError',
        message: 'Unexpected error',
      },
    },
  }
}

const metricsHandler = (metricsProvider: BooksProvider) => {
  const get = async (
    req: Request<{}, MetricsHandlerResponse, {}, GetMetricsQuery>,
    res: Response<MetricsHandlerResponse>,
  ): Promise<void> => {
    try {
      const { author } = req.query
      const books = await metricsProvider.getBooks()
      const body = buildMetricsResponse(books, author)
      res.status(200).json(body)
    } catch (error) {
      console.error('[metricsHandler] error', error)
      const { status, body } = mapError(error)
      res.status(status).json(body)
    }
  }

  return {
    get,
  }
}

export default metricsHandler
