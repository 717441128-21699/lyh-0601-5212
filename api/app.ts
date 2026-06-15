/**
 * This is a API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import dashboardRoutes from './routes/dashboard.js'
import linesRoutes from './routes/lines.js'
import alertsRoutes from './routes/alerts.js'
import inspectionRoutes from './routes/inspection.js'
import reportsRoutes from './routes/reports.js'
import adminRoutes from './routes/admin.js'
import {
  errorHandler,
  notFoundHandler,
} from './middleware/errorHandler.js'

// for esm mode
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// load env
dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

/**
 * API Routes
 */
app.use('/api/auth', authRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/lines', linesRoutes)
app.use('/api/alerts', alertsRoutes)
app.use('/api/inspection', inspectionRoutes)
app.use('/api/reports', reportsRoutes)
app.use('/api/admin', adminRoutes)

/**
 * health check
 */
app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      code: 0,
      data: {
        status: 'running',
        timestamp: new Date().toISOString(),
      },
      message: 'ok',
    })
  },
)

/**
 * 404 handler
 */
app.use(notFoundHandler)

/**
 * error handler middleware
 */
app.use(errorHandler)

export default app
