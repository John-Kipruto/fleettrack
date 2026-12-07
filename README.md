# FleetTrack | Dispatch and real-time location sandbox

Next.js dispatcher console, Expo driver client, NestJS, PostgreSQL/PostGIS, Redis pub/sub and Socket.IO. Local web http://localhost:3500; API http://localhost:3501/api. Copy `.env.example` to `.env`, then `docker compose up --build -d`.

## Demo

1. Register an organization. Create a driver with separate login credentials. Copy the driver UUID from Drivers.
2. Create vehicle DEMO-01 with the driver ID and copy its UUID. Assign a delivery to it.
3. Record a synthetic location using the vehicle UUID, decimal coordinates, a unique UUID eventId and current local date/time. Example latitude -1.2921 and longitude 36.8219 (generic Nairobi demo coordinates). Find nearby vehicles with radius 1000 meters. View history. The dispatcher websocket refreshes Vehicles after committed events.
4. Sign in as the driver in the Expo app. View assigned vehicles and deliveries. Record location manually or explicitly use foreground device location. Execute queues the event and attempts upload. If offline, it stays in local storage; Sync queued locations retries the same IDs. Sign-out discards pending events. The queue is limited to 100 records and is not encrypted; use synthetic data.
5. Advance delivery status from ASSIGNED to IN_TRANSIT to DELIVERED. Invalid transitions are rejected. The smoke test also checks replay and cross-tenant rejection.

PostGIS stores geography points and calculates nearby vehicles from the latest reported location by timestamp, not arrival order. Redis events trigger a fresh DB read; pub/sub is not durable and manual refresh is always available. Dispatcher sockets are admin-only, token-verified and reconnect periodically. Native background tracking, route optimization, commercial map tiles, push notifications and production-grade offline recovery are not implemented. Run `node ../scripts/smoke.mjs fleettrack` after startup.
