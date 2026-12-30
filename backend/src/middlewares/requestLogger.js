import { env } from '../config/env.js';

export function requestLogger(req, res, next) {
  if (env.nodeEnv === 'test') {
    return next();
  }

  const startedAt = Date.now();

  res.on('finish', () => {
    const log = {
      level: res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Date.now() - startedAt,
    };
    console.log(JSON.stringify(log));
  });

  next();
}
