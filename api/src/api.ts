import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Headers,
  Param,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import {
  actor,
  requireRole,
  parse,
  pool,
  tx,
  credentials,
  hash,
} from "./common";
import { register, login } from "./auth";
import { z } from "zod";
import { canAdvance } from "./rules";
import { publishLocation } from "./live";
const id = z.string().uuid();
const point = z.object({
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
});
const title = z.string().trim().min(1).max(200);
const latest =
  "SELECT DISTINCT ON (vehicle_id) vehicle_id,point,recorded_at FROM locations WHERE tenant_id=$1 ORDER BY vehicle_id,recorded_at DESC,id DESC";
@Controller()
export class Api {
  @Get("health") health() {
    return { ok: true };
  }
  @Post("register") register(@Body() b: unknown) {
    return register(b);
  }
  @Post("login") login(@Body() b: unknown) {
    return login(b);
  }
  @Get("drivers") async drivers(@Headers("authorization") h: string) {
    const a = actor(h);
    requireRole(a, "ADMIN");
    return (
      await pool.query(
        "SELECT id,email FROM users WHERE tenant_id=$1 AND role='MEMBER'",
        [a.tenant],
      )
    ).rows;
  }
  @Post("drivers") async driver(
    @Headers("authorization") h: string,
    @Body() b: unknown,
  ) {
    const a = actor(h);
    requireRole(a, "ADMIN");
    const p = parse(credentials, b);
    return (
      await pool.query(
        "INSERT INTO users(tenant_id,email,password_hash,role) VALUES($1,$2,$3,'MEMBER') RETURNING id,email",
        [a.tenant, p.email, hash(p.password)],
      )
    ).rows[0];
  }
  @Get("vehicles") async vehicles(@Headers("authorization") h: string) {
    const a = actor(h);
    return (
      await pool.query(
        "SELECT v.*,ST_Y(l.point::geometry) AS lat,ST_X(l.point::geometry) AS lon,l.recorded_at FROM vehicles v LEFT JOIN (" +
          latest +
          ") l ON v.id=l.vehicle_id WHERE v.tenant_id=$1 AND ($2 OR v.driver_id=$3) ORDER BY v.label",
        [a.tenant, a.role === "ADMIN", a.sub],
      )
    ).rows;
  }
  @Post("vehicles") async vehicle(
    @Headers("authorization") h: string,
    @Body() b: unknown,
  ) {
    const a = actor(h);
    requireRole(a, "ADMIN");
    const p = parse(z.object({ label: title, driverId: id }), b);
    const r = (
      await pool.query(
        "INSERT INTO vehicles(tenant_id,label,driver_id) SELECT $1,$2,id FROM users WHERE tenant_id=$1 AND id=$3 AND role='MEMBER' RETURNING *",
        [a.tenant, p.label, p.driverId],
      )
    ).rows[0];
    if (!r) throw new NotFoundException("Driver not found");
    return r;
  }
  @Post("locations") async location(
    @Headers("authorization") h: string,
    @Body() b: unknown,
  ) {
    const a = actor(h);
    const p = parse(
      point.extend({
        vehicleId: id,
        eventId: id,
        recordedAt: z
          .string()
          .datetime()
          .refine(
            (s) =>
              Date.parse(s) <= Date.now() + 60000 &&
              Date.parse(s) >= Date.now() - 7 * 86400000,
          ),
      }),
      b,
    );
    const row = await tx(async (c) => {
      const v = (
        await c.query(
          "SELECT * FROM vehicles WHERE tenant_id=$1 AND id=$2 FOR SHARE",
          [a.tenant, p.vehicleId],
        )
      ).rows[0];
      if (!v || !(a.role === "ADMIN" || v.driver_id === a.sub))
        throw new ForbiddenException();
      const r = (
        await c.query(
          "INSERT INTO locations(tenant_id,vehicle_id,event_id,point,recorded_at) VALUES($1,$2,$3,ST_SetSRID(ST_MakePoint($4,$5),4326)::geography,$6) ON CONFLICT(tenant_id,event_id) DO NOTHING RETURNING id",
          [a.tenant, p.vehicleId, p.eventId, p.lon, p.lat, p.recordedAt],
        )
      ).rows[0];
      if (!r) {
        const prior = (
          await c.query(
            "SELECT id,vehicle_id,ST_X(point::geometry) lon,ST_Y(point::geometry) lat,recorded_at FROM locations WHERE tenant_id=$1 AND event_id=$2",
            [a.tenant, p.eventId],
          )
        ).rows[0];
        if (
          prior.vehicle_id !== p.vehicleId ||
          prior.lon !== p.lon ||
          prior.lat !== p.lat ||
          new Date(prior.recorded_at).toISOString() !==
            new Date(p.recordedAt).toISOString()
        )
          throw new ConflictException("Event key conflict");
        return { id: prior.id, replayed: true };
      }
      return { ...r, replayed: false };
    });
    if (!row.replayed)
      await publishLocation(a.tenant, {
        vehicleId: p.vehicleId,
        recordedAt: p.recordedAt,
      }).catch(() => null);
    return row;
  }
  @Post("nearby") async nearby(
    @Headers("authorization") h: string,
    @Body() b: unknown,
  ) {
    const a = actor(h);
    requireRole(a, "ADMIN");
    const p = parse(point.extend({ radius: z.number().min(1).max(100000) }), b);
    return (
      await pool.query(
        "SELECT v.label,l.vehicle_id,ST_Distance(l.point,ST_SetSRID(ST_MakePoint($2,$3),4326)::geography) AS meters FROM (" +
          latest +
          ") l JOIN vehicles v ON v.id=l.vehicle_id WHERE ST_DWithin(l.point,ST_SetSRID(ST_MakePoint($2,$3),4326)::geography,$4) ORDER BY meters",
        [a.tenant, p.lon, p.lat, p.radius],
      )
    ).rows;
  }
  @Get("deliveries") async deliveries(@Headers("authorization") h: string) {
    const a = actor(h);
    return (
      await pool.query(
        "SELECT d.* FROM deliveries d JOIN vehicles v ON d.vehicle_id=v.id WHERE d.tenant_id=$1 AND ($2 OR v.driver_id=$3) ORDER BY d.created_at DESC LIMIT 100",
        [a.tenant, a.role === "ADMIN", a.sub],
      )
    ).rows;
  }
  @Post("deliveries") async delivery(
    @Headers("authorization") h: string,
    @Body() b: unknown,
  ) {
    const a = actor(h);
    requireRole(a, "ADMIN");
    const p = parse(z.object({ vehicleId: id, description: title }), b);
    const row = (
      await pool.query(
        "INSERT INTO deliveries(tenant_id,vehicle_id,description) SELECT $1,id,$3 FROM vehicles WHERE tenant_id=$1 AND id=$2 RETURNING *",
        [a.tenant, p.vehicleId, p.description],
      )
    ).rows[0];
    if (!row) throw new NotFoundException();
    return row;
  }
  @Patch("deliveries/:id") async status(
    @Headers("authorization") h: string,
    @Param("id") raw: string,
    @Body() b: unknown,
  ) {
    const a = actor(h);
    const p = parse(
      z.object({ status: z.enum(["IN_TRANSIT", "DELIVERED"]) }),
      b,
    );
    return tx(async (c) => {
      const d = (
        await c.query(
          "SELECT d.*,v.driver_id FROM deliveries d JOIN vehicles v ON v.id=d.vehicle_id WHERE d.tenant_id=$1 AND d.id=$2 FOR UPDATE OF d",
          [a.tenant, parse(id, raw)],
        )
      ).rows[0];
      if (!d || !(a.role === "ADMIN" || d.driver_id === a.sub))
        throw new NotFoundException();
      if (!canAdvance(d.status, p.status))
        throw new ConflictException("Invalid transition");
      return (
        await c.query(
          "UPDATE deliveries SET status=$1 WHERE id=$2 RETURNING *",
          [p.status, d.id],
        )
      ).rows[0];
    });
  }
  @Get("history/:id") async history(
    @Headers("authorization") h: string,
    @Param("id") raw: string,
  ) {
    const a = actor(h);
    return (
      await pool.query(
        "SELECT ST_Y(l.point::geometry) lat,ST_X(l.point::geometry) lon,l.recorded_at FROM locations l JOIN vehicles v ON v.id=l.vehicle_id WHERE l.tenant_id=$1 AND l.vehicle_id=$2 AND ($3 OR v.driver_id=$4) ORDER BY recorded_at DESC LIMIT 100",
        [a.tenant, parse(id, raw), a.role === "ADMIN", a.sub],
      )
    ).rows;
  }
}
