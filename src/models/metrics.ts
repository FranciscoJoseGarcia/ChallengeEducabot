import { Book } from './book.ts'

export type MetricsResponse = {
  mean_units_sold: number
  cheapest_book: Book | null
  books_written_by_author: Book[]
}

export type ApiErrorResponse = {
  error: {
    code: string
    message: string
  }
}
