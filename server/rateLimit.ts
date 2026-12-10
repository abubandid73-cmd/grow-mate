import { NextFunction, Request, Response } from 'express';

/**
 * Small in-memory fixed-window limiter, keyed by client IP. One server instance only
 * (Render free plan); swap for a shared store if the API is ever scaled out.
 */
export function rateLimit({ windowMs, max, name }: { windowMs: number; max: number; name: string }) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (now > entry.resetAt) hits.delete(key);
    }
  }, windowMs).unref();

  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({
        error: 'RATE_LIMITED',
        limiter: name,
        message: "Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring.",
      });
    }
    next();
  };
}
