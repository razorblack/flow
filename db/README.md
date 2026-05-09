# FLOW Database Setup Guide

## Overview

This directory contains all database migration scripts and seed data for the FLOW system.

## Directory Structure

```
db/
├── migrations/
│   ├── 001_initial_schema.sql          # Initial schema with all tables
│   └── rollback_001.sql                # Rollback script (optional)
├── seeds/
│   └── initial_data.sql                # Optional: Initial data seed
├── DATABASE_DESIGN.md                  # Complete database design documentation
└── README.md                           # This file
```

## Prerequisites

- PostgreSQL 14 or higher
- psql command-line client
- Database admin credentials
- Flyway or Liquibase (for automated migrations, optional)

## Quick Start

### Option 1: Manual Setup (Development)

```bash
# 1. Create database
createdb -U postgres flow_db

# 2. Run initial migration
psql -U postgres -d flow_db -f db/migrations/001_initial_schema.sql

# 3. Verify tables created
psql -U postgres -d flow_db -c "\dt"
```

### Option 2: Using Flyway (Recommended for Production)

#### Setup Flyway in Spring Boot

Add to `pom.xml`:

```xml
<dependency>
    <groupId>org.flywaydb</groupId>
    <artifactId>flyway-core</artifactId>
    <version>9.22.0</version>
</dependency>
```

Add to `application.properties`:

```properties
# Flyway Configuration
spring.flyway.enabled=true
spring.flyway.locations=classpath:db/migration
spring.flyway.out-of-order=false
spring.flyway.baseline-on-migrate=true
```

Place migration files in: `src/main/resources/db/migration/`

File naming convention: `V001__Initial_schema.sql`

Then migrations run automatically on application startup.

### Option 3: Using Liquibase

#### Setup Liquibase in Spring Boot

Add to `pom.xml`:

```xml
<dependency>
    <groupId>org.liquibase</groupId>
    <artifactId>liquibase-core</artifactId>
    <version>4.24.0</version>
</dependency>
```

Add to `application.properties`:

```properties
spring.liquibase.enabled=true
spring.liquibase.change-log=classpath:db/changelog/db.changelog-master.yaml
```

## Database Connection Details

### Development Environment

```
Host:     localhost
Port:     5432
Database: flow_db
User:     postgres
Password: (your password)
```

### Application Configuration (Spring Boot)

Edit `application.properties` or `application.yml`:

```properties
# Database Connection
spring.datasource.url=jdbc:postgresql://localhost:5432/flow_db
spring.datasource.username=postgres
spring.datasource.password=your_password
spring.datasource.driver-class-name=org.postgresql.Driver

# JPA Configuration
spring.jpa.database=POSTGRESQL
spring.jpa.show-sql=false
spring.jpa.hibernate.ddl-auto=validate

# Connection Pool (HikariCP)
spring.datasource.hikari.maximum-pool-size=20
spring.datasource.hikari.minimum-idle=5
spring.datasource.hikari.connection-timeout=30000
spring.datasource.hikari.idle-timeout=600000
spring.datasource.hikari.max-lifetime=1800000
```

Or in YAML:

```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/flow_db
    username: postgres
    password: your_password
    driver-class-name: org.postgresql.Driver
    hikari:
      maximum-pool-size: 20
      minimum-idle: 5
      connection-timeout: 30000
      idle-timeout: 600000
      max-lifetime: 1800000
  
  jpa:
    database: POSTGRESQL
    show-sql: false
    hibernate:
      ddl-auto: validate
```

## Migration Files

### 001_initial_schema.sql

**Status:** ✅ Ready for production

**Contents:**
- Creates extensions (UUID, pgcrypto)
- Creates 10 tables:
  - users
  - refresh_tokens
  - workflows
  - executions
  - node_executions
  - execution_events
  - node_logs
  - triggers
  - audit_logs
  - failed_login_logs
- Creates all indexes and constraints
- Wraps in transaction for atomicity

**How to Run:**

```bash
# Direct SQL execution
psql -U postgres -d flow_db -f db/migrations/001_initial_schema.sql

# Or connect and run
psql -U postgres -d flow_db
\i db/migrations/001_initial_schema.sql
```

## Verifying Database Setup

### Check All Tables

```sql
-- Connect to database
psql -U postgres -d flow_db

-- List all tables
\dt

-- Or query
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;
```

### Check Indexes

```sql
-- List all indexes
\di

-- Or query
SELECT indexname FROM pg_indexes 
WHERE schemaname = 'public' 
ORDER BY tablename, indexname;
```

### Check Constraints

```sql
-- List all constraints
SELECT constraint_name, table_name 
FROM information_schema.table_constraints 
WHERE table_schema = 'public';
```

### Verify Table Structure

```sql
-- Check users table
\d users

-- Or all tables
\d
```

## Backup & Restore

### Create Backup

```bash
# Full database backup
pg_dump -U postgres flow_db > flow_db_backup_$(date +%Y%m%d_%H%M%S).sql

# Compressed backup
pg_dump -U postgres -Fc flow_db > flow_db_backup_$(date +%Y%m%d_%H%M%S).dump

# Backup only schema (no data)
pg_dump -U postgres -s flow_db > flow_db_schema_backup.sql
```

### Restore from Backup

```bash
# From SQL backup
psql -U postgres flow_db < flow_db_backup_20260509_100000.sql

# From compressed backup
pg_restore -U postgres -d flow_db flow_db_backup_20260509_100000.dump
```

## Database Maintenance

### Analyze Table Statistics

```sql
-- Analyze all tables
ANALYZE;

-- Or specific table
ANALYZE users;
```

### Vacuum (Garbage Collection)

```sql
-- Full vacuum with analysis
VACUUM (ANALYZE) workflows;

-- Or for entire database
VACUUM ANALYZE;
```

### Reindex (If Fragmented)

```sql
-- Reindex single table
REINDEX TABLE executions;

-- Or entire database
REINDEX DATABASE flow_db;
```

## Common Queries

### Monitor Database Size

```sql
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

### Check Active Connections

```sql
SELECT 
    pid, 
    usename, 
    application_name, 
    state 
FROM pg_stat_activity 
WHERE datname = 'flow_db';
```

### List Slow Queries (if enabled)

```sql
SELECT 
    query,
    calls,
    mean_time,
    max_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 20;
```

## Troubleshooting

### Connection Issues

```bash
# Test connection
psql -U postgres -h localhost -d flow_db -c "SELECT 1"

# Check PostgreSQL status
sudo systemctl status postgresql  # Linux
brew services list               # macOS
```

### Migration Failed

```bash
# Check transaction state
SELECT * FROM pg_stat_activity WHERE datname = 'flow_db';

# Kill blocking connections (if needed)
SELECT pg_terminate_backend(pid) 
FROM pg_stat_activity 
WHERE datname = 'flow_db' AND pid <> pg_backend_pid();
```

### Permission Issues

```bash
# Grant schema permissions
GRANT USAGE ON SCHEMA public TO your_user;
GRANT CREATE ON SCHEMA public TO your_user;

# Grant table permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO your_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO your_user;
```

## Development Workflow

### Create New Migration

1. Create file: `db/migrations/002_add_new_feature.sql`
2. Write migration SQL
3. Test on local database
4. Commit to version control

**Naming Convention:**
```
{VERSION}_{DESCRIPTION}.sql
Example: 002_add_webhook_retry_policy.sql
```

### Reset Database (Development Only)

```bash
# Drop and recreate database
dropdb -U postgres flow_db
createdb -U postgres flow_db
psql -U postgres -d flow_db -f db/migrations/001_initial_schema.sql
```

## Production Deployment

### Pre-Deployment Checklist

- [ ] All migrations tested on staging
- [ ] Backup created and verified
- [ ] Maintenance window scheduled
- [ ] Rollback plan documented
- [ ] Team notified

### Deployment Steps

1. **Backup current database**
   ```bash
   pg_dump -U postgres flow_db > flow_db_backup_pre_deploy.dump
   ```

2. **Run migrations**
   ```bash
   # Using Flyway in Spring Boot (automatic)
   # Or manual
   psql -U postgres -d flow_db -f db/migrations/001_initial_schema.sql
   ```

3. **Verify migration**
   ```sql
   SELECT COUNT(*) FROM information_schema.tables 
   WHERE table_schema = 'public';
   ```

4. **Monitor application logs**

5. **Rollback if needed**
   ```bash
   pg_restore -U postgres -d flow_db flow_db_backup_pre_deploy.dump
   ```

## Support & Documentation

- **Database Design:** See [DATABASE_DESIGN.md](DATABASE_DESIGN.md)
- **API Contract:** See [assets/API_DESIGN_CONTRACT.md](../assets/API_DESIGN_CONTRACT.md)
- **System Architecture:** See [assets/SYSTEM_CONTEXT.md](../assets/SYSTEM_CONTEXT.md)

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2026-05-09 | Initial schema with 10 tables |

---

**Document Version:** 1.0  
**Status:** Ready for Development  
**Last Updated:** May 9, 2026
