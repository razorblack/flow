-- FLOW Database Rollback Script
-- File: rollback_001.sql
-- Version: 1.0
-- Description: Rollback script for 001_initial_schema.sql
-- WARNING: This will DROP all tables and data. Use with caution!
-- Date: 2026-05-09

BEGIN;

-- ============================================================================
-- WARNING: This script will delete all data!
-- ============================================================================
-- Only run this script if you need to completely reset the database schema
-- in a development environment. Production rollbacks should use backups.

-- ============================================================================
-- STEP 1: Drop Tables (in reverse dependency order)
-- ============================================================================

-- Drop tables that have no dependents first
DROP TABLE IF EXISTS failed_login_logs CASCADE;
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS node_logs CASCADE;
DROP TABLE IF EXISTS execution_events CASCADE;
DROP TABLE IF EXISTS node_executions CASCADE;
DROP TABLE IF EXISTS executions CASCADE;
DROP TABLE IF EXISTS triggers CASCADE;
DROP TABLE IF EXISTS workflows CASCADE;
DROP TABLE IF EXISTS refresh_tokens CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================================================
-- STEP 2: Drop Extensions (if no other objects depend on them)
-- ============================================================================

DROP EXTENSION IF EXISTS "pgcrypto" CASCADE;
DROP EXTENSION IF EXISTS "uuid-ossp" CASCADE;

-- ============================================================================
-- STEP 3: Commit Transaction
-- ============================================================================

COMMIT;

-- ============================================================================
-- Rollback Complete!
-- ============================================================================
-- All FLOW tables and extensions have been dropped.
-- The database schema is now empty.
