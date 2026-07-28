/**
 * middleware/errorHandler.js
 */
export function errorHandler(err, req, res, next) {
  console.error(`[${new Date().toISOString()}] ERROR`, err)

  const status  = err.status || err.statusCode || 500
  const message = err.message || 'Internal server error'

  res.status(status).json({
    error:  message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  })
}

export function notFound(req, res) {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` })
}
