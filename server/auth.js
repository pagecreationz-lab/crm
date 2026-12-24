import jwt from 'jsonwebtoken';

const cookieName = 'ease_home_session';
const secret = () => process.env.JWT_SECRET || 'development-only-change-me';

export function issueSession(response, user) {
  const token = jwt.sign({ sub: String(user.id), organizationId: String(user.organization_id), role: user.role }, secret(), { expiresIn: '8h' });
  response.cookie(cookieName, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL), maxAge: 8 * 60 * 60 * 1000 });
}

export function clearSession(response) {
  response.clearCookie(cookieName);
}

export function readSession(request) {
  const token = request.cookies[cookieName];
  return token ? jwt.verify(token, secret()) : null;
}

export function requireAuth(request, response, next) {
  const token = request.cookies[cookieName];
  if (!token) return response.status(401).json({ error: 'Authentication required' });
  try {
    request.user = readSession(request);
    next();
  } catch {
    response.status(401).json({ error: 'Session expired' });
  }
}

export function requireRole(...roles) {
  return (request, response, next) => roles.includes(request.user.role) ? next() : response.status(403).json({ error: 'Insufficient permission' });
}
