import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import BooksProvider from './repositories/booksProvider.ts'
import MetricsHandler from './handlers/metrics.ts'

const app = express()
const PORT = process.env.PORT || 3000
const booksUrl = process.env.BOOKS_API_URL ?? 'https://6781684b85151f714b0aa5db.mockapi.io/api/v1/books'

app.use(express.json())
app.use(cors())

const booksProvider = BooksProvider(booksUrl)
const metricsHandler = MetricsHandler(booksProvider)
app.get('/', metricsHandler.get)

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})

export { app }
