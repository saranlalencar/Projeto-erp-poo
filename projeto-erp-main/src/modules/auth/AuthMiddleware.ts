import { Request, Response, NextFunction } from 'express';
import { createPublicKey } from 'crypto';
import jwt, { JwtPayload } from 'jsonwebtoken';
import prisma from '../../config/database';
import { supabaseAdmin } from '../../config/supabase';

export interface AuthRequest extends Request {
  user?: { id: string; email: string; role: string };
}

interface SupabaseTokenPayload extends JwtPayload {
  email?: string;
  user_metadata?: { role?: string; name?: string; [key: string]: unknown };
}

// JWKS cache: kid → PEM, refreshed every hour
const jwksCache: Record<string, string> = {};
let jwksFetchedAt = 0;

async function getJwksPublicKey(kid: string): Promise<string | null> {
  const age = Date.now() - jwksFetchedAt;
  if (!jwksCache[kid] || age > 3_600_000) {
    try {
      const res = await fetch(
        `${process.env.SUPABASE_URL}/auth/v1/.well-known/jwks.json`,
        { signal: AbortSignal.timeout(5000) },
      );
      if (!res.ok) return null;
      const { keys } = await res.json() as { keys: Array<JsonWebKey & { kid: string }> };
      for (const k of keys) {
        const pub = createPublicKey({ key: k as JsonWebKey, format: 'jwk' });
        jwksCache[k.kid] = pub.export({ type: 'spki', format: 'pem' }) as string;
      }
      jwksFetchedAt = Date.now();
    } catch {
      return null;
    }
  }
  return jwksCache[kid] ?? null;
}

function parseB64Json(s: string): Record<string, unknown> | null {
  try {
    return JSON.parse(Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString());
  } catch {
    return null;
  }
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'nao_autenticado' }); return;
  }

  const token = header.slice(7);
  const parts = token.split('.');
  if (parts.length !== 3) { res.status(401).json({ error: 'token_invalido' }); return; }

  const jwtHeader = parseB64Json(parts[0]) as { alg?: string; kid?: string } | null;
  if (!jwtHeader) { res.status(401).json({ error: 'token_invalido' }); return; }

  let payload: SupabaseTokenPayload;

  if (jwtHeader?.alg === 'ES256' && jwtHeader?.kid) {
    const pem = await getJwksPublicKey(jwtHeader.kid);
    if (!pem) { res.status(401).json({ error: 'token_invalido' }); return; }
    try {
      payload = jwt.verify(token, pem, { algorithms: ['ES256'] }) as SupabaseTokenPayload;
    } catch {
      res.status(401).json({ error: 'token_invalido' }); return;
    }
  } else {
    const { data: { user: supaUser }, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !supaUser) { res.status(401).json({ error: 'token_invalido' }); return; }
    payload = {
      sub: supaUser.id,
      email: supaUser.email,
      user_metadata: supaUser.user_metadata as SupabaseTokenPayload['user_metadata'],
    };
  }

  if (!payload.sub) { res.status(401).json({ error: 'token_invalido' }); return; }

  const VALID_ROLES = ['admin', 'vendedor'];
  const rawRole  = payload.user_metadata?.role as string | undefined;
  const metaRole = rawRole && VALID_ROLES.includes(rawRole) ? rawRole : 'vendedor';

  let perfil = await prisma.user.findUnique({ where: { id: payload.sub } });

  if (!perfil) {
    const name = (payload.user_metadata?.name as string | undefined)
      || payload.email?.split('@')[0]
      || 'Usuário';
    perfil = await prisma.user.create({
      data: {
        id: payload.sub, name, email: payload.email!,
        password: 'supabase_managed', role: metaRole,
        status: 'ativo', emailVerified: true,
      },
    });
  } else if (metaRole !== 'vendedor' && perfil.role !== metaRole) {
    perfil = await prisma.user.update({
      where: { id: perfil.id },
      data:  { role: metaRole },
    });
  }

  if (perfil.status === 'bloqueado') {
    res.status(423).json({ error: 'conta_bloqueada' }); return;
  }
  
  if (perfil.status === 'pendente') {
  res.status(403).json({ error: 'conta_pendente' }); return;
}

  req.user = { id: perfil.id, email: perfil.email, role: perfil.role };
  next();
}


export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: 'sem_permissao' }); return;
    }
    next();
  };
}
