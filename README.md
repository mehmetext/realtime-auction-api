# Realtime Auction API

A production-ready auction platform backend that lets users create timed auctions and place competing bids in real time. Auction lifecycle (start → end) is managed automatically by a background worker, winning bids are determined without race conditions using distributed locking, and every bid update is pushed instantly to all connected clients via WebSocket — across multiple server processes.

## Tech Stack

| Layer                | Technology                                      |
| -------------------- | ----------------------------------------------- |
| **HTTP Server**      | Node.js 22, Express 5                           |
| **Real-time**        | Socket.IO 4                                     |
| **Database**         | PostgreSQL 16, TypeORM 0.3                      |
| **Cache / Broker**   | Redis (ioredis)                                 |
| **Job Queues**       | BullMQ                                          |
| **Distributed Lock** | Redlock                                         |
| **Validation**       | Zod                                             |
| **Auth**             | JWT (access + refresh token rotation), bcryptjs |
| **Security**         | Helmet, CORS, express-rate-limit                |
| **Language**         | TypeScript 5.9, pnpm 10                         |
| **Containerisation** | Docker, Docker Compose                          |

## Running Locally

The only prerequisite is Docker. The compose file starts PostgreSQL, Redis, runs migrations, and then starts both the API and worker processes.

**1. Set the required environment variable:**

```bash
export JWT_ACCESS_TOKEN_SECRET=your-super-secret-key
```

**2. Start everything:**

```bash
docker-compose up --build
```

The API will be available at `http://localhost:4000`.

### Environment Variables

| Variable                  | Description                                                                                              |
| ------------------------- | -------------------------------------------------------------------------------------------------------- |
| `JWT_ACCESS_TOKEN_SECRET` | **Required.** Secret used to sign JWTs. All other variables have defaults wired in `docker-compose.yml`. |
| `NODE_ENV`                | `development` \| `production`. Affects token TTLs (see [Architecture](#architecture-decisions)).         |
| `PORT`                    | HTTP port (default `4000`).                                                                              |
| `DATABASE_URL`            | PostgreSQL connection URL.                                                                               |
| `REDIS_URL`               | Redis connection URL.                                                                                    |

All variables are validated at process startup via Zod — the process exits immediately with a clear error message if anything is missing or malformed.

## API Reference

All responses follow a consistent envelope:

```json
{ "success": true, "data": {}, "timestamp": "2026-03-16T10:00:00.000Z" }
```

### Auth — `/auth`

| Method | Path             | Auth   | Description                                    |
| ------ | ---------------- | ------ | ---------------------------------------------- |
| `POST` | `/auth/register` | Public | Register with email + password                 |
| `POST` | `/auth/login`    | Public | Login — returns `accessToken` + `refreshToken` |
| `POST` | `/auth/refresh`  | Public | Rotate token pair                              |
| `POST` | `/auth/logout`   | Public | Invalidate a refresh token                     |
| `GET`  | `/auth/me`       | JWT    | Return current user (served from Redis cache)  |

### Users — `/users`

| Method | Path         | Auth        | Description        |
| ------ | ------------ | ----------- | ------------------ |
| `GET`  | `/users/:id` | JWT + Admin | Fetch a user by ID |

### Auctions — `/auctions`

| Method   | Path                 | Auth        | Description                                              |
| -------- | -------------------- | ----------- | -------------------------------------------------------- |
| `POST`   | `/auctions`          | JWT + Admin | Create auction; schedules start/end jobs                 |
| `GET`    | `/auctions`          | Public      | List auctions (filter by `status`, paginate with `page`) |
| `GET`    | `/auctions/:id`      | Public      | Auction detail — current price served from Redis         |
| `PUT`    | `/auctions/:id`      | JWT + Admin | Update; reschedules jobs if dates change                 |
| `DELETE` | `/auctions/:id`      | JWT + Admin | Soft-delete; cancels queued jobs, clears Redis price     |
| `GET`    | `/auctions/:id/bids` | JWT         | Paginated bid history                                    |
| `POST`   | `/auctions/:id/bids` | JWT         | Place a bid (rate-limited, Redlock-protected)            |

### WebSocket — `/auctions` namespace

Connect with `{ auth: { token: "<accessToken>" } }`.

| Direction       | Event           | Payload                               |
| --------------- | --------------- | ------------------------------------- |
| Client → Server | `join-auction`  | `auctionId`                           |
| Client → Server | `leave-auction` | `auctionId`                           |
| Server → Client | `state`         | `{ currentPrice, endAt }` — on join   |
| Server → Client | `new-bid`       | `{ amount, userId, createdAt }`       |
| Server → Client | `started`       | `{ auctionId }`                       |
| Server → Client | `auction:ended` | `{ auctionId, winnerId, finalPrice }` |

## Architecture Decisions

### Why a separate worker process?

The `api` process handles HTTP requests and WebSocket connections. The `worker` process owns all background jobs: starting auctions, ending auctions, sending emails. They share nothing directly — only Redis and PostgreSQL.

Separating them means:

- **Independent scaling.** You can run four API replicas and one worker, or vice versa, based on actual load.
- **Fault isolation.** A crash in the worker doesn't take down the HTTP server, and vice versa.
- **Clean responsibility boundary.** The HTTP handler returns `202 Accepted` and puts a job on the queue. It doesn't need to know anything about job retries, backoff, or failure handling.

In a monolith, a long-running background task blocking the event loop degrades API latency for every concurrent request. Splitting the processes prevents that entirely.

### Why Redis?

Redis serves four distinct roles in this project:

1. **Auth session cache.** On login, user data (`email`, `role`, `balance`) is written to a Redis hash with the same TTL as the access token. The `authenticate` middleware reads from this hash instead of hitting PostgreSQL on every request — eliminating a DB round-trip from the critical path of every authenticated endpoint.

2. **Live current bid price.** The highest bid for each auction is stored in Redis under `auction:price:{id}`. `GET /auctions/:id` and the bid validation logic read from Redis rather than running `SELECT MAX(amount)` on the `bids` table for every request. The key is updated atomically after every successful bid and deleted when the auction ends.

3. **BullMQ job broker.** BullMQ uses Redis natively as its queue backend. Delayed jobs (`start-auction`, `end-auction`) are stored in Redis sorted sets by their scheduled execution time — no polling against the database.

4. **Socket.IO cross-process pub/sub.** The `api` process uses `@socket.io/redis-adapter` so that multiple API replicas share Socket.IO rooms. The `worker` process (which has no HTTP server) uses `@socket.io/redis-emitter` to publish events through Redis, which the adapter picks up and forwards to the correct connected clients. The worker never touches a socket connection directly.

### Why Redlock?

Without locking, two concurrent bid requests on the same auction can both read the current price, both conclude they are the highest bidder, and both write a `bids` row. The result is two "winning" bids at the same amount.

A database `SELECT ... FOR UPDATE` would serialise the writes but only works within a single database connection/process. With multiple API replicas, each has its own connection pool — there's no coordination between them at the DB level.

Redlock acquires a distributed lock in Redis (`auction:{auctionId}`) before entering the bid-placement critical section. The lock has a 5-second TTL and 10 retry attempts (200ms delay + 200ms jitter per attempt). Any concurrent bid on the same auction blocks until the lock is released or the retries are exhausted. This guarantees that bid validation, price comparison, and the database write happen atomically across all processes.

### Why BullMQ instead of `setTimeout` or a cron?

`setTimeout` is in-process and in-memory: it disappears on restart, doesn't survive crashes, and can't be distributed. A cron polling the database for auctions to start/end works but adds latency (you'd poll every N seconds) and unnecessary DB load.

BullMQ stores jobs as entries in a Redis sorted set with their execution timestamp as the score. A separate process (the worker) polls Redis efficiently and picks up jobs the moment they're due. This gives:

- **Persistence** — jobs survive API and worker restarts.
- **Exactly-once semantics** — BullMQ uses `BRPOPLPUSH`-style atomic moves so a job is processed by exactly one worker instance even if you have multiple worker replicas.
- **Deterministic job IDs** — jobs are created with IDs like `start-auction-{id}`. If an admin updates the auction's `startAt`, the old job is removed by ID and a new delayed job is added. No orphaned timers.
- **Retry + backoff** — failed jobs are retried up to 3 times with exponential backoff, with full visibility into the failure reason.
