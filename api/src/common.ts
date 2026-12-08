import {
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
} from "@nestjs/common";
import { Pool, PoolClient } from "pg";
import jwt from "jsonwebtoken";
import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export function secret() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32)
    throw new Error("JWT_SECRET must be at least 32 characters");
  return s;
}
export function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const r = schema.safeParse(body);
  if (!r.success) throw new BadRequestException(r.error.flatten());
  return r.data;
}
export function hash(password: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + scryptSync(password, salt, 64).toString("hex");
}
export function verify(password: string, stored: string) {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const b = Buffer.from(key, "hex");
  return b.length === 64 && timingSafeEqual(b, scryptSync(password, salt, 64));
}
export type Actor = { sub: string; tenant: string; role: string };
export function token(a: Actor) {
  return jwt.sign(a, secret(), {
    expiresIn: "1h",
    algorithm: "HS256",
    issuer: "fleettrack-api",
    audience: "portfolio-client",
  });
}
export function actor(header: string | undefined): Actor {
  try {
    const a = jwt.verify(header?.replace(/^Bearer /, "") || "", secret(), {
      algorithms: ["HS256"],
      issuer: "fleettrack-api",
      audience: "portfolio-client",
    }) as Actor;
    if (!a.sub || !a.tenant || !a.role) throw Error();
    return a;
  } catch {
    throw new UnauthorizedException();
  }
}
export function requireRole(a: Actor, ...roles: string[]) {
  if (!roles.includes(a.role)) throw new ForbiddenException();
}
export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const result = await fn(c);
    await c.query("COMMIT");
    return result;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
export const credentials = z.object({
  email: z
    .string()
    .email()
    .max(254)
    .transform((s) => s.toLowerCase()),
  password: z.string().min(10).max(128),
});
