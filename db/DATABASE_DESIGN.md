# FLOW – Database Design Document
## Complete Database Schema Specification

**Document Version:** 1.0  
**Status:** Ready for Implementation  
**Last Updated:** May 9, 2026  
**Database System:** PostgreSQL 14+

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Entity-Relationship Diagram](#entity-relationship-diagram)
3. [Table Specifications](#table-specifications)
4. [Indexes & Performance](#indexes--performance)
5. [Constraints & Relationships](#constraints--relationships)
6. [Migration Strategy](#migration-strategy)
7. [Backup & Recovery](#backup--recovery)

---

## Overview

### Design Principles

1. **Normalization** - 3NF (Third Normal Form) for data integrity
2. **ACID Compliance** - Transactional consistency
3. **Performance** - Strategic indexing for query optimization
4. **Scalability** - Partitioning strategy for large tables
5. **Auditability** - Comprehensive audit trail
6. **Data Integrity** - Foreign keys, constraints, triggers

### Database Configuration

```sql
-- Character Set: UTF-8
-- Collation: en_US.UTF-8
-- Timezone: UTC
-- Max Connections: 100+
-- Connection Pool: 20-50 (application level)
```

---

## Entity-Relationship Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                    FLOW DATABASE SCHEMA                         │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘

                          ┌──────────────┐
                          │    users     │
                          │──────────────│
                          │ id (PK)      │
                          │ email (UQ)   │
                          │ password     │
                          │ first_name   │
                          │ last_name    │
                          │ avatar_url   │
                          │ created_at   │
                          │ updated_at   │
                          │ deleted_at   │
                          └──────┬───────┘
                                 │ 1
                                 │
                    ┌────────────┴────────────┐
                    │ 1                      │ 1
                    ▼ N                      ▼ N
          ┌──────────────────┐      ┌──────────────────┐
          │    workflows     │      │  refresh_tokens  │
          │──────────────────│      │──────────────────│
          │ id (PK)          │      │ id (PK)          │
          │ user_id (FK)     │      │ user_id (FK)     │
          │ name             │      │ token            │
          │ description      │      │ expires_at       │
          │ dag_json         │      │ created_at       │
          │ status           │      │ revoked_at       │
          │ version          │      └──────────────────┘
          │ tags             │
          │ enabled          │
          │ created_at       │
          │ updated_at       │
          │ deleted_at       │
          └────────┬─────────┘
                   │ 1
                   │
          ┌────────┴─────────┐
          │ 1                │ 1
          ▼ N                ▼ N
    ┌──────────────────┐  ┌──────────────────┐
    │   executions     │  │    triggers      │
    │──────────────────│  │──────────────────│
    │ id (PK)          │  │ id (PK)          │
    │ workflow_id (FK) │  │ workflow_id (FK) │
    │ user_id (FK)     │  │ type             │
    │ status           │  │ config_json      │
    │ started_at       │  │ enabled          │
    │ ended_at         │  │ webhook_url      │
    │ paused_at        │  │ webhook_secret   │
    │ stopped_at       │  │ created_at       │
    │ current_node_id  │  │ updated_at       │
    │ paused_count     │  │ deleted_at       │
    │ retry_count      │  └──────────────────┘
    │ context_json     │
    │ error            │
    │ created_at       │
    │ updated_at       │
    └────────┬─────────┘
             │ 1
             │
    ┌────────┴──────────────┐
    │ 1                    │ 1
    ▼ N                    ▼ N
┌──────────────────┐  ┌──────────────────┐
│ node_executions  │  │ execution_events │
│──────────────────│  │──────────────────│
│ id (PK)          │  │ id (PK)          │
│ execution_id(FK) │  │ execution_id(FK) │
│ node_id          │  │ event_type       │
│ status           │  │ data_json        │
│ started_at       │  │ created_at       │
│ ended_at         │  └──────────────────┘
│ duration_ms      │
│ input_json       │
│ output_json      │
│ error            │
│ retry_count      │
│ created_at       │
└──────────────────┘
             │ 1
             │
             ▼ N
    ┌──────────────────┐
    │  node_logs       │
    │──────────────────│
    │ id (PK)          │
    │ execution_id(FK) │
    │ node_id          │
    │ level            │
    │ message          │
    │ context_json     │
    │ created_at       │
    └──────────────────┘

┌──────────────────────────────────────────────────┐
│            AUDIT & SECURITY TABLES              │
├──────────────────────────────────────────────────┤
│                                                  │
│  ┌──────────────────┐     ┌──────────────────┐  │
│  │   audit_logs     │     │ failed_login_logs│  │
│  │──────────────────│     │──────────────────│  │
│  │ id (PK)          │     │ id (PK)          │  │
│  │ user_id (FK)     │     │ user_id (FK)     │  │
│  │ action_type      │     │ email            │  │
│  │ resource_type    │     │ ip_address       │  │
│  │ resource_id      │     │ reason           │  │
│  │ changes_json     │     │ created_at       │  │
│  │ ip_address       │     └──────────────────┘  │
│  │ user_agent       │                           │
│  │ created_at       │                           │
│  └──────────────────┘                           │
│                                                  │
└──────────────────────────────────────────────────┘
```

---

## Table Specifications

### 1. Users Table

**Purpose:** Store user account information and authentication details

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT true,
    email_verified BOOLEAN DEFAULT false,
    email_verified_at TIMESTAMP WITH TIME ZONE,
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE
);

-- Indexes
CREATE INDEX idx_users_email ON users(email) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_created_at ON users(created_at);
CREATE INDEX idx_users_is_active ON users(is_active) WHERE deleted_at IS NULL;
```

**Fields:**
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique user identifier |
| `email` | VARCHAR(255) | NOT NULL, UNIQUE | Email address (login credential) |
| `password_hash` | VARCHAR(255) | NOT NULL | Bcrypt hashed password |
| `first_name` | VARCHAR(100) | - | User's first name |
| `last_name` | VARCHAR(100) | - | User's last name |
| `avatar_url` | TEXT | - | URL to user's avatar image |
| `is_active` | BOOLEAN | DEFAULT true | Account active status |
| `email_verified` | BOOLEAN | DEFAULT false | Email verification status |
| `email_verified_at` | TIMESTAMP | - | When email was verified |
| `last_login_at` | TIMESTAMP | - | Last successful login time |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Account creation timestamp |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | Last update timestamp |
| `deleted_at` | TIMESTAMP | - | Soft delete timestamp |

---

### 2. Refresh Tokens Table

**Purpose:** Store refresh tokens for extended session management

```sql
CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(500) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    revoked_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);
CREATE INDEX idx_refresh_tokens_revoked ON refresh_tokens(revoked_at);
```

**Fields:**
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY | Token record ID |
| `user_id` | UUID | NOT NULL, FK | Reference to user |
| `token` | VARCHAR(500) | NOT NULL, UNIQUE | Refresh token value |
| `expires_at` | TIMESTAMP | NOT NULL | Token expiration time |
| `revoked_at` | TIMESTAMP | - | When token was revoked |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Token creation time |

---

### 3. Workflows Table

**Purpose:** Store workflow definitions and metadata

```sql
CREATE TABLE workflows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    dag_json JSONB NOT NULL,
    status VARCHAR(50) DEFAULT 'ENABLED',
    version INT NOT NULL DEFAULT 1,
    tags TEXT[] DEFAULT ARRAY[]::TEXT[],
    enabled BOOLEAN DEFAULT true,
    execution_count INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE
);

-- Indexes
CREATE INDEX idx_workflows_user_id ON workflows(user_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_workflows_enabled ON workflows(enabled) WHERE deleted_at IS NULL;
CREATE INDEX idx_workflows_created_at ON workflows(created_at);
CREATE INDEX idx_workflows_tags ON workflows USING GIN(tags) WHERE deleted_at IS NULL;
CREATE INDEX idx_workflows_name ON workflows(name) WHERE deleted_at IS NULL;
```

**Fields:**
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique workflow ID |
| `user_id` | UUID | NOT NULL, FK | Owner of workflow |
| `name` | VARCHAR(200) | NOT NULL | Workflow name |
| `description` | TEXT | - | Workflow description |
| `dag_json` | JSONB | NOT NULL | DAG definition (nodes & edges) |
| `status` | VARCHAR(50) | - | ENABLED, DISABLED |
| `version` | INT | DEFAULT 1 | Schema version number |
| `tags` | TEXT[] | - | Array of tags for filtering |
| `enabled` | BOOLEAN | DEFAULT true | Is workflow active |
| `execution_count` | INT | - | Total execution count |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Creation timestamp |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | Last update timestamp |
| `deleted_at` | TIMESTAMP | - | Soft delete timestamp |

**DAG JSON Structure:**
```json
{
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
        "url": "https://api.example.com"
      }
    }
  ],
  "edges": [
    {
      "from": "1",
      "to": "2",
      "condition": null
    }
  ]
}
```

---

### 4. Executions Table

**Purpose:** Track workflow execution instances

```sql
CREATE TABLE executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_id UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL DEFAULT 'CREATED',
    context_json JSONB DEFAULT '{}',
    error TEXT,
    started_at TIMESTAMP WITH TIME ZONE,
    ended_at TIMESTAMP WITH TIME ZONE,
    paused_at TIMESTAMP WITH TIME ZONE,
    resumed_at TIMESTAMP WITH TIME ZONE,
    stopped_at TIMESTAMP WITH TIME ZONE,
    current_node_id VARCHAR(100),
    paused_count INT DEFAULT 0,
    retry_count INT DEFAULT 0,
    duration_ms INT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_executions_workflow_id ON executions(workflow_id);
CREATE INDEX idx_executions_user_id ON executions(user_id);
CREATE INDEX idx_executions_status ON executions(status);
CREATE INDEX idx_executions_created_at ON executions(created_at);
CREATE INDEX idx_executions_workflow_status ON executions(workflow_id, status);
```

**Fields:**
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique execution ID |
| `workflow_id` | UUID | NOT NULL, FK | Reference to workflow |
| `user_id` | UUID | NOT NULL, FK | User who triggered execution |
| `status` | VARCHAR(50) | NOT NULL | CREATED, RUNNING, PAUSED, RESUMED, SUCCESS, FAILED, STOPPED |
| `context_json` | JSONB | - | Execution context data |
| `error` | TEXT | - | Error message if failed |
| `started_at` | TIMESTAMP | - | When execution started |
| `ended_at` | TIMESTAMP | - | When execution ended |
| `paused_at` | TIMESTAMP | - | When execution was paused |
| `resumed_at` | TIMESTAMP | - | When execution was resumed |
| `stopped_at` | TIMESTAMP | - | When execution was stopped |
| `current_node_id` | VARCHAR(100) | - | Currently executing node ID |
| `paused_count` | INT | DEFAULT 0 | Number of pauses |
| `retry_count` | INT | DEFAULT 0 | Number of retries |
| `duration_ms` | INT | - | Total execution duration in ms |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Creation timestamp |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | Last update timestamp |

**Status Transitions:**
```
CREATED → RUNNING → [PAUSED → RESUMED → RUNNING]* → [SUCCESS | FAILED | STOPPED]
```

---

### 5. Node Executions Table

**Purpose:** Track individual node execution within an execution

```sql
CREATE TABLE node_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    execution_id UUID NOT NULL REFERENCES executions(id) ON DELETE CASCADE,
    node_id VARCHAR(100) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    input_json JSONB,
    output_json JSONB,
    error TEXT,
    started_at TIMESTAMP WITH TIME ZONE,
    ended_at TIMESTAMP WITH TIME ZONE,
    duration_ms INT,
    retry_count INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT unique_node_per_execution UNIQUE (execution_id, node_id)
);

-- Indexes
CREATE INDEX idx_node_executions_execution_id ON node_executions(execution_id);
CREATE INDEX idx_node_executions_status ON node_executions(status);
CREATE INDEX idx_node_executions_created_at ON node_executions(created_at);
```

**Fields:**
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique record ID |
| `execution_id` | UUID | NOT NULL, FK | Reference to execution |
| `node_id` | VARCHAR(100) | NOT NULL | Node ID from DAG |
| `status` | VARCHAR(50) | NOT NULL | PENDING, RUNNING, SUCCESS, FAILED, SKIPPED |
| `input_json` | JSONB | - | Input data for node |
| `output_json` | JSONB | - | Output data from node |
| `error` | TEXT | - | Error message if failed |
| `started_at` | TIMESTAMP | - | When node started executing |
| `ended_at` | TIMESTAMP | - | When node finished |
| `duration_ms` | INT | - | Node execution duration in ms |
| `retry_count` | INT | DEFAULT 0 | Number of retries for this node |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Record creation time |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | Last update time |

---

### 6. Execution Events Table

**Purpose:** Track all state changes and events during execution

```sql
CREATE TABLE execution_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    execution_id UUID NOT NULL REFERENCES executions(id) ON DELETE CASCADE,
    event_type VARCHAR(100) NOT NULL,
    data_json JSONB,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_execution_events_execution_id ON execution_events(execution_id);
CREATE INDEX idx_execution_events_event_type ON execution_events(event_type);
CREATE INDEX idx_execution_events_created_at ON execution_events(created_at);
```

**Fields:**
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique event ID |
| `execution_id` | UUID | NOT NULL, FK | Reference to execution |
| `event_type` | VARCHAR(100) | NOT NULL | Event type (e.g., PAUSED, RESUMED, STOPPED) |
| `data_json` | JSONB | - | Event-specific data |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Event timestamp |

**Event Types:**
- `EXECUTION_STARTED`
- `EXECUTION_PAUSED`
- `EXECUTION_RESUMED`
- `EXECUTION_COMPLETED`
- `EXECUTION_FAILED`
- `EXECUTION_STOPPED`
- `NODE_STARTED`
- `NODE_COMPLETED`
- `NODE_FAILED`
- `RETRY_STARTED`

---

### 7. Node Logs Table

**Purpose:** Store detailed logs for each node execution

```sql
CREATE TABLE node_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    execution_id UUID NOT NULL REFERENCES executions(id) ON DELETE CASCADE,
    node_id VARCHAR(100) NOT NULL,
    level VARCHAR(20) NOT NULL,
    message TEXT NOT NULL,
    context_json JSONB,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_node_logs_execution_id ON node_logs(execution_id);
CREATE INDEX idx_node_logs_node_id ON node_logs(node_id);
CREATE INDEX idx_node_logs_level ON node_logs(level);
CREATE INDEX idx_node_logs_created_at ON node_logs(created_at);
CREATE INDEX idx_node_logs_execution_node ON node_logs(execution_id, node_id);
```

**Fields:**
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique log entry ID |
| `execution_id` | UUID | NOT NULL, FK | Reference to execution |
| `node_id` | VARCHAR(100) | NOT NULL | Node ID |
| `level` | VARCHAR(20) | NOT NULL | Log level (DEBUG, INFO, WARN, ERROR) |
| `message` | TEXT | NOT NULL | Log message |
| `context_json` | JSONB | - | Contextual data for troubleshooting |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Log timestamp |

---

### 8. Triggers Table

**Purpose:** Store workflow trigger configurations (webhooks, cron)

```sql
CREATE TABLE triggers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_id UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    config_json JSONB NOT NULL,
    enabled BOOLEAN DEFAULT true,
    webhook_url VARCHAR(500),
    webhook_secret VARCHAR(255),
    last_triggered_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE
);

-- Indexes
CREATE INDEX idx_triggers_workflow_id ON triggers(workflow_id);
CREATE INDEX idx_triggers_type ON triggers(type);
CREATE INDEX idx_triggers_enabled ON triggers(enabled);
```

**Fields:**
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique trigger ID |
| `workflow_id` | UUID | NOT NULL, FK | Reference to workflow |
| `type` | VARCHAR(50) | NOT NULL | webhook, cron, manual |
| `config_json` | JSONB | NOT NULL | Trigger-specific config |
| `enabled` | BOOLEAN | DEFAULT true | Is trigger active |
| `webhook_url` | VARCHAR(500) | - | Generated webhook URL |
| `webhook_secret` | VARCHAR(255) | - | HMAC secret for webhook |
| `last_triggered_at` | TIMESTAMP | - | Last execution time |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Creation time |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | Last update time |
| `deleted_at` | TIMESTAMP | - | Soft delete time |

**Webhook Config JSON:**
```json
{
  "methods": ["POST", "GET"],
  "path": "/webhook/abc123"
}
```

**Cron Config JSON:**
```json
{
  "cron_expression": "0 8 * * *",
  "timezone": "UTC"
}
```

---

### 9. Audit Logs Table

**Purpose:** Track all user actions for compliance and debugging

```sql
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action_type VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id VARCHAR(255),
    changes_json JSONB,
    ip_address INET,
    user_agent TEXT,
    status VARCHAR(20) DEFAULT 'SUCCESS',
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_resource_type ON audit_logs(resource_type);
CREATE INDEX idx_audit_logs_action_type ON audit_logs(action_type);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX idx_audit_logs_user_action ON audit_logs(user_id, action_type);
```

**Fields:**
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique audit entry ID |
| `user_id` | UUID | FK | User who performed action |
| `action_type` | VARCHAR(100) | NOT NULL | CREATE, UPDATE, DELETE, LOGIN, LOGOUT |
| `resource_type` | VARCHAR(100) | NOT NULL | workflow, execution, trigger, user |
| `resource_id` | VARCHAR(255) | - | ID of modified resource |
| `changes_json` | JSONB | - | Before/after values |
| `ip_address` | INET | - | Client IP address |
| `user_agent` | TEXT | - | Browser user agent |
| `status` | VARCHAR(20) | - | SUCCESS, FAILURE |
| `error_message` | TEXT | - | Error details if failed |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Action timestamp |

---

### 10. Failed Login Logs Table

**Purpose:** Track failed login attempts for security

```sql
CREATE TABLE failed_login_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    email VARCHAR(255),
    ip_address INET,
    reason VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_failed_login_user_id ON failed_login_logs(user_id);
CREATE INDEX idx_failed_login_email ON failed_login_logs(email);
CREATE INDEX idx_failed_login_ip ON failed_login_logs(ip_address);
CREATE INDEX idx_failed_login_created_at ON failed_login_logs(created_at);
CREATE INDEX idx_failed_login_recent ON failed_login_logs(created_at DESC) WHERE created_at > NOW() - INTERVAL '15 minutes';
```

**Fields:**
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique entry ID |
| `user_id` | UUID | FK | User account |
| `email` | VARCHAR(255) | - | Email attempted |
| `ip_address` | INET | - | Source IP |
| `reason` | VARCHAR(255) | - | invalid_credentials, account_locked, etc. |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Attempt timestamp |

---

## Indexes & Performance

### Index Strategy

**Type 1: Foreign Keys** - Automatic for relationship queries
```sql
CREATE INDEX idx_executions_workflow_id ON executions(workflow_id);
CREATE INDEX idx_node_executions_execution_id ON node_executions(execution_id);
```

**Type 2: Filter Conditions** - For WHERE clauses
```sql
CREATE INDEX idx_workflows_enabled ON workflows(enabled) WHERE deleted_at IS NULL;
CREATE INDEX idx_executions_status ON executions(status);
```

**Type 3: Sorting** - For ORDER BY clauses
```sql
CREATE INDEX idx_workflows_created_at ON workflows(created_at);
```

**Type 4: JSON Queries** - For JSONB operations
```sql
CREATE INDEX idx_workflows_tags ON workflows USING GIN(tags) WHERE deleted_at IS NULL;
```

**Type 5: Composite** - For multi-column queries
```sql
CREATE INDEX idx_executions_workflow_status ON executions(workflow_id, status);
CREATE INDEX idx_node_logs_execution_node ON node_logs(execution_id, node_id);
```

### Query Performance Tips

1. **Paginate Results** - Always use LIMIT/OFFSET
2. **Filter Early** - Use WHERE clauses before aggregation
3. **Analyze Queries** - Run EXPLAIN ANALYZE before production
4. **Update Statistics** - ANALYZE tables after large operations
5. **Monitor Slow Queries** - Enable slow query logging

---

## Constraints & Relationships

### Primary Key Strategy

- All tables use **UUID** (gen_random_uuid()) for distributed scalability
- No reliance on auto-increment integers
- Better for replication and sharding

### Foreign Key Constraints

```sql
-- Cascading deletes for related data
ALTER TABLE workflows 
ADD CONSTRAINT fk_workflows_user 
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- Prevent orphaned data
ALTER TABLE executions 
ADD CONSTRAINT fk_executions_workflow 
FOREIGN KEY (workflow_id) REFERENCES workflows(id) ON DELETE CASCADE;
```

### Unique Constraints

```sql
-- Email uniqueness
ALTER TABLE users ADD UNIQUE (email);

-- One node per execution
ALTER TABLE node_executions 
ADD CONSTRAINT unique_node_per_execution 
UNIQUE (execution_id, node_id);

-- Unique tokens
ALTER TABLE refresh_tokens ADD UNIQUE (token);
```

### Check Constraints

```sql
-- Valid status values
ALTER TABLE executions 
ADD CONSTRAINT check_execution_status 
CHECK (status IN ('CREATED', 'RUNNING', 'PAUSED', 'RESUMED', 'SUCCESS', 'FAILED', 'STOPPED'));

-- Valid log levels
ALTER TABLE node_logs 
ADD CONSTRAINT check_log_level 
CHECK (level IN ('DEBUG', 'INFO', 'WARN', 'ERROR'));
```

---

## Migration Strategy

### Version Control

All migrations stored in `db/migrations/` folder:
```
db/
├── migrations/
│   ├── 001_create_users_table.sql
│   ├── 002_create_workflows_table.sql
│   ├── 003_create_executions_table.sql
│   ├── 004_create_indexes.sql
│   └── ...
├── seeds/
│   └── initial_data.sql
└── README.md
```

### Migration Naming Convention

```
{VERSION}_{DESCRIPTION}.sql
```

- Version: 3-digit number (001, 002, 003)
- Description: Lowercase, underscores, descriptive

### Initial Migration Script

```sql
-- db/migrations/001_initial_schema.sql
-- Creates all core tables and indexes

BEGIN;

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- [All CREATE TABLE statements...]
-- [All CREATE INDEX statements...]

COMMIT;
```

### Rollback Strategy

```sql
-- db/migrations/rollback_001.sql
DROP TABLE IF EXISTS node_logs CASCADE;
DROP TABLE IF EXISTS node_executions CASCADE;
DROP TABLE IF EXISTS execution_events CASCADE;
DROP TABLE IF EXISTS executions CASCADE;
```

### Tools for Migration Management

**Recommended Tools:**
1. **Flyway** (Spring Boot native)
2. **Liquibase** (Alternative)
3. **pg_migrate** (PostgreSQL-specific)

---

## Backup & Recovery

### Backup Strategy

```bash
# Full database backup
pg_dump -U postgres flow_db > flow_db_backup_$(date +%Y%m%d_%H%M%S).sql

# Compressed backup
pg_dump -U postgres -Fc flow_db > flow_db_backup_$(date +%Y%m%d_%H%M%S).dump

# Incremental/WAL backup (for production)
# Use WAL archiving with backup server
```

### Recovery Procedure

```bash
# From SQL backup
psql -U postgres flow_db < flow_db_backup_20260509_100000.sql

# From compressed backup
pg_restore -U postgres -d flow_db flow_db_backup_20260509_100000.dump
```

### Backup Schedule

- **Development:** Daily (automated)
- **Staging:** Every 6 hours (automated)
- **Production:** Hourly + WAL archiving (automated)
- **Retention:** 30 days minimum

### Point-in-Time Recovery (PITR)

```sql
-- Enable WAL archiving in postgresql.conf
archive_mode = on
archive_command = 'cp %p /backup/wal_archive/%f'

-- Restore to specific time
-- Requires base backup + WAL files
```

---

## Data Retention & Cleanup

### Soft Deletes

Tables with `deleted_at` column enable soft deletes:
```sql
-- Soft delete
UPDATE workflows SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1;

-- Query active records only
SELECT * FROM workflows WHERE deleted_at IS NULL;

-- Permanently purge after 90 days
DELETE FROM workflows WHERE deleted_at < NOW() - INTERVAL '90 days';
```

### Log Retention

```sql
-- Keep execution logs for 90 days
DELETE FROM node_logs WHERE created_at < NOW() - INTERVAL '90 days';

-- Keep audit logs for 1 year
DELETE FROM audit_logs WHERE created_at < NOW() - INTERVAL '1 year';

-- Archive older logs to separate storage
-- (consider table partitioning for large tables)
```

### Table Partitioning (Future)

For very large tables, partition by date:

```sql
CREATE TABLE executions (
    id UUID,
    created_at DATE,
    -- ... other columns
) PARTITION BY RANGE (created_at);

CREATE TABLE executions_2026_05 
PARTITION OF executions 
FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');
```

---

## Security Considerations

### Password Storage

```java
// Use bcrypt with at least 12 rounds (Spring Security)
@Bean
public PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder(12);
}
```

### Sensitive Data

- Never log passwords or tokens
- Mask sensitive fields in audit logs
- Encrypt webhook secrets at rest (optional)

### Query Injection Prevention

- Use **prepared statements** (parameterized queries)
- Spring Data JPA/Hibernate prevent SQL injection
- Never concatenate user input into queries

---

## Monitoring & Maintenance

### Regular Maintenance Tasks

```sql
-- Analyze table statistics
ANALYZE users;
ANALYZE workflows;
ANALYZE executions;

-- Vacuum (garbage collection)
VACUUM (ANALYZE) workflows;

-- Reindex if fragmented
REINDEX TABLE executions;
```

### Monitoring Queries

```sql
-- Table sizes
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Index usage
SELECT 
    relname, 
    idx_scan, 
    idx_tup_read, 
    idx_tup_fetch 
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;

-- Slow queries (enable log_min_duration_statement)
SELECT 
    query,
    calls,
    mean_time,
    max_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 20;
```

---

## Connection Pooling

### HikariCP Configuration (Spring Boot)

```properties
spring.datasource.hikari.maximum-pool-size=20
spring.datasource.hikari.minimum-idle=5
spring.datasource.hikari.connection-timeout=30000
spring.datasource.hikari.idle-timeout=600000
spring.datasource.hikari.max-lifetime=1800000
```

---

**Document Version:** 1.0  
**Status:** Ready for Implementation  
**Next Steps:** Create migration files and set up database environment
