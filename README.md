# Task 04 - Caching with Redis

API with Redis caching, automatic cache invalidation, TTL management, and performance monitoring.

## Tech Stack
- **Runtime:** Node.js
- **Framework:** Express.js
- **Cache:** Redis (ioredis) / In-memory fallback
- **Auth:** JWT + bcrypt

## Features
- ✅ Redis integration for response caching
- ✅ Automatic cache middleware (GET requests)
- ✅ Cache invalidation on data mutations
- ✅ Configurable TTL (Time to Live)
- ✅ In-memory cache fallback (no Redis needed)
- ✅ Cache statistics & hit rate monitoring
- ✅ Performance measurement middleware
- ✅ Response time tracking per endpoint

## Setup
```bash
npm install
npm start
```

Server runs on `http://localhost:3004`

## Configuration (.env)
```env
PORT=3004
REDIS_HOST=localhost
REDIS_PORT=6379
USE_IN_MEMORY_CACHE=true  # Set to false for Redis
CACHE_TTL=300  # Default TTL in seconds
```

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|:----:|-------------|
| `POST` | `/auth/register` | ❌ | Register |
| `POST` | `/auth/login` | ❌ | Login, get token |
| `GET` | `/users` | ✅ admin | All users (cached) |
| `GET` | `/users/:id` | ✅ | User detail (cached) |
| `PUT` | `/users/:id` | ✅ | Update (invalidates cache) |
| `DELETE` | `/users/:id` | ✅ | Delete (invalidates cache) |
| `GET` | `/cache/stats` | ✅ admin | Cache statistics |
| `DELETE` | `/cache/flush` | ✅ admin | Flush all cache |
| `GET` | `/performance` | ✅ admin | Performance metrics |

## Cache Strategy
- **Reads (GET)**: Responses are cached automatically with configurable TTL
- **Writes (PUT/DELETE)**: Related cache entries are invalidated automatically
- **Cache keys**: Namespaced by endpoint (e.g., `users-list`, `user-detail:<id>`)

## Example Usage
```bash
# First request - Cache MISS (slower)
curl http://localhost:3004/users -H "Authorization: Bearer $TOKEN"

# Second request - Cache HIT (faster, shows _cached: true)
curl http://localhost:3004/users -H "Authorization: Bearer $TOKEN"

# Check cache stats
curl http://localhost:3004/cache/stats -H "Authorization: Bearer $TOKEN"

# Check performance
curl http://localhost:3004/performance -H "Authorization: Bearer $TOKEN"
```
