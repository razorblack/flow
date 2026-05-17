BEGIN;

ALTER TABLE executions
    ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(120);

CREATE UNIQUE INDEX IF NOT EXISTS uq_executions_idempotency_per_user_workflow
    ON executions(user_id, workflow_id, idempotency_key)
    WHERE idempotency_key IS NOT NULL;

ALTER TABLE executions
    DROP CONSTRAINT IF EXISTS check_execution_status;

ALTER TABLE executions
    ADD CONSTRAINT check_execution_status
        CHECK (status IN (
            'CREATED',
            'RUNNING',
            'PAUSED',
            'RESUMED',
            'SUCCESS',
            'RETRY_EXHAUSTED',
            'TIMED_OUT',
            'FAILED',
            'STOPPED'
        ));

ALTER TABLE node_executions
    DROP CONSTRAINT IF EXISTS check_node_execution_status;

ALTER TABLE node_executions
    ADD CONSTRAINT check_node_execution_status
        CHECK (status IN (
            'PENDING',
            'RUNNING',
            'SUCCESS',
            'TIMED_OUT',
            'RETRY_EXHAUSTED',
            'FAILED',
            'SKIPPED'
        ));

COMMIT;

