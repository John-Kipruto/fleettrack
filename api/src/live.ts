import Redis from "ioredis";
import { Server } from "socket.io";
import { actor } from "./common";
import type { Server as HttpServer } from "node:http";
const pub = new Redis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: 1,
});
export function publishLocation(tenant: string, event: unknown) {
  return pub.publish("fleet-locations", JSON.stringify({ tenant, event }));
}
export async function attachLive(server: HttpServer) {
  const io = new Server(server, {
    cors: {
      origin: (process.env.CORS_ORIGINS || "http://localhost:3000").split(","),
    },
  });
  io.use((socket, next) => {
    try {
      const a = actor("Bearer " + socket.handshake.auth.token);
      if (a.role !== "ADMIN") throw Error();
      socket.data.tenant = a.tenant;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });
  io.on("connection", (socket) => {
    void socket.join(socket.data.tenant);
    const timer = setTimeout(() => socket.disconnect(true), 30000);
    socket.on("disconnect", () => clearTimeout(timer));
  });
  const sub = pub.duplicate();
  await sub.subscribe("fleet-locations");
  sub.on("message", (_channel, data) => {
    try {
      const x = JSON.parse(data);
      io.to(x.tenant).emit("location", x.event);
    } catch {}
  });
}
