import { describe, it, expect } from 'vitest'
import { Book } from '../models/book'
import {
  buildMetricsResponse,
  getBooksWrittenByAuthor,
  getCheapestBook,
  getMeanUnitsSold,
} from './metricsService'

const books: Book[] = [
  { id: '1', name: 'A', author: 'Author 1', unitsSold: 100, price: 20 },
  { id: '2', name: 'B', author: 'Author 2', unitsSold: 200, price: 15 },
  { id: '3', name: 'C', author: 'Author 1', unitsSold: 300, price: 25 },
]

describe('metricsService', () => {
  describe('getMeanUnitsSold', () => {
    it('returns 0 for empty list', () => {
      expect(getMeanUnitsSold([])).toBe(0)
    })

    it('returns the arithmetic mean of unitsSold', () => {
      expect(getMeanUnitsSold(books)).toBe(200)
    })

    it('works with a single book', () => {
      expect(getMeanUnitsSold([books[0]])).toBe(100)
    })
  })

  describe('getCheapestBook', () => {
    it('returns null for empty list', () => {
      expect(getCheapestBook([])).toBeNull()
    })

    it('returns the book with the lowest price', () => {
      expect(getCheapestBook(books)).toEqual(books[1])
    })

    it('returns the first book in case of a price tie', () => {
      const tied: Book[] = [
        { id: '1', name: 'A', author: 'X', unitsSold: 1, price: 10 },
        { id: '2', name: 'B', author: 'Y', unitsSold: 2, price: 10 },
      ]
      expect(getCheapestBook(tied)).toEqual(tied[0])
    })
  })

  describe('getBooksWrittenByAuthor', () => {
    it('filters by author, case-insensitive', () => {
      expect(getBooksWrittenByAuthor(books, 'author 1')).toEqual([
        books[0],
        books[2],
      ])
    })

    it('returns empty array when no matches', () => {
      expect(getBooksWrittenByAuthor(books, 'Unknown')).toEqual([])
    })

    it('returns empty array when input is empty', () => {
      expect(getBooksWrittenByAuthor([], 'Author 1')).toEqual([])
    })
  })

  describe('buildMetricsResponse', () => {
    it('omits books_written_by_author when author is not provided', () => {
      expect(buildMetricsResponse(books)).toEqual({
        mean_units_sold: 200,
        cheapest_book: books[1],
        books_written_by_author: [],
      })
    })

    it('includes books_written_by_author when author is provided', () => {
      expect(buildMetricsResponse(books, 'Author 1')).toEqual({
        mean_units_sold: 200,
        cheapest_book: books[1],
        books_written_by_author: [books[0], books[2]],
      })
    })

    it('handles empty input gracefully', () => {
      expect(buildMetricsResponse([], 'Author 1')).toEqual({
        mean_units_sold: 0,
        cheapest_book: null,
        books_written_by_author: [],
      })
    })
  })
})
