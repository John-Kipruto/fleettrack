import { ConflictException, UnauthorizedException } from "@nestjs/common";
import { credentials, parse, pool, tx, hash, verify, token } from "./common";
import { z } from "zod";
export async function register(body: unknown) {
  const b = parse(
    credentials.extend({ organization: z.string().trim().min(2).max(100) }),
    body,
  );
  try {
    return await tx(async (c) => {
      const t = (
        await c.query("INSERT INTO tenants(name) VALUES($1) RETURNING id", [
          b.organization,
        ])
      ).rows[0];
      const u = (
        await c.query(
          "INSERT INTO users(tenant_id,email,password_hash,role) VALUES($1,$2,$3,'ADMIN') RETURNING id",
          [t.id, b.email, hash(b.password)],
        )
      ).rows[0];
      return { token: token({ sub: u.id, tenant: t.id, role: "ADMIN" }) };
    });
  } catch (e) {
    if ((e as { code?: string }).code === "23505")
      throw new ConflictException("Email already registered");
    throw e;
  }
}
export async function login(body: unknown) {
  const b = parse(credentials, body);
  const u = (await pool.query("SELECT * FROM users WHERE email=$1", [b.email]))
    .rows[0];
  if (!u || !verify(b.password, u.password_hash))
    throw new UnauthorizedException("Invalid credentials");
  return { token: token({ sub: u.id, tenant: u.tenant_id, role: u.role }) };
}
