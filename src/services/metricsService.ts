import { Book } from '../models/book.ts'
import { MetricsResponse } from '../models/metrics.ts'

export const getMeanUnitsSold = (books: Book[]): number => {
  if (books.length === 0) return 0
  const totalUnitsSold = books.reduce((sum, book) => sum + book.unitsSold, 0)
  return totalUnitsSold / books.length
}

export const getCheapestBook = (books: Book[]): Book | null => {
  if (books.length === 0) return null
  return books.reduce((cheapest, book) => {
    return book.price < cheapest.price ? book : cheapest
  }, books[0])
}

export const getBooksWrittenByAuthor = (books: Book[], author: string): Book[] => {
  return books.filter(book => book.author.toLowerCase() === author.toLowerCase())
}

export const buildMetricsResponse = (books: Book[], author?: string): MetricsResponse => {
  const meanUnitsSold = getMeanUnitsSold(books)
  const cheapestBook = getCheapestBook(books)
  const booksWrittenByAuthor = author ? getBooksWrittenByAuthor(books, author) : []

  return {
    mean_units_sold: meanUnitsSold,
    cheapest_book: cheapestBook,
    books_written_by_author: booksWrittenByAuthor,
  }
}
