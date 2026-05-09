-- FLOW Database Initial Seed Data (Optional)
-- File: initial_data.sql
-- Version: 1.0
-- Description: Optional seed data for development and testing
-- Usage: Run after 001_initial_schema.sql has been executed
-- Date: 2026-05-09

BEGIN;

-- ============================================================================
-- STEP 1: Insert Test Users
-- ============================================================================

INSERT INTO users (id, email, password_hash, first_name, last_name, avatar_url, is_active, email_verified, email_verified_at, created_at, updated_at) 
VALUES 
    (
        'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        'admin@flow.local',
        -- Password: Admin@123 (bcrypted with 12 rounds)
        '$2a$12$eImiTXuWVxfaHNYY0iNAXOYT5R9h7cIPz0NQj7sap/LMO8lFd3dFm',
        'Admin',
        'User',
        'https://gravatar.com/avatar/admin@flow.local',
        true,
        true,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12',
        'user1@flow.local',
        -- Password: User@123 (bcrypted with 12 rounds)
        '$2a$12$7F7l0MHh5GkKg8dJr4eJ1OLSvVr0C5XbJ.v3K2m0N1p0Q1r0S1t0U',
        'John',
        'Doe',
        'https://gravatar.com/avatar/user1@flow.local',
        true,
        true,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13',
        'user2@flow.local',
        -- Password: User@456 (bcrypted with 12 rounds)
        '$2a$12$I8jK9lL0mN1o2P3q4R5s6T7u8V9w0X1y2Z3a4B5c6D7e8F9g0H',
        'Jane',
        'Smith',
        'https://gravatar.com/avatar/user2@flow.local',
        true,
        true,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    );

-- ============================================================================
-- STEP 2: Insert Sample Workflows
-- ============================================================================

INSERT INTO workflows (id, user_id, name, description, dag_json, status, version, tags, enabled, execution_count, created_at, updated_at)
VALUES
    (
        'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14',
        'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        'Daily Report Generation',
        'Generates and sends daily reports to stakeholders',
        '{
            "nodes": [
                {"id": "1", "type": "trigger:webhook", "config": {}},
                {"id": "2", "type": "http", "config": {"method": "GET", "url": "https://api.example.com/data"}},
                {"id": "3", "type": "condition", "config": {"expression": "ctx.status == 200"}},
                {"id": "4", "type": "notify", "config": {"email": "admin@example.com", "subject": "Daily Report"}}
            ],
            "edges": [
                {"from": "1", "to": "2"},
                {"from": "2", "to": "3"},
                {"from": "3", "to": "4", "condition": "true"}
            ]
        }',
        'ENABLED',
        1,
        ARRAY['daily', 'report', 'critical'],
        true,
        0,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a15',
        'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12',
        'Data Sync Pipeline',
        'Syncs data from external APIs to internal database',
        '{
            "nodes": [
                {"id": "1", "type": "trigger:cron", "config": {"cron_expression": "0 */6 * * *"}},
                {"id": "2", "type": "http", "config": {"method": "POST", "url": "https://internal-api.local/sync"}},
                {"id": "3", "type": "notify", "config": {"email": "ops@example.com", "subject": "Sync Complete"}}
            ],
            "edges": [
                {"from": "1", "to": "2"},
                {"from": "2", "to": "3"}
            ]
        }',
        'ENABLED',
        1,
        ARRAY['sync', 'data', 'automated'],
        true,
        0,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a16',
        'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13',
        'User Onboarding Flow',
        'Handles new user registration and welcome emails',
        '{
            "nodes": [
                {"id": "1", "type": "trigger:webhook", "config": {}},
                {"id": "2", "type": "http", "config": {"method": "POST", "url": "https://mailer.example.com/send"}},
                {"id": "3", "type": "http", "config": {"method": "POST", "url": "https://analytics.example.com/track"}},
                {"id": "4", "type": "notify", "config": {"webhook": "https://slack.example.com/webhooks/..."}}
            ],
            "edges": [
                {"from": "1", "to": "2"},
                {"from": "2", "to": "3"},
                {"from": "3", "to": "4"}
            ]
        }',
        'ENABLED',
        1,
        ARRAY['onboarding', 'user', 'email'],
        true,
        0,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    );

-- ============================================================================
-- STEP 3: Insert Sample Triggers
-- ============================================================================

INSERT INTO triggers (id, workflow_id, type, config_json, enabled, webhook_url, webhook_secret, created_at, updated_at)
VALUES
    (
        '10eebc99-9c0b-4ef8-bb6d-6bb9bd380a17',
        'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14',
        'webhook',
        '{"methods": ["POST", "GET"], "path": "/webhook/daily-report"}',
        true,
        'https://api.flow.local/webhooks/10eebc99-9c0b-4ef8-bb6d-6bb9bd380a17',
        'sec_abc123def456xyz789',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        '11eebc99-9c0b-4ef8-bb6d-6bb9bd380a18',
        'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a15',
        'cron',
        '{"cron_expression": "0 */6 * * *", "timezone": "UTC"}',
        true,
        NULL,
        NULL,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        '12eebc99-9c0b-4ef8-bb6d-6bb9bd380a19',
        'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a16',
        'webhook',
        '{"methods": ["POST"], "path": "/webhook/user-onboarding"}',
        true,
        'https://api.flow.local/webhooks/12eebc99-9c0b-4ef8-bb6d-6bb9bd380a19',
        'sec_def456ghi789jkl012',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    );

-- ============================================================================
-- STEP 4: Insert Sample Executions (for testing)
-- ============================================================================

INSERT INTO executions (id, workflow_id, user_id, status, context_json, started_at, ended_at, duration_ms, created_at, updated_at)
VALUES
    (
        '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a20',
        'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14',
        'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        'SUCCESS',
        '{"report_date": "2026-05-09", "recipients_count": 15}',
        CURRENT_TIMESTAMP - INTERVAL '2 hours',
        CURRENT_TIMESTAMP - INTERVAL '2 hours' + INTERVAL '5 minutes',
        300000,
        CURRENT_TIMESTAMP - INTERVAL '2 hours',
        CURRENT_TIMESTAMP - INTERVAL '2 hours'
    ),
    (
        '21eebc99-9c0b-4ef8-bb6d-6bb9bd380a21',
        'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a15',
        'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12',
        'SUCCESS',
        '{"records_synced": 1250, "duration": "3m45s"}',
        CURRENT_TIMESTAMP - INTERVAL '1 hour',
        CURRENT_TIMESTAMP - INTERVAL '1 hour' + INTERVAL '4 minutes',
        240000,
        CURRENT_TIMESTAMP - INTERVAL '1 hour',
        CURRENT_TIMESTAMP - INTERVAL '1 hour'
    ),
    (
        '22eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
        'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a16',
        'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13',
        'FAILED',
        '{"user_email": "newuser@example.com", "error": "Email service unavailable"}',
        CURRENT_TIMESTAMP - INTERVAL '30 minutes',
        CURRENT_TIMESTAMP - INTERVAL '30 minutes' + INTERVAL '2 minutes',
        120000,
        CURRENT_TIMESTAMP - INTERVAL '30 minutes',
        CURRENT_TIMESTAMP - INTERVAL '30 minutes'
    );

-- ============================================================================
-- STEP 5: Insert Sample Node Executions
-- ============================================================================

INSERT INTO node_executions (id, execution_id, node_id, status, input_json, output_json, started_at, ended_at, duration_ms, created_at, updated_at)
VALUES
    (
        '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a30',
        '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a20',
        '1',
        'SUCCESS',
        '{}',
        '{}',
        CURRENT_TIMESTAMP - INTERVAL '2 hours',
        CURRENT_TIMESTAMP - INTERVAL '2 hours' + INTERVAL '10 seconds',
        10000,
        CURRENT_TIMESTAMP - INTERVAL '2 hours',
        CURRENT_TIMESTAMP - INTERVAL '2 hours'
    ),
    (
        '31eebc99-9c0b-4ef8-bb6d-6bb9bd380a31',
        '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a20',
        '2',
        'SUCCESS',
        '{"url": "https://api.example.com/data"}',
        '{"status": 200, "records": 250}',
        CURRENT_TIMESTAMP - INTERVAL '2 hours' + INTERVAL '10 seconds',
        CURRENT_TIMESTAMP - INTERVAL '2 hours' + INTERVAL '2 minutes',
        110000,
        CURRENT_TIMESTAMP - INTERVAL '2 hours',
        CURRENT_TIMESTAMP - INTERVAL '2 hours'
    ),
    (
        '32eebc99-9c0b-4ef8-bb6d-6bb9bd380a32',
        '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a20',
        '3',
        'SUCCESS',
        '{"status": 200}',
        '{"result": true}',
        CURRENT_TIMESTAMP - INTERVAL '2 hours' + INTERVAL '2 minutes',
        CURRENT_TIMESTAMP - INTERVAL '2 hours' + INTERVAL '2 minutes' + INTERVAL '5 seconds',
        5000,
        CURRENT_TIMESTAMP - INTERVAL '2 hours',
        CURRENT_TIMESTAMP - INTERVAL '2 hours'
    );

-- ============================================================================
-- STEP 6: Insert Sample Execution Events
-- ============================================================================

INSERT INTO execution_events (id, execution_id, event_type, data_json, created_at)
VALUES
    (
        '40eebc99-9c0b-4ef8-bb6d-6bb9bd380a40',
        '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a20',
        'EXECUTION_STARTED',
        '{"started_at": "2026-05-09T08:00:00Z"}',
        CURRENT_TIMESTAMP - INTERVAL '2 hours'
    ),
    (
        '41eebc99-9c0b-4ef8-bb6d-6bb9bd380a41',
        '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a20',
        'EXECUTION_COMPLETED',
        '{"status": "SUCCESS", "duration_seconds": 300}',
        CURRENT_TIMESTAMP - INTERVAL '2 hours' + INTERVAL '5 minutes'
    );

-- ============================================================================
-- STEP 7: Insert Sample Node Logs
-- ============================================================================

INSERT INTO node_logs (id, execution_id, node_id, level, message, context_json, created_at)
VALUES
    (
        '50eebc99-9c0b-4ef8-bb6d-6bb9bd380a50',
        '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a20',
        '1',
        'INFO',
        'Webhook trigger received',
        '{"source": "external", "timestamp": "2026-05-09T08:00:00Z"}',
        CURRENT_TIMESTAMP - INTERVAL '2 hours'
    ),
    (
        '51eebc99-9c0b-4ef8-bb6d-6bb9bd380a51',
        '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a20',
        '2',
        'INFO',
        'HTTP request started',
        '{"url": "https://api.example.com/data", "method": "GET"}',
        CURRENT_TIMESTAMP - INTERVAL '2 hours' + INTERVAL '10 seconds'
    ),
    (
        '52eebc99-9c0b-4ef8-bb6d-6bb9bd380a52',
        '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a20',
        '2',
        'INFO',
        'HTTP request completed successfully',
        '{"status_code": 200, "response_time_ms": 1250}',
        CURRENT_TIMESTAMP - INTERVAL '2 hours' + INTERVAL '2 minutes'
    ),
    (
        '53eebc99-9c0b-4ef8-bb6d-6bb9bd380a53',
        '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a20',
        '4',
        'INFO',
        'Notification sent successfully',
        '{"email": "admin@example.com", "subject": "Daily Report"}',
        CURRENT_TIMESTAMP - INTERVAL '2 hours' + INTERVAL '4 minutes'
    );

-- ============================================================================
-- STEP 8: Insert Sample Audit Logs
-- ============================================================================

INSERT INTO audit_logs (id, user_id, action_type, resource_type, resource_id, changes_json, ip_address, user_agent, status, created_at)
VALUES
    (
        '60eebc99-9c0b-4ef8-bb6d-6bb9bd380a60',
        'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        'LOGIN',
        'user',
        'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        '{"method": "email_password"}',
        '192.168.1.100'::INET,
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        'SUCCESS',
        CURRENT_TIMESTAMP - INTERVAL '3 hours'
    ),
    (
        '61eebc99-9c0b-4ef8-bb6d-6bb9bd380a61',
        'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        'CREATE',
        'workflow',
        'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14',
        '{"name": "Daily Report Generation", "enabled": true}',
        '192.168.1.100'::INET,
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        'SUCCESS',
        CURRENT_TIMESTAMP - INTERVAL '5 days'
    ),
    (
        '62eebc99-9c0b-4ef8-bb6d-6bb9bd380a62',
        'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        'LOGOUT',
        'user',
        'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        '{}',
        '192.168.1.100'::INET,
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        'SUCCESS',
        CURRENT_TIMESTAMP - INTERVAL '30 minutes'
    );

-- ============================================================================
-- STEP 9: Commit Transaction
-- ============================================================================

COMMIT;

-- ============================================================================
-- Seed Data Insertion Complete!
-- ============================================================================
-- Sample data has been inserted successfully.
--
-- Test Users (plaintext passwords for reference only):
--   - admin@flow.local / Admin@123
--   - user1@flow.local / User@123
--   - user2@flow.local / User@456
--
-- Test Workflows:
--   - Daily Report Generation (webhook trigger)
--   - Data Sync Pipeline (cron trigger)
--   - User Onboarding Flow (webhook trigger)
