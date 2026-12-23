// Helpers compartidos por las funciones serverless de /api.

export function json(res, status, body, headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
  res.end(JSON.stringify(body));
}

export function methodNotAllowed(res, allowed) {
  json(res, 405, { ok: false, error: 'Método no permitido.' }, { Allow: allowed.join(', ') });
}
