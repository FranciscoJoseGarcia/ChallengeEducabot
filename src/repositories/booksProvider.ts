import axios from 'axios'
import { Book } from '../models/book.ts'
import { BooksProvider } from '../providers/books.ts'

export class BooksProviderConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BooksProviderConfigError'
  }
}

export class BooksProviderError extends Error {
  public readonly cause?: unknown
  constructor(message: string, cause?: unknown) {
    super(message)
    this.name = 'BooksProviderError'
    this.cause = cause
  }
}

export class BooksProviderNetworkError extends BooksProviderError {
  constructor(message: string, cause?: unknown) {
    super(message, cause)
    this.name = 'BooksProviderNetworkError'
  }
}

export class BooksProviderHttpError extends BooksProviderError {
  public readonly status: number
  constructor(status: number, message: string, cause?: unknown) {
    super(message, cause)
    this.name = 'BooksProviderHttpError'
    this.status = status
  }
}

export class BooksProviderParseError extends BooksProviderError {
  constructor(message: string, cause?: unknown) {
    super(message, cause)
    this.name = 'BooksProviderParseError'
  }
}

type RawBook = {
  id: string | number
  name: string
  author: string
  units_sold: number
  price: number
}

const isRawBook = (value: unknown): value is RawBook => {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    (typeof v.id === 'string' || typeof v.id === 'number') &&
    typeof v.name === 'string' &&
    typeof v.author === 'string' &&
    typeof v.units_sold === 'number' &&
    typeof v.price === 'number'
  )
}

const parseBooks = (payload: unknown): Book[] => {
  if (!Array.isArray(payload)) {
    throw new BooksProviderParseError('Books API response body is not an array')
  }
  return payload.map((item, index) => {
    if (!isRawBook(item)) {
      throw new BooksProviderParseError(
        `Books API response item at index ${index} has invalid shape`
      )
    }
    return {
      id: String(item.id),
      name: item.name,
      author: item.author,
      unitsSold: item.units_sold,
      price: item.price,
    }
  })
}

const resolveUrl = (explicitUrl?: string): string => {
  const url = explicitUrl ?? process.env.BOOKS_API_URL
  if (!url) {
    throw new BooksProviderConfigError(
      'BOOKS_API_URL is not defined. Set it in your .env file.'
    )
  }
  return url
}

const booksProvider = (explicitUrl?: string): BooksProvider => {
  const url = resolveUrl(explicitUrl)

  const getBooks = async (): Promise<Book[]> => {
    let response
    try {
      response = await axios.get(url, {
        validateStatus: () => true,
        responseType: 'json',
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'unknown error'
      throw new BooksProviderNetworkError(
        `Books API request failed: ${message}`,
        error
      )
    }

    if (response.status < 200 || response.status >= 300) {
      throw new BooksProviderHttpError(
        response.status,
        `Books API responded with status ${response.status}`
      )
    }

    return parseBooks(response.data)
  }

  return { getBooks }
}

export default booksProvider
