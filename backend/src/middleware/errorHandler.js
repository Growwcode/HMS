function errorHandler(err, req, res, _next) {
  console.error('[API Error]', err.message);

  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: details[0] || 'Validation failed', details });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({ error: `Duplicate value for ${field}` });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid ID format' });
  }

  const status = err.statusCode || 500;
  return res.status(status).json({ error: err.message || 'Internal server error' });
}

module.exports = errorHandler;
