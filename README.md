# Activity Feed — Cassandra + Fastify + Nuxt

A real-time activity feed that records and displays user events. Built to learn Apache Cassandra's data modeling patterns — partition keys, clustering columns, denormalized tables, and TTL.

## What it does

- Records user events (page views, clicks, purchases, logins, logouts)
- Displays a live activity feed per user, newest first
- Filters events by type using a second denormalized Cassandra table
- Auto-expires events after 30 days via Cassandra TTL

## Tech stack

| Layer     | Technology              |
| --------- | ----------------------- |
| Frontend  | Nuxt 3 (TypeScript)     |
| Backend   | Fastify (TypeScript)    |
| Database  | Apache Cassandra 4.1    |
| Container | Docker + Docker Compose |

## Prerequisites

- [Node.js](https://nodejs.org/) v18+
- [Docker](https://www.docker.com/) + Docker Compose

## Project structure

```
activity-feed/
├── backend/
│   ├── src/
│   │   ├── db/
│   │   │   ├── cassandra.ts   # connection + client
│   │   │   └── queries.ts     # all CQL queries
│   │   ├── routes/
│   │   │   └── events.ts      # API endpoints
│   │   └── index.ts           # entry point
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── pages/
│   │   └── index.vue          # main feed UI
│   ├── utils/
│   │   └── api.ts             # API client
│   └── package.json
└── docker-compose.yml
```

## Getting started

### 1. Clone the repo

```bash
git clone https://github.com/jaisheel15/activity-feed.git
cd activity-feed
```

### 2. Start Cassandra

```bash
docker compose up -d
```

Cassandra takes about 60 seconds to fully start. You can watch it with:

```bash
docker compose logs -f cassandra
# Ready when you see: "Starting listening for CQL clients"
```

### 3. Create the schema

Once Cassandra is ready, run the schema setup:

```bash
docker exec -it activity_cassandra cqlsh -f /dev/stdin << 'CQLEOF'
CREATE KEYSPACE IF NOT EXISTS activity_feed
  WITH replication = {'class': 'SimpleStrategy', 'replication_factor': 1};

USE activity_feed;

CREATE TABLE IF NOT EXISTS events_by_user (
  user_id     UUID,
  event_time  TIMESTAMP,
  event_id    UUID,
  event_type  TEXT,
  metadata    TEXT,
  PRIMARY KEY (user_id, event_time, event_id)
) WITH CLUSTERING ORDER BY (event_time DESC, event_id DESC);

CREATE TABLE IF NOT EXISTS events_by_user_and_type (
  user_id     UUID,
  event_type  TEXT,
  event_time  TIMESTAMP,
  event_id    UUID,
  metadata    TEXT,
  PRIMARY KEY ((user_id, event_type), event_time, event_id)
) WITH CLUSTERING ORDER BY (event_time DESC, event_id DESC);
CQLEOF
```

### 4. Start the backend

```bash
cd backend
npm install
npm run dev
```

Backend runs on `http://localhost:4000`

### 5. Start the frontend

In a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:3000`

## API reference

### Record an event

```
POST /events
```

```json
{
  "user_id": "550e8400-e29b-41d4-a716-446655440000",
  "event_type": "page_view",
  "metadata": { "page": "/home" }
}
```

Valid event types: `page_view` `click` `purchase` `login` `logout`

### Get a user's feed

```
GET /events/:userId
```

Optional query params:

| Param   | Type     | Description                       |
| ------- | -------- | --------------------------------- |
| `type`  | string   | Filter by event type              |
| `limit` | number   | Max events to return (default 50) |
| `from`  | ISO date | Start of time range               |
| `to`    | ISO date | End of time range                 |

Examples:

```bash
# All events
GET /events/550e8400-e29b-41d4-a716-446655440000

# Only purchases
GET /events/550e8400-e29b-41d4-a716-446655440000?type=purchase

# Last 10 events
GET /events/550e8400-e29b-41d4-a716-446655440000?limit=10

# Time range
GET /events/550e8400-e29b-41d4-a716-446655440000?from=2024-01-01&to=2024-01-31
```

### Health check

```
GET /health
```

## Cassandra schema design

This project uses two tables for the same data — a core Cassandra pattern.

**`events_by_user`** — partition key is `user_id`. Serves all-events queries and time-range queries for a user.

**`events_by_user_and_type`** — partition key is `(user_id, event_type)`. Serves filtered queries. The same event is written to both tables on every insert using a Cassandra `BATCH`.

Every row has a 30-day TTL set on insert — Cassandra automatically expires and deletes old events with no background job needed.

The key constraint to understand: every query must include the partition key. Querying without one causes a full cluster scan. This is why two tables exist — one per query pattern.

## Stopping everything

```bash
# Stop Cassandra (keeps data)
docker compose stop

# Stop Cassandra and delete all data
docker compose down -v
```

## License

MIT
