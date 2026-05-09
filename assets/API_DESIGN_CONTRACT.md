# FLOW – API Design Contract
## RESTful API Specification v1.0

**Document Version:** 1.0  
**Status:** Final - Ready for Implementation  
**Last Updated:** May 9, 2026  
**Base URL:** `https://api.flow.local` (Development: `http://localhost:8080/api`)

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Authentication & Authorization](#authentication--authorization)
3. [Error Handling](#error-handling)
4. [Response Format](#response-format)
5. [Rate Limiting](#rate-limiting)
6. [API Endpoints](#api-endpoints)
   - [Authentication](#authentication-endpoints)
   - [User Management](#user-management-endpoints)
   - [Workflows](#workflow-endpoints)
   - [Executions](#execution-endpoints)
   - [Triggers](#trigger-endpoints)
   - [Monitoring & Logs](#monitoring--logs-endpoints)
7. [Webhooks](#webhooks)
8. [WebSocket Events](#websocket-events-optional)

---

## Overview

### API Standards

- **Protocol:** RESTful HTTP/HTTPS
- **Data Format:** JSON
- **Versioning:** URL-based (`/api/v1/...`)
- **Authentication:** JWT (Bearer Token)
- **Timezone:** UTC
- **Date Format:** ISO 8601 (yyyy-MM-ddTHH:mm:ssZ)

### API Principles

1. **Resource-Oriented Design** - Resources represent workflows, executions, users
2. **Stateless** - Each request contains all necessary information
3. **Idempotent** - Safe operations are repeatable without side effects
4. **Backward Compatible** - API changes maintain version compatibility

---

## Authentication & Authorization

### JWT Token Structure

```
Header: Authorization: Bearer <jwt_token>
```

**JWT Claims:**
```json
{
  "sub": "user_id",
  "email": "user@example.com",
  "iat": 1620000000,
  "exp": 1620003600,
  "roles": ["user", "admin"]
}
```

**Token Expiration:** 1 hour (refresh token available for 7 days)

### Authorization Levels

| Level | Description | Scope |
|-------|-------------|-------|
| `public` | No auth required | Health checks, metrics |
| `authenticated` | Valid JWT token | Own workflows, executions |
| `owner` | Resource owner | Modify own workflows |
| `admin` | Admin privileges | All workflows, user management |

---

## Error Handling

### Error Response Format

All error responses follow this standard format:

```json
{
  "status": "error",
  "code": "ERROR_CODE",
  "message": "Human-readable error message",
  "timestamp": "2026-05-09T10:30:45Z",
  "details": {
    "field": "error_detail"
  },
  "path": "/api/v1/workflows"
}
```

### HTTP Status Codes

| Code | Meaning | Example |
|------|---------|---------|
| `200` | OK | Successful GET, PUT, PATCH |
| `201` | Created | Successful POST (resource created) |
| `204` | No Content | Successful DELETE |
| `400` | Bad Request | Invalid input, validation error |
| `401` | Unauthorized | Missing/invalid JWT token |
| `403` | Forbidden | Insufficient permissions |
| `404` | Not Found | Resource doesn't exist |
| `409` | Conflict | Execution already running |
| `422` | Unprocessable Entity | Invalid workflow DAG |
| `429` | Too Many Requests | Rate limit exceeded |
| `500` | Internal Server Error | Server error |
| `503` | Service Unavailable | Queue/Database unavailable |

---

## Response Format

### Success Response (Single Resource)

```json
{
  "status": "success",
  "data": {
    "id": "wf_12345",
    "name": "Daily Report",
    "created_at": "2026-05-09T10:30:45Z"
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

### Success Response (List)

```json
{
  "status": "success",
  "data": [
    { "id": "wf_001", "name": "Workflow 1" },
    { "id": "wf_002", "name": "Workflow 2" }
  ],
  "pagination": {
    "total": 50,
    "page": 1,
    "per_page": 20,
    "total_pages": 3
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

### Metadata

- `timestamp` - Server time when response was generated
- `path` - Request path (for errors)
- `request_id` - Unique identifier for tracing

---

## Rate Limiting

```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1620000000
```

**Default Limits:**
- Authenticated users: 1000 requests/hour
- Admin users: 5000 requests/hour

---

## API Endpoints

---

## Authentication Endpoints

### 1. Sign Up

```http
POST /api/v1/auth/signup
Content-Type: application/json
Authorization: none
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "first_name": "John",
  "last_name": "Doe"
}
```

**Response (201 Created):**
```json
{
  "status": "success",
  "data": {
    "id": "usr_12345",
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "created_at": "2026-05-09T10:30:45Z"
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

**Validation Rules:**
- Email must be valid and unique
- Password: min 8 chars, 1 uppercase, 1 number, 1 special char
- First/Last name: 1-50 characters

---

### 2. Login

```http
POST /api/v1/auth/login
Content-Type: application/json
Authorization: none
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!"
}
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expires_in": 3600,
    "token_type": "Bearer",
    "user": {
      "id": "usr_12345",
      "email": "user@example.com",
      "first_name": "John",
      "last_name": "Doe"
    }
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

**Error Responses:**
- `401 Unauthorized` - Invalid email/password
- `429 Too Many Requests` - Too many failed login attempts (5+ in 15 min)

---

### 3. Logout

```http
POST /api/v1/auth/logout
Authorization: Bearer <access_token>
```

**Response (204 No Content):**
```
(Empty body)
```

**Action:** Invalidate refresh token in database

---

### 4. Refresh Token

```http
POST /api/v1/auth/refresh
Content-Type: application/json
```

**Request Body:**
```json
{
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expires_in": 3600,
    "token_type": "Bearer"
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

---

### 5. Verify Token

```http
GET /api/v1/auth/verify
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": {
    "valid": true,
    "user_id": "usr_12345",
    "email": "user@example.com",
    "expires_in": 3500
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

---

## User Management Endpoints

### 1. Get Current User Profile

```http
GET /api/v1/users/me
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": {
    "id": "usr_12345",
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "avatar_url": "https://...",
    "created_at": "2026-05-09T10:30:45Z",
    "updated_at": "2026-05-09T10:30:45Z"
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

---

### 2. Update User Profile

```http
PATCH /api/v1/users/me
Content-Type: application/json
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "first_name": "John",
  "last_name": "Smith",
  "avatar_url": "https://..."
}
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": {
    "id": "usr_12345",
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Smith",
    "updated_at": "2026-05-09T10:35:20Z"
  },
  "timestamp": "2026-05-09T10:35:20Z"
}
```

---

### 3. Change Password

```http
PATCH /api/v1/users/me/password
Content-Type: application/json
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "current_password": "OldPassword123!",
  "new_password": "NewPassword456!"
}
```

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Password updated successfully",
  "timestamp": "2026-05-09T10:35:20Z"
}
```

---

### 4. Delete Account

```http
DELETE /api/v1/users/me
Authorization: Bearer <access_token>
```

**Request Body (optional):**
```json
{
  "password": "CurrentPassword123!"
}
```

**Response (204 No Content):**
```
(Empty body)
```

---

## Workflow Endpoints

### 1. Create Workflow

```http
POST /api/v1/workflows
Content-Type: application/json
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "name": "Daily Report Generation",
  "description": "Generates and sends daily reports",
  "dag": {
    "nodes": [
      {
        "id": "1",
        "type": "trigger:webhook",
        "config": {}
      },
      {
        "id": "2",
        "type": "http",
        "config": {
          "method": "GET",
          "url": "https://api.example.com/data",
          "headers": {}
        }
      },
      {
        "id": "3",
        "type": "condition",
        "config": {
          "expression": "ctx.status == 200"
        }
      },
      {
        "id": "4",
        "type": "notify",
        "config": {
          "email": "admin@example.com",
          "subject": "Daily Report"
        }
      }
    ],
    "edges": [
      { "from": "1", "to": "2" },
      { "from": "2", "to": "3" },
      { "from": "3", "to": "4", "condition": "true" }
    ]
  },
  "tags": ["daily", "report"],
  "enabled": true
}
```

**Response (201 Created):**
```json
{
  "status": "success",
  "data": {
    "id": "wf_12345",
    "user_id": "usr_12345",
    "name": "Daily Report Generation",
    "description": "Generates and sends daily reports",
    "dag": { ... },
    "tags": ["daily", "report"],
    "enabled": true,
    "version": 1,
    "created_at": "2026-05-09T10:30:45Z",
    "updated_at": "2026-05-09T10:30:45Z"
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

**Validation:**
- DAG must be a valid directed acyclic graph (no cycles)
- All node IDs must be unique
- All edge references must exist
- Name: 1-200 characters

---

### 2. List Workflows

```http
GET /api/v1/workflows?page=1&per_page=20&status=enabled&tags=daily
Authorization: Bearer <access_token>
```

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | integer | 1 | Page number for pagination |
| `per_page` | integer | 20 | Items per page (max 100) |
| `status` | string | - | Filter: `enabled`, `disabled`, `all` |
| `tags` | string | - | Comma-separated tags to filter |
| `search` | string | - | Search by name or description |
| `sort_by` | string | `created_at` | Sort field: `name`, `created_at`, `updated_at` |
| `sort_order` | string | `desc` | `asc` or `desc` |

**Response (200 OK):**
```json
{
  "status": "success",
  "data": [
    {
      "id": "wf_12345",
      "name": "Daily Report Generation",
      "description": "Generates and sends daily reports",
      "enabled": true,
      "version": 1,
      "execution_count": 45,
      "created_at": "2026-05-09T10:30:45Z",
      "updated_at": "2026-05-09T10:30:45Z"
    }
  ],
  "pagination": {
    "total": 50,
    "page": 1,
    "per_page": 20,
    "total_pages": 3
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

---

### 3. Get Workflow Details

```http
GET /api/v1/workflows/{workflow_id}
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": {
    "id": "wf_12345",
    "user_id": "usr_12345",
    "name": "Daily Report Generation",
    "description": "Generates and sends daily reports",
    "dag": { ... },
    "tags": ["daily", "report"],
    "enabled": true,
    "version": 1,
    "execution_count": 45,
    "created_at": "2026-05-09T10:30:45Z",
    "updated_at": "2026-05-09T10:30:45Z"
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

---

### 4. Update Workflow

```http
PUT /api/v1/workflows/{workflow_id}
Content-Type: application/json
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "name": "Updated Daily Report",
  "description": "Updated description",
  "dag": { ... },
  "tags": ["daily", "report", "critical"],
  "enabled": true
}
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": {
    "id": "wf_12345",
    "name": "Updated Daily Report",
    "version": 2,
    "updated_at": "2026-05-09T10:35:20Z",
    ...
  },
  "timestamp": "2026-05-09T10:35:20Z"
}
```

---

### 5. Delete Workflow

```http
DELETE /api/v1/workflows/{workflow_id}
Authorization: Bearer <access_token>
```

**Response (204 No Content):**
```
(Empty body)
```

**Note:** Only allowed if no active executions exist.

---

### 6. Validate Workflow DAG

```http
POST /api/v1/workflows/validate
Content-Type: application/json
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "dag": {
    "nodes": [...],
    "edges": [...]
  }
}
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": {
    "valid": true,
    "errors": [],
    "warnings": []
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

**Validation Errors Example:**
```json
{
  "status": "success",
  "data": {
    "valid": false,
    "errors": [
      "Node '2' references non-existent node '3'",
      "DAG contains cycle: 1 -> 2 -> 1"
    ],
    "warnings": [
      "Node '4' is unreachable"
    ]
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

---

## Execution Endpoints

### 1. Create Execution (Manual Trigger)

```http
POST /api/v1/workflows/{workflow_id}/executions
Content-Type: application/json
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "context": {
    "custom_param_1": "value1",
    "custom_param_2": "value2"
  }
}
```

**Response (201 Created):**
```json
{
  "status": "success",
  "data": {
    "id": "exe_12345",
    "workflow_id": "wf_12345",
    "status": "CREATED",
    "created_at": "2026-05-09T10:30:45Z",
    "started_at": null,
    "ended_at": null,
    "context": {
      "custom_param_1": "value1",
      "custom_param_2": "value2"
    }
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

**Error Case (409 Conflict):**
```json
{
  "status": "error",
  "code": "EXECUTION_IN_PROGRESS",
  "message": "Another execution is already running for this workflow",
  "timestamp": "2026-05-09T10:30:45Z"
}
```

---

### 2. List Executions

```http
GET /api/v1/workflows/{workflow_id}/executions?page=1&per_page=20&status=RUNNING
Authorization: Bearer <access_token>
```

**Query Parameters:**
| Parameter | Type | Default |
|-----------|------|---------|
| `page` | integer | 1 |
| `per_page` | integer | 20 |
| `status` | string | - |
| `start_date` | string (ISO8601) | - |
| `end_date` | string (ISO8601) | - |

**Valid Status Values:**
`CREATED`, `RUNNING`, `PAUSED`, `RESUMED`, `SUCCESS`, `FAILED`, `STOPPED`

**Response (200 OK):**
```json
{
  "status": "success",
  "data": [
    {
      "id": "exe_12345",
      "workflow_id": "wf_12345",
      "status": "SUCCESS",
      "duration_seconds": 245,
      "created_at": "2026-05-09T10:30:45Z",
      "started_at": "2026-05-09T10:30:50Z",
      "ended_at": "2026-05-09T10:35:15Z",
      "paused_count": 0,
      "retry_count": 0
    }
  ],
  "pagination": {
    "total": 100,
    "page": 1,
    "per_page": 20,
    "total_pages": 5
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

---

### 3. Get Execution Details

```http
GET /api/v1/executions/{execution_id}
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": {
    "id": "exe_12345",
    "workflow_id": "wf_12345",
    "user_id": "usr_12345",
    "status": "RUNNING",
    "created_at": "2026-05-09T10:30:45Z",
    "started_at": "2026-05-09T10:30:50Z",
    "ended_at": null,
    "paused_at": null,
    "stopped_at": null,
    "context": { ... },
    "current_node_id": "3",
    "paused_count": 1,
    "retry_count": 0,
    "node_executions": [
      {
        "node_id": "1",
        "status": "SUCCESS",
        "started_at": "2026-05-09T10:30:50Z",
        "ended_at": "2026-05-09T10:31:00Z",
        "duration_seconds": 10,
        "retry_count": 0,
        "output": { ... }
      },
      {
        "node_id": "2",
        "status": "SUCCESS",
        "started_at": "2026-05-09T10:31:00Z",
        "ended_at": "2026-05-09T10:32:30Z",
        "duration_seconds": 90,
        "retry_count": 1,
        "output": { ... }
      },
      {
        "node_id": "3",
        "status": "RUNNING",
        "started_at": "2026-05-09T10:32:30Z",
        "ended_at": null,
        "duration_seconds": 45,
        "retry_count": 0,
        "output": null
      }
    ]
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

---

### 4. Pause Execution

```http
PATCH /api/v1/executions/{execution_id}/pause
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": {
    "id": "exe_12345",
    "status": "PAUSED",
    "paused_at": "2026-05-09T10:35:20Z",
    "current_node_id": "3",
    "message": "Execution paused successfully"
  },
  "timestamp": "2026-05-09T10:35:20Z"
}
```

**Error Cases:**
- `400 Bad Request` - Execution is not in RUNNING state
- `404 Not Found` - Execution doesn't exist

---

### 5. Resume Execution

```http
PATCH /api/v1/executions/{execution_id}/resume
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": {
    "id": "exe_12345",
    "status": "RUNNING",
    "resumed_at": "2026-05-09T10:40:00Z",
    "message": "Execution resumed successfully"
  },
  "timestamp": "2026-05-09T10:40:00Z"
}
```

---

### 6. Stop Execution

```http
PATCH /api/v1/executions/{execution_id}/stop
Authorization: Bearer <access_token>
```

**Request Body (optional):**
```json
{
  "reason": "User requested termination"
}
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": {
    "id": "exe_12345",
    "status": "STOPPED",
    "stopped_at": "2026-05-09T10:35:20Z",
    "reason": "User requested termination",
    "message": "Execution stopped successfully"
  },
  "timestamp": "2026-05-09T10:35:20Z"
}
```

---

### 7. Retry Execution

```http
POST /api/v1/executions/{execution_id}/retry
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "from_node_id": "3"
}
```

**Response (201 Created):**
```json
{
  "status": "success",
  "data": {
    "id": "exe_54321",
    "workflow_id": "wf_12345",
    "status": "CREATED",
    "previous_execution_id": "exe_12345",
    "retry_from_node": "3",
    "created_at": "2026-05-09T10:35:20Z"
  },
  "timestamp": "2026-05-09T10:35:20Z"
}
```

---

## Trigger Endpoints

### 1. Create Trigger

```http
POST /api/v1/workflows/{workflow_id}/triggers
Content-Type: application/json
Authorization: Bearer <access_token>
```

**Request Body (Webhook):**
```json
{
  "type": "webhook",
  "config": {
    "path": "/daily-report",
    "methods": ["POST", "GET"]
  }
}
```

**Request Body (Cron):**
```json
{
  "type": "cron",
  "config": {
    "cron_expression": "0 8 * * *",
    "timezone": "UTC"
  }
}
```

**Response (201 Created):**
```json
{
  "status": "success",
  "data": {
    "id": "trg_12345",
    "workflow_id": "wf_12345",
    "type": "webhook",
    "config": {
      "path": "/daily-report",
      "methods": ["POST", "GET"],
      "webhook_url": "https://api.flow.local/webhooks/trg_12345",
      "webhook_secret": "sec_abc123def456"
    },
    "enabled": true,
    "created_at": "2026-05-09T10:30:45Z"
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

---

### 2. List Triggers

```http
GET /api/v1/workflows/{workflow_id}/triggers
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": [
    {
      "id": "trg_12345",
      "workflow_id": "wf_12345",
      "type": "webhook",
      "enabled": true,
      "created_at": "2026-05-09T10:30:45Z"
    }
  ],
  "pagination": {
    "total": 2,
    "page": 1,
    "per_page": 20,
    "total_pages": 1
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

---

### 3. Update Trigger

```http
PATCH /api/v1/workflows/{workflow_id}/triggers/{trigger_id}
Content-Type: application/json
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "config": {
    "cron_expression": "0 9 * * *"
  },
  "enabled": true
}
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": {
    "id": "trg_12345",
    "workflow_id": "wf_12345",
    "type": "cron",
    "config": {
      "cron_expression": "0 9 * * *",
      "timezone": "UTC"
    },
    "enabled": true,
    "updated_at": "2026-05-09T10:35:20Z"
  },
  "timestamp": "2026-05-09T10:35:20Z"
}
```

---

### 4. Delete Trigger

```http
DELETE /api/v1/workflows/{workflow_id}/triggers/{trigger_id}
Authorization: Bearer <access_token>
```

**Response (204 No Content):**
```
(Empty body)
```

---

### 5. Test Webhook Trigger

```http
POST /api/v1/workflows/{workflow_id}/triggers/{trigger_id}/test
Content-Type: application/json
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "payload": {
    "test_data": "example"
  }
}
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": {
    "execution_id": "exe_99999",
    "triggered_at": "2026-05-09T10:35:20Z",
    "message": "Test execution created successfully"
  },
  "timestamp": "2026-05-09T10:35:20Z"
}
```

---

## Monitoring & Logs Endpoints

### 1. Get Execution Logs

```http
GET /api/v1/executions/{execution_id}/logs?node_id=2&level=INFO&page=1
Authorization: Bearer <access_token>
```

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `node_id` | string | Filter by node ID |
| `level` | string | `DEBUG`, `INFO`, `WARN`, `ERROR` |
| `page` | integer | Page number |
| `per_page` | integer | Items per page (max 100) |

**Response (200 OK):**
```json
{
  "status": "success",
  "data": [
    {
      "id": "log_001",
      "execution_id": "exe_12345",
      "node_id": "2",
      "level": "INFO",
      "message": "Node execution started",
      "timestamp": "2026-05-09T10:31:00Z"
    },
    {
      "id": "log_002",
      "execution_id": "exe_12345",
      "node_id": "2",
      "level": "INFO",
      "message": "HTTP request completed: status=200",
      "timestamp": "2026-05-09T10:32:25Z"
    }
  ],
  "pagination": {
    "total": 45,
    "page": 1,
    "per_page": 20,
    "total_pages": 3
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

---

### 2. Get Execution Metrics

```http
GET /api/v1/executions/{execution_id}/metrics
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": {
    "execution_id": "exe_12345",
    "workflow_id": "wf_12345",
    "total_duration_seconds": 245,
    "node_count": 4,
    "successful_nodes": 3,
    "failed_nodes": 0,
    "retry_count": 1,
    "pause_count": 1,
    "node_metrics": [
      {
        "node_id": "1",
        "type": "trigger:webhook",
        "status": "SUCCESS",
        "duration_seconds": 0,
        "retry_count": 0
      },
      {
        "node_id": "2",
        "type": "http",
        "status": "SUCCESS",
        "duration_seconds": 90,
        "retry_count": 1
      },
      {
        "node_id": "3",
        "type": "condition",
        "status": "SUCCESS",
        "duration_seconds": 2,
        "retry_count": 0
      },
      {
        "node_id": "4",
        "type": "notify",
        "status": "SUCCESS",
        "duration_seconds": 5,
        "retry_count": 0
      }
    ]
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

---

### 3. Workflow Statistics

```http
GET /api/v1/workflows/{workflow_id}/stats
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": {
    "workflow_id": "wf_12345",
    "total_executions": 50,
    "successful_executions": 45,
    "failed_executions": 3,
    "stopped_executions": 2,
    "average_duration_seconds": 240,
    "success_rate": 90.0,
    "last_execution": {
      "id": "exe_12345",
      "status": "SUCCESS",
      "completed_at": "2026-05-09T10:35:15Z"
    },
    "executions_last_24h": 5,
    "executions_last_7d": 25
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

---

### 4. System Health

```http
GET /api/v1/health
Authorization: none
```

**Response (200 OK):**
```json
{
  "status": "success",
  "data": {
    "service": "flow-api",
    "version": "1.0.0",
    "uptime_seconds": 86400,
    "components": {
      "database": "healthy",
      "queue": "healthy",
      "cache": "healthy"
    },
    "timestamp": "2026-05-09T10:30:45Z"
  }
}
```

---

## Webhooks

### Webhook Events

The system can send events to external webhooks configured in workflows.

**Webhook Request Format:**

```http
POST {webhook_url}
Content-Type: application/json
X-Flow-Signature: sha256=abc123...
X-Flow-Event: execution.started
X-Flow-Delivery-ID: deliv_12345
```

**Request Body:**
```json
{
  "event": "execution.started",
  "delivery_id": "deliv_12345",
  "timestamp": "2026-05-09T10:30:45Z",
  "data": {
    "execution_id": "exe_12345",
    "workflow_id": "wf_12345",
    "status": "RUNNING",
    "started_at": "2026-05-09T10:30:50Z"
  }
}
```

### Webhook Events List

| Event | Trigger | Data |
|-------|---------|------|
| `execution.started` | Execution starts | execution_id, workflow_id, started_at |
| `execution.paused` | Execution paused | execution_id, paused_at, current_node_id |
| `execution.resumed` | Execution resumed | execution_id, resumed_at |
| `execution.completed` | Execution completed | execution_id, status, ended_at, duration_seconds |
| `execution.failed` | Execution failed | execution_id, error, node_id |
| `execution.stopped` | Execution stopped | execution_id, stopped_at, reason |
| `node.started` | Node execution starts | execution_id, node_id, started_at |
| `node.completed` | Node execution completes | execution_id, node_id, status, output |
| `node.failed` | Node execution fails | execution_id, node_id, error, retry_count |

---

## WebSocket Events (Optional Real-Time Updates)

### Connection

```javascript
ws = new WebSocket('wss://api.flow.local/ws?token=<access_token>');

ws.onmessage = function(event) {
  const message = JSON.parse(event.data);
  // Handle message
};
```

### Subscribe to Execution Updates

```javascript
ws.send(JSON.stringify({
  action: 'subscribe',
  event_type: 'execution',
  execution_id: 'exe_12345'
}));
```

### Message Format

```json
{
  "type": "execution.updated",
  "execution_id": "exe_12345",
  "data": {
    "status": "RUNNING",
    "current_node_id": "3"
  },
  "timestamp": "2026-05-09T10:30:45Z"
}
```

---

## API Pagination

All list endpoints support pagination:

**Query Parameters:**
- `page` - Page number (default: 1)
- `per_page` - Items per page (default: 20, max: 100)

**Response Includes:**
```json
{
  "pagination": {
    "total": 150,
    "page": 1,
    "per_page": 20,
    "total_pages": 8
  }
}
```

---

## API Versioning

Current version: `v1`

**URL Format:** `/api/v1/...`

Future versions will maintain backward compatibility with deprecation notices.

---

## Security Considerations

1. **HTTPS Only** - All production requests must use HTTPS
2. **JWT Expiration** - Access tokens expire in 1 hour
3. **CORS** - Configured for frontend domain
4. **Request Validation** - All inputs validated server-side
5. **Rate Limiting** - Applied per user/IP
6. **Webhook Signatures** - All webhooks include HMAC signature
7. **Audit Logging** - All actions logged for compliance

---

## Implementation Notes

1. **Idempotency** - All POST/PATCH endpoints support `Idempotency-Key` header
2. **Bulk Operations** - Consider implementing batch endpoints for efficiency
3. **Async Responses** - Long-running operations may return 202 Accepted
4. **Caching** - GET endpoints can be cached (except real-time data)

---

**Document Version:** 1.0  
**Status:** Ready for Backend Development  
**Next Review:** After backend implementation sprint 1
