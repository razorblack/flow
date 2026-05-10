# FLOW Backend

Spring Boot backend for the FLOW workflow orchestration system.

This service provides:
- Authentication and user profile APIs
- Workflow CRUD + DAG validation
- Execution lifecycle control (create, pause, resume, stop, retry)
- Trigger management (webhook + cron metadata)
- Webhook endpoint to start executions
- Node execution engine with isolated, pluggable node handlers

---

## 1. Tech Stack

- Java 17
- Spring Boot 3.5.x
- Spring Web, Security, Validation, Data JPA
- Flyway (database migrations)
- PostgreSQL 14+
- OpenAPI/Swagger UI (`springdoc`)

---

## 2. Current Architecture (MVP)

The backend is implemented as a modular monolith with clear extension points:

- `api.controller` → REST controllers
- `service` → business logic
- `persistence.entity` / `persistence.repository` → DB mapping and repositories
- `workflow` → DAG models + validation + condition evaluation
- `execution.node` → **Strategy/Registry pattern** for node handlers
  - Add a new node by implementing `NodeHandler` and registering as a Spring bean
  - Core engine remains unchanged

Execution currently runs asynchronously in-process via a thread pool (`TaskExecutor`).

---

## 3. Prerequisites

1. Java 17 installed
2. Docker Desktop (recommended for local DB/queue infra)
3. PostgreSQL running locally or remotely (only if not using Docker Compose)
4. Git (optional)

Check Java:

```bash
java -version
```

---

## 4. Project Setup

From repository root:

```bash
cd flow-backend
```

The project already includes:
- Maven wrapper: `mvnw`, `mvnw.cmd`
- Flyway migration: `src/main/resources/db/migration/V001__initial_schema.sql`

---

## 5. Environment Configuration

Configuration file: `src/main/resources/application.properties`

Supported environment variables:

| Variable | Default | Description |
|---|---|---|
| `FLOW_DB_URL` | `jdbc:postgresql://localhost:5432/flow_db` | JDBC URL |
| `FLOW_DB_USERNAME` | `postgres` | DB username |
| `FLOW_DB_PASSWORD` | `postgres` | DB password |
| `FLOW_SECURITY_SECRET` | `change-me-please-for-production` | Token signing secret (must change in production) |
| `FLOW_ACCESS_TOKEN_SECONDS` | `3600` | Access token TTL |
| `FLOW_REFRESH_TOKEN_DAYS` | `7` | Refresh token TTL |
| `FLOW_EXECUTION_DISPATCHER` | `in_process` | Dispatch strategy (`in_process`, `redis`, `kafka`) |

> `redis` and `kafka` dispatcher modes are currently extension placeholders and will fail fast until a real publisher/consumer implementation is added.

### Windows (PowerShell)

```powershell
$env:FLOW_DB_URL="jdbc:postgresql://localhost:5432/flow_db"
$env:FLOW_DB_USERNAME="postgres"
$env:FLOW_DB_PASSWORD="your_password"
$env:FLOW_SECURITY_SECRET="replace-with-long-random-secret"
```

### Linux/macOS

```bash
export FLOW_DB_URL="jdbc:postgresql://localhost:5432/flow_db"
export FLOW_DB_USERNAME="postgres"
export FLOW_DB_PASSWORD="your_password"
export FLOW_SECURITY_SECRET="replace-with-long-random-secret"
```

---

## 6. Database Setup

The app uses Flyway and runs migrations automatically on startup.

### Option A (recommended): Docker Compose (project root)

From repository root (`Flow/`):

```bash
# Postgres only
docker compose up -d

# Postgres + Redis (optional)
docker compose --profile redis up -d

# Postgres + Kafka (optional)
docker compose --profile kafka up -d
```

Then run backend from `flow-backend/` (Flyway migration auto-runs).

If you use default compose values, backend defaults already match:
- DB: `flow_db`
- User: `postgres`
- Password: `postgres`
- Port: `5432`

### Option B: Manual migration (if needed)
Use migration file:

```bash
db/migrations/001_initial_schema.sql
```

or the app migration copy:

```bash
flow-backend/src/main/resources/db/migration/V001__initial_schema.sql
```

Stop local infra:

```bash
docker compose down
```

Stop and remove volumes too:

```bash
docker compose down -v
```

---

## 7. Docker Deployment

### Build and Run with Docker Compose (Recommended)

From `flow-backend/`:

```bash
# Copy example environment file
cp .env.example .env

# Start all services (backend + postgres)
docker compose up -d

# View logs
docker compose logs -f backend

# Stop services
docker compose down
```

With optional services:

```bash
# With Redis
docker compose --profile redis up -d

# With Kafka
docker compose --profile kafka up -d

# With both Redis and Kafka
docker compose --profile redis --profile kafka up -d
```

Backend will be available at: `http://localhost:8080`

### Build Docker Image Manually

From `flow-backend/`:

```bash
# Build image
docker build -t flow-backend:latest .

# Run container (requires running postgres)
docker run -d \
  --name flow-backend \
  -p 8080:8080 \
  -e FLOW_DB_URL=jdbc:postgresql://host.docker.internal:5432/flow_db \
  -e FLOW_DB_USERNAME=postgres \
  -e FLOW_DB_PASSWORD=postgres \
  flow-backend:latest
```

Windows PowerShell:

```powershell
docker run -d `
  --name flow-backend `
  -p 8080:8080 `
  -e FLOW_DB_URL="jdbc:postgresql://host.docker.internal:5432/flow_db" `
  -e FLOW_DB_USERNAME="postgres" `
  -e FLOW_DB_PASSWORD="postgres" `
  flow-backend:latest
```

---

## 8. Build and Run

### Run tests

```bash
./mvnw test
```

Windows:

```cmd
mvnw.cmd test
```

### Start app

```bash
./mvnw spring-boot:run
```

Windows:

```cmd
mvnw.cmd spring-boot:run
```

Default server port is `8080`.

---

## 8. API Docs and Health

After app starts:

- Swagger UI: `http://localhost:8080/swagger-ui.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`
- Health endpoint: `http://localhost:8080/api/v1/health`
- Actuator base: `http://localhost:8080/actuator`

---

## 9. Authentication Model

Current auth flow:

1. `POST /api/v1/auth/signup`
2. `POST /api/v1/auth/login` → returns:
   - `access_token`
   - `refresh_token`
3. Send `Authorization: Bearer <access_token>` on protected APIs
4. Refresh via `POST /api/v1/auth/refresh`
5. Revoke refresh token via `POST /api/v1/auth/logout`

> Note: The current access token implementation is a signed bearer token (HMAC) with expiration, not a full JWT claim-set implementation.

---

## 10. Endpoint Overview

### Public endpoints

- `POST /api/v1/auth/signup`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `GET /api/v1/health`
- `POST /api/v1/webhooks/{triggerId}`
- Swagger/OpenAPI endpoints

### Authenticated endpoints

#### Auth
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/verify`

#### User
- `GET /api/v1/users/me`
- `PATCH /api/v1/users/me`
- `PATCH /api/v1/users/me/password`
- `DELETE /api/v1/users/me`

#### Workflow
- `POST /api/v1/workflows`
- `GET /api/v1/workflows`
- `GET /api/v1/workflows/{workflowId}`
- `PUT /api/v1/workflows/{workflowId}`
- `DELETE /api/v1/workflows/{workflowId}`
- `POST /api/v1/workflows/validate`

#### Execution
- `POST /api/v1/workflows/{workflowId}/executions`
- `GET /api/v1/workflows/{workflowId}/executions`
- `GET /api/v1/executions/{executionId}`
- `PATCH /api/v1/executions/{executionId}/pause`
- `PATCH /api/v1/executions/{executionId}/resume`
- `PATCH /api/v1/executions/{executionId}/stop`
- `POST /api/v1/executions/{executionId}/retry`

#### Trigger
- `POST /api/v1/workflows/{workflowId}/triggers`
- `GET /api/v1/workflows/{workflowId}/triggers`
- `PATCH /api/v1/workflows/{workflowId}/triggers/{triggerId}`
- `DELETE /api/v1/workflows/{workflowId}/triggers/{triggerId}`
- `POST /api/v1/workflows/{workflowId}/triggers/{triggerId}/test`

---

## 11. Quick End-to-End Run (Minimal)

### 1. Sign up

```bash
curl -X POST http://localhost:8080/api/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"user@example.com\",\"password\":\"SecurePass123!\",\"firstName\":\"Flow\",\"lastName\":\"User\"}"
```

### 2. Login

```bash
curl -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"user@example.com\",\"password\":\"SecurePass123!\"}"
```

Copy `access_token`.

### 3. Create workflow

```bash
curl -X POST http://localhost:8080/api/v1/workflows \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d "{
    \"name\":\"Sample Flow\",
    \"description\":\"Simple 3-node flow\",
    \"enabled\":true,
    \"dag\":{
      \"nodes\":[
        {\"id\":\"1\",\"type\":\"trigger:webhook\",\"config\":{}},
        {\"id\":\"2\",\"type\":\"condition\",\"config\":{\"expression\":\"true\"}},
        {\"id\":\"3\",\"type\":\"notify\",\"config\":{\"email\":\"admin@example.com\"}}
      ],
      \"edges\":[
        {\"from\":\"1\",\"to\":\"2\"},
        {\"from\":\"2\",\"to\":\"3\",\"condition\":\"true\"}
      ]
    }
  }"
```

Copy `workflowId`.

### 4. Create execution

```bash
curl -X POST http://localhost:8080/api/v1/workflows/<workflowId>/executions \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d "{\"context\":{\"source\":\"manual\"}}"
```

Copy `executionId`.

### 5. Check execution details

```bash
curl -X GET http://localhost:8080/api/v1/executions/<executionId> \
  -H "Authorization: Bearer <access_token>"
```

---

## 12. Supported Node Types (Now)

Implemented handlers:

- `trigger:webhook`
- `http`
- `condition`
- `notify`

Retry/backoff is controlled via node config keys:
- `maxRetries` (default `3`)
- `baseDelayMs` (default `300`)

---

## 13. How to Add a New Node Type

1. Create a class implementing:
   - `me.razorblack.flow_backend.execution.node.NodeHandler`
2. Annotate with `@Component`
3. Implement:
   - `String type()` (e.g., `"db:query"`)
   - `NodeExecutionResult execute(NodeExecutionContext context)`
4. Use the new type in workflow DAG nodes

No core engine changes required due to the registry-based strategy pattern.

---

## 14. Security Notes

- Protected APIs require bearer access token
- Refresh tokens are persisted in DB
- CSRF is disabled (stateless API model)
- CORS is not yet customized (add before production)
- **Must** replace `FLOW_SECURITY_SECRET` in non-dev environments

---

## 15. Troubleshooting

### Flyway migration fails on startup
- Verify DB credentials and URL
- Ensure DB user can create extensions/tables
- Check if schema already exists with conflicting objects

### 401 on protected API
- Ensure `Authorization: Bearer <access_token>` header is present
- Confirm token not expired
- Re-login if needed

### DAG validation errors
- Ensure node IDs are unique
- Ensure all edge references exist
- Ensure graph is acyclic

### Execution stuck in paused
- Call resume endpoint:
  - `PATCH /api/v1/executions/{id}/resume`

---

## 16. Production Hardening Checklist

- Replace in-process execution with queue worker(s) (Redis/Kafka)
- Replace custom token format with full JWT + signing key management
- Add rate limiting
- Add CORS policy and security headers
- Add integration tests and contract tests
- Add observability (metrics/tracing/log aggregation)
- Add role-based authorization (user/admin scopes)

---

## 17. Useful Commands

```bash
# from repo root: start local postgres
docker compose up -d

# from repo root: start postgres + redis
docker compose --profile redis up -d

# from repo root: start postgres + kafka
docker compose --profile kafka up -d

# compile only
./mvnw clean compile

# run tests
./mvnw test

# run app
./mvnw spring-boot:run

# build jar
./mvnw clean package
```

Run JAR:

```bash
java -jar target/flow-backend-0.0.1-SNAPSHOT.jar
```

