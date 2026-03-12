# PulseHR Analytics Dashboard

Enterprise-grade HR analytics data analytics platform built for the PulseHR software engineering project. Full-stack TypeScript/React app with real-time analytics, role-based access, and interactive visualizations.

## What It Does

- Survey response analytics with interactive charts
- Role-based access control (Admin, Manager, Analyst, Viewer)
- Real-time data updates via WebSockets
- Export to PDF and CSV
- Benchmarking against industry data
- Sentiment analysis and trend tracking

## Quick Start

### Option 1: Demo Mode (No database needed — recommended)

```bash
npm install
node demo-server.js
```

Open http://localhost:3001

This runs a standalone demo server with simulated data. No PostgreSQL, Redis, or Docker needed.

### Option 2: Full Development Setup

```bash
# Install dependencies
npm install

# Copy environment files
cp .env.example .env
cp packages/frontend/.env.example packages/frontend/.env

# Start dev servers (frontend + backend)
npm run dev
```

Frontend: http://localhost:3000  
Backend API: http://localhost:3001

> **Prerequisites for Option 2**: Node.js 20+, PostgreSQL 15+

### Option 3: Docker (Full stack with DB)

```bash
npm run docker:up
```

Frontend: http://localhost:3000

## Dependency Notes

- **Redis**: Optional. Used for session caching — app works without it.
- **PostgreSQL**: Required for Option 2/3. Skip entirely with Option 1 (demo mode).
- **Docker**: Only needed for Option 3.

## Default Login

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@pulsehr.com | admin123 |
| Manager | manager@pulsehr.com | manager123 |

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL + Prisma ORM |
| Cache | Redis (optional) |
| Charts | Recharts, D3.js |
| Auth | JWT + bcrypt |
| Testing | Cypress (E2E), Jest |

## Project Structure

```
pulsehr-analytics-dashboard/
├── packages/
│   ├── frontend/          # React app
│   └── backend/           # Express API
├── demo-server.js         # Standalone demo (no DB needed)
├── docker-compose.yml     # Full stack with Docker
└── scripts/               # Setup and seed scripts
```

## Demo

**[▶ Watch Demo Video](https://github.com/swajayresources/culture-amp-analytics/releases/download/v1.0.0/Culture.Amp.Analytics.Dashboard.-.Google.Chrome.2025-09-26.12-12-52.mp4)**

> Full demo video available in the [Releases](https://github.com/swajayresources/culture-amp-analytics/releases/tag/v1.0.0) section.
