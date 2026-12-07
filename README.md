<div align="center">
  <!-- Add the supplied thumbnail to assets/readme/fleettrack_logistics_dashboard.png before publishing. -->
  <img src="assets/readme/fleettrack_logistics_dashboard.png" alt="FleetTrack project concept banner" width="100%" />
  <br /><br />
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" />
  <img alt="NestJS" src="https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white" />
  <img alt="React Native" src="https://img.shields.io/badge/React_Native-087EA4?style=for-the-badge&logo=react&logoColor=white" />
  <img alt="Expo" src="https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" />
  <img alt="PostGIS" src="https://img.shields.io/badge/PostGIS-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" />
  <img alt="Redis" src="https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white" />
  <img alt="Socket.IO" src="https://img.shields.io/badge/Socket.IO-010101?style=for-the-badge&logo=socketdotio&logoColor=white" />
  <img alt="Docker" src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" />
  <h1>FleetTrack | Real-Time Logistics Platform</h1>
  <p>A dispatch and driver sandbox for delivery management, geospatial queries and real-time location events.</p>
  <p><a href="https://github.com/John-Kipruto">John Kipruto</a> · Software Engineering Portfolio</p>
</div>

## 📋 Table of Contents

1. [Introduction](#introduction)
2. [Tech Stack](#tech-stack)
3. [Features](#features)
4. [Architecture](#architecture)
5. [Quick Start](#quick-start)
6. [Demo Walkthrough](#demo-walkthrough)
7. [Testing](#testing)
8. [Deployment](#deployment)
9. [Project Status](#project-status)
10. [Assets](#assets)
11. [Author](#author)

## ✨ <a id="introduction"></a>Introduction

A dispatch and driver sandbox for delivery management, geospatial queries and real-time location events.

This project explores practical software engineering decisions using a TypeScript-first stack. It is part of a four-project engineering portfolio covering financial systems, SaaS, applied AI and real-time logistics.

## ⚙️ <a id="tech-stack"></a>Tech Stack

- **Next.js** — React framework for the web interface and routing.
- **NestJS** — Node.js framework for the REST API and application services.
- **React Native** — Cross-platform mobile interface.
- **Expo** — Mobile development and build tooling.
- **TypeScript** — Shared typed language across the application.
- **PostgreSQL** — Relational persistence and transactional integrity.
- **PostGIS** — Geospatial storage and distance queries.
- **Redis** — Caching, rate limiting or event distribution as appropriate.
- **Socket.IO** — Live client/server event transport.
- **Docker** — Repeatable local service orchestration with Compose.

## 🔋 <a id="features"></a>Features

- **Fleet management:** Create drivers and assign vehicles within an organization.
- **Delivery lifecycle:** Assign deliveries and enforce ASSIGNED → IN_TRANSIT → DELIVERED transitions.
- **Location updates:** Record synthetic positions or explicitly capture foreground GPS.
- **Geospatial queries:** Use PostGIS geography points to find nearby vehicles.
- **Live dispatch:** Broadcast committed changes via Redis and Socket.IO.
- **Offline queue:** Retain up to 100 pending mobile events and retry with stable event IDs.
- **Access control:** Restrict driver and dispatcher operations to authorized users.

## 🏗️ <a id="architecture"></a>Architecture

```text
Expo driver --> NestJS --> PostgreSQL / PostGIS --> Redis pub/sub --> Socket.IO --> Next.js dispatcher.
```

```text
api/          # NestJS API and domain logic
web/          # Next.js web application
mobile/       # Expo mobile application
db/           # Database initialization SQL
compose.yaml  # Local services
.env.example  # Configuration template
```

## 🤸 <a id="quick-start"></a>Quick Start

**Prerequisites:** [Node.js](https://nodejs.org/) 22+, npm and [Git](https://git-scm.com/). Install [Docker](https://docs.docker.com/get-docker/) with Compose.

Open this project directory after extracting the suite or cloning your repository.

```bash
cp .env.example .env
```

On PowerShell, use `Copy-Item .env.example .env`.

**Environment configuration**

```env
DB_PASSWORD=replace-with-a-strong-url-safe-password
JWT_SECRET=replace-with-at-least-32-random-characters
```

Replace placeholder credentials before starting. Keep `.env` out of version control. Use a URL-safe database password or encode it correctly in the connection string.

```bash
docker compose up --build -d
docker compose ps
docker compose logs -f api
```

Open [http://localhost:3500](http://localhost:3500).

API base: `http://localhost:3501/api`. Check readiness with `curl http://localhost:3501/api/health`. Register through the web interface. Stop with `docker compose down` (retains database volumes).

**Mobile application**

```bash
cd mobile
npm install
npx expo start
```

Android emulator default: `http://10.0.2.2:3501/api`. Set `EXPO_PUBLIC_API_URL` to the reachable API base for other devices. Physical phones require a reachable host address and a deliberate change to the localhost-only Compose binding for development; restrict access to your trusted network. Use HTTPS for hosted demos.

## 🎯 <a id="demo-walkthrough"></a>Demo Walkthrough

Register an organization, create a driver and vehicle, then assign a delivery. Record synthetic coordinates (e.g. -1.2921, 36.8219) using a unique event ID and current timestamp. Query nearby vehicles within 1000 meters. In the mobile app, record a location while offline and retry the queue after reconnecting. Advance the delivery through valid states.

**API reference** (all routes under `/api`; protected routes require a bearer token).

| Method | Path |
| --- | --- |
| GET | `/health` |
| POST | `/register` |
| POST | `/login` |
| GET | `/drivers` |
| POST | `/drivers` |
| GET | `/vehicles` |
| POST | `/vehicles` |
| POST | `/locations` |
| POST | `/nearby` |
| GET | `/deliveries` |
| POST | `/deliveries` |
| PATCH | `/deliveries/:id` |
| GET | `/history/:id` |

## 🧪 <a id="testing"></a>Testing

```bash
cd api
npm install
npm test
npm run build
```

From the project root, within the original suite, run `node ../scripts/smoke.mjs fleettrack` after services start. This shared script is not part of an independently extracted project unless copied with it.

## 🚀 <a id="deployment"></a>Deployment

Host the NestJS API and its backing services on a Docker VPS or a compatible managed platform. Keep databases and internal services private; expose only the API behind HTTPS. Configure strong secrets, backups, rate limits and allowed origins.

For Vercel, select `web` as the project root and set `API_INTERNAL_URL` to the public HTTPS API **origin**, without `/api`. The existing Next.js rewrite adds `/api` automatically. Set the backend `CORS_ORIGINS` to the appropriate web origins.
Set `NEXT_PUBLIC_SOCKET_URL` to the HTTPS API origin as well; ensure the proxy supports WebSocket upgrades.
For Expo builds, set `EXPO_PUBLIC_API_URL` to the HTTPS API base including `/api`.

## 🚧 <a id="project-status"></a>Project Status

Foreground GPS only. No background tracking, commercial map tiles, route optimization or push notifications. Redis pub/sub is not durable; manual refresh is available. The local queue is unencrypted and sign-out discards pending events. Use synthetic data.

Full dependency-backed builds and end-to-end deployment were not verified during initial assembly. Run the tests and validate the deployed flows before treating this as a public demo.

## 🖼️ <a id="assets"></a>Assets

The hero image is a conceptual product illustration, not a captured application screenshot. Place the previously generated `fleettrack_logistics_dashboard.png` in `assets/readme/` in the repository. Replace it with real screenshots when available.

## 👨‍💻 <a id="author"></a>Author

**John Kipruto** — Software Engineer · [GitHub](https://github.com/John-Kipruto)

README layout inspired by [Recurrly](https://github.com/adrianhajdin/react-native-recurrly).
