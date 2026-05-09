# 🧠 FLOW – Distributed Workflow Orchestration Engine
## System Context & Architecture Reference

**Last Updated:** May 9, 2026  
**Status:** Architecture & Planning Phase

---

## 📌 System Goal
Design and implement a **distributed, event-driven workflow engine** capable of executing **DAG-based workflows** with support for:
- ✅ Triggers (webhooks, cron)
- ✅ Conditional branching
- ✅ Retries with exponential backoff
- ✅ Async execution
- ✅ **Pause flow functionality** ⭐
- ✅ **Kill/stop flow functionality** ⭐

---

## 🏗️ High-Level Architecture

```
                ┌──────────────────────┐
                │   API Gateway        │
                │ (Auth + Rate Limit)  │
                └─────────┬────────────┘
                          │
        ┌─────────────────┼──────────────────┐
        ▼                 ▼                  ▼
┌──────────────┐  ┌──────────────┐   ┌──────────────┐
│ Workflow API │  │ Trigger Svc  │   │ Execution API│
└──────┬───────┘  └──────┬───────┘   └──────┬───────┘
       │                  │                  │
       ▼                  ▼                  ▼
┌────────────────────────────────────────────────────┐
│                Workflow Store (DB)                 │
│  - workflows (DAG JSON)                           │
│  - executions                                     │
│  - node_logs                                      │
└────────────────────────────────────────────────────┘
                          │
                          ▼
                ┌──────────────────┐
                │   Message Queue  │  (Redis / Kafka)
                └─────────┬────────┘
                          │
        ┌─────────────────┼──────────────────┐
        ▼                 ▼                  ▼
┌──────────────┐  ┌──────────────┐   ┌──────────────┐
│ Worker Node  │  │ Worker Node  │   │ Worker Node  │
│ (Executor)   │  │ (Executor)   │   │ (Executor)   │
└──────┬───────┘  └──────┬───────┘   └──────┬───────┘
       │                  │                  │
       ▼                  ▼                  ▼
┌────────────────────────────────────────────────────┐
│         External Services / APIs / Webhooks       │
└────────────────────────────────────────────────────┘
```

---

## 🔁 Execution Flow (Event-Driven)

```
[Trigger Event]
   │
   ▼
Create Execution Record (DB)
   │
   ▼
Push Job → Queue
   │
   ▼
Worker Picks Job
   │
   ▼
Load Workflow DAG
   │
   ▼
Topological Execution
   │
   ├──> Execute Node
   │        │
   │        ├── Success → Next Node(s)
   │        └── Failure → Retry / Mark Failed
   │
   ▼
Persist Logs + State
   │
   ▼
Update Execution Status
```

---

## 🧩 Workflow Representation (DAG)

```json
{
  "nodes": [
    { "id": "1", "type": "trigger:webhook" },
    { "id": "2", "type": "http", "config": {} },
    { "id": "3", "type": "condition", "rules": {} },
    { "id": "4", "type": "notify" }
  ],
  "edges": [
    { "from": "1", "to": "2" },
    { "from": "2", "to": "3" },
    { "from": "3", "to": "4", "condition": "true" }
  ]
}
```

---

## ⚙️ Core Modules

### 1. API Layer
- REST endpoints (CRUD + execution control)
- JWT-based authentication
- Rate limiting
- **Control endpoints:** pause, kill/stop, resume

### 2. Workflow Service
- DAG validation (cycle detection)
- Schema validation
- Versioning (optional)
- Workflow CRUD operations

### 3. Trigger Service
- Webhook handler → event → queue
- Cron scheduler → enqueue jobs
- Event routing

### 4. Execution Engine (Worker)

**Responsibilities:**
- Fetch job from queue
- Parse DAG
- Maintain execution state
- Execute nodes
- Handle pause/resume signals
- Handle kill/stop signals

**Execution Strategy:**
- Topological sort (DAG traversal)
- State machine driven execution

### 5. Queue System
- Decouples API & execution
- Enables horizontal scaling
- Supports retries + delayed jobs
- Priority queue support

---

## 🧠 State Machine (Execution Level)

```
[CREATED]
   │
   ▼
[RUNNING]
   │
   ├──> [PAUSED] ──┐
   │               │
   │               ▼
   │            [RESUMED]
   │               │
   │               └──> [RUNNING]
   │
   ├──> [STOPPED] (kill/stop)
   │
   ├──> [FAILED] (retry < maxRetries)
   │            │
   │            ▼
   │         [RETRYING]
   │
   ▼
[SUCCESS]
```

**State Transitions:**
- CREATED → RUNNING (auto on dequeue)
- RUNNING → PAUSED (user requested)
- PAUSED → RESUMED → RUNNING (user requested)
- RUNNING → STOPPED (user kill/stop request)
- RUNNING → FAILED (execution error)
- FAILED → RETRYING (auto retry if under max)

---

## 🧠 Node Execution Model

```
Input Context
     │
     ▼
Execute Node Handler
     │
     ▼
Output Context (merged)
     │
     ▼
Pass to Next Node(s)
```

---

## 🗄️ Data Model (Relational View)

```
User
 └── id, email, created_at

Workflow
 └── id, user_id, name, dag_json, status, version, created_at, updated_at

Execution
 └── id, workflow_id, user_id, status, started_at, ended_at, paused_at, stopped_at
     paused_count, current_node_id

NodeExecution
 └── id, execution_id, node_id, status, input, output, logs, 
     retry_count, started_at, ended_at

ExecutionEvent
 └── id, execution_id, event_type, timestamp, data
     (tracks: PAUSED, RESUMED, STOPPED, FAILED, RETRIED events)
```

---

## 🔁 Retry Strategy

```pseudo
onFailure(node):
  if retryCount < maxRetries:
      delay = baseDelay * 2^retryCount
      requeue(node, delay)
  else:
      markExecutionFailed()
      notifyUser()
```

---

## ⏸️ Pause/Resume Flow

**Pause Request Flow:**
1. User calls `PATCH /executions/{id}/pause`
2. API updates execution status to PAUSED in DB
3. Worker checks pause flag between node executions
4. Current executing node completes, then worker idles
5. DB state reflects paused execution

**Resume Request Flow:**
1. User calls `PATCH /executions/{id}/resume`
2. API updates execution status to RUNNING
3. Worker resumes from next node in queue
4. Execution continues with merged context

---

## 🛑 Kill/Stop Flow

**Stop Request Flow:**
1. User calls `DELETE /executions/{id}` or `PATCH /executions/{id}/stop`
2. API updates execution status to STOPPED in DB
3. Worker detects stop signal
4. Current node execution is terminated
5. Execution marked as STOPPED, logs persisted
6. Resources released

---

## ⚡ Tech Stack

```
Backend        : Spring Boot (Java)
Frontend       : React / Vue / Angular (TBD)
Queue          : Redis (BullMQ alternative)
Database       : PostgreSQL
Scheduler      : Spring Scheduler / Quartz
Auth           : JWT (Spring Security)
API Protocol   : REST / WebSocket (optional for live updates)
```

---

## 📈 Scalability Model

```
          ┌──────────────┐
          │ API Servers  │  (Stateless)
          └──────┬───────┘
                 │
                 ▼
          ┌──────────────┐
          │   Queue      │
          └──────┬───────┘
                 │
      ┌──────────┼──────────┐
      ▼          ▼          ▼
  Worker 1   Worker 2   Worker N
```

- Horizontal scaling via workers
- Stateless API layer
- Backpressure handled by queue
- Database connection pooling

---

## 🔒 Fault Tolerance

- ✅ Idempotent node execution
- ✅ Persistent execution state
- ✅ Retry with exponential backoff
- ✅ Partial execution recovery
- ✅ Worker failure detection (heart beat)
- ✅ State persistence on pause/stop

---

## 🧪 Observability

- Structured logs (per node)
- Execution timeline tracking
- Failure debugging via logs
- Event audit trail (PAUSED, RESUMED, STOPPED, etc.)
- Execution metrics (duration, retry count, etc.)

---

## 🧩 Extensibility

- Plugin-based node system
- Add new node types easily (HTTP, Webhook, Notify, etc.)
- Custom condition evaluators
- External connectors for third-party services

---

## 📋 Project Structure

```
Flow/
├── README.md
├── assets/
│   ├── Flow One Pager.pdf
│   └── SYSTEM_CONTEXT.md (this file)
├── db/
│   ├── migrations/
│   └── seeds/
├── flow-backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/
│   │   │   │   └── com/flow/
│   │   │   │       ├── api/
│   │   │   │       ├── service/
│   │   │   │       ├── executor/
│   │   │   │       ├── queue/
│   │   │   │       ├── model/
│   │   │   │       └── config/
│   │   │   └── resources/
│   │   └── test/
│   ├── pom.xml
│   └── ...
├── flow-frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   ├── package.json
│   └── ...
```

---

## 📦 Deliverable Scope

- ✅ DAG-based workflow engine
- ✅ Async execution via queue
- ✅ Retry + logging + monitoring
- ✅ REST API for full control
- ✅ Pause/Resume functionality
- ✅ Kill/Stop functionality
- ✅ User authentication & authorization
- ✅ Workflow versioning
- ✅ Event audit trail
- ✅ Web UI for workflow management

---

## 🎯 Next Steps

1. **Database Schema Design** - finalize model structure
2. **API Contract Definition** - document all REST endpoints
3. **Frontend Wireframes** - UI/UX design for workflow builder
4. **Backend Skeleton** - Spring Boot project setup
5. **Queue Implementation** - Redis integration
6. **Worker Implementation** - execution engine
7. **Integration Testing** - end-to-end flow validation

---

## 📞 Architecture Decision Log

| Decision | Rationale | Status |
|----------|-----------|--------|
| Spring Boot for backend | Mature, scalable Java framework with excellent queue support | ✅ Selected |
| PostgreSQL for storage | ACID compliance, JSON support, reliable | ✅ Selected |
| Redis for queue | Fast, reliable, excellent for job queuing | ✅ Selected |
| REST API | Standard, well-understood, easy to consume | ✅ Selected |
| Pause/Resume feature | Operational flexibility, cost savings | ✅ Added |
| Kill/Stop feature | Workflow control, error recovery | ✅ Added |

---

**Document Version:** 1.0  
**Architecture Status:** Approved for Development  
**Last Reviewed:** May 9, 2026
