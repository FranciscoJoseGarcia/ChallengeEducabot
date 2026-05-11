import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import axios from 'axios'
import booksProvider, {
  BooksProviderConfigError,
  BooksProviderHttpError,
  BooksProviderNetworkError,
  BooksProviderParseError,
} from './booksProvider'

vi.mock('axios')

const mockedAxiosGet = vi.mocked(axios.get)

const TEST_URL = 'https://example.test/books'

describe('booksProvider (HTTP)', () => {
  beforeEach(() => {
    mockedAxiosGet.mockReset()
  })

  afterEach(() => {
    delete process.env.BOOKS_API_URL
  })

  describe('configuration', () => {
    it('throws BooksProviderConfigError when URL is missing', () => {
      delete process.env.BOOKS_API_URL
      expect(() => booksProvider()).toThrow(BooksProviderConfigError)
    })

    it('uses BOOKS_API_URL from env when no explicit URL is given', async () => {
      process.env.BOOKS_API_URL = TEST_URL
      mockedAxiosGet.mockResolvedValueOnce({ status: 200, data: [] })

      const provider = booksProvider()
      await provider.getBooks()

      expect(mockedAxiosGet).toHaveBeenCalledWith(TEST_URL, expect.any(Object))
    })

    it('prefers the explicit URL over the env var', async () => {
      process.env.BOOKS_API_URL = 'https://env.example/books'
      mockedAxiosGet.mockResolvedValueOnce({ status: 200, data: [] })

      const provider = booksProvider(TEST_URL)
      await provider.getBooks()

      expect(mockedAxiosGet).toHaveBeenCalledWith(TEST_URL, expect.any(Object))
    })
  })

  describe('getBooks - happy path', () => {
    it('maps units_sold to unitsSold and stringifies id', async () => {
      const apiPayload = [
        {
          id: 6,
          name: 'The Hobbit',
          author: 'J.R.R. Tolkien',
          units_sold: 140000000,
          price: 25,
        },
      ]
      mockedAxiosGet.mockResolvedValueOnce({ status: 200, data: apiPayload })

      const result = await booksProvider(TEST_URL).getBooks()

      expect(result).toEqual([
        {
          id: '6',
          name: 'The Hobbit',
          author: 'J.R.R. Tolkien',
          unitsSold: 140000000,
          price: 25,
        },
      ])
    })

    it('returns empty array when API returns []', async () => {
      mockedAxiosGet.mockResolvedValueOnce({ status: 200, data: [] })
      const result = await booksProvider(TEST_URL).getBooks()
      expect(result).toEqual([])
    })
  })

  describe('getBooks - errors', () => {
    it('throws BooksProviderNetworkError on axios rejection', async () => {
      mockedAxiosGet.mockRejectedValueOnce(new Error('ECONNREFUSED'))

      await expect(booksProvider(TEST_URL).getBooks()).rejects.toBeInstanceOf(
        BooksProviderNetworkError,
      )
    })

    it('throws BooksProviderHttpError on non-2xx status, preserving status', async () => {
      mockedAxiosGet.mockResolvedValueOnce({ status: 503, data: 'oops' })

      try {
        await booksProvider(TEST_URL).getBooks()
        throw new Error('expected to throw')
      } catch (error) {
        expect(error).toBeInstanceOf(BooksProviderHttpError)
        expect((error as BooksProviderHttpError).status).toBe(503)
      }
    })

    it('throws BooksProviderParseError when body is not an array', async () => {
      mockedAxiosGet.mockResolvedValueOnce({ status: 200, data: { foo: 'bar' } })

      await expect(booksProvider(TEST_URL).getBooks()).rejects.toBeInstanceOf(
        BooksProviderParseError,
      )
    })

    it('throws BooksProviderParseError when an item has invalid shape', async () => {
      mockedAxiosGet.mockResolvedValueOnce({
        status: 200,
        data: [{ id: 1, name: 'A', author: 'B', units_sold: 'oops', price: 1 }],
      })

      await expect(booksProvider(TEST_URL).getBooks()).rejects.toBeInstanceOf(
        BooksProviderParseError,
      )
    })
  })
})
