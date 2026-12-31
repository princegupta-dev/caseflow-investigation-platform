BEGIN;

CREATE TABLE evidence_custody_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    evidence_id UUID NOT NULL
        REFERENCES evidence(id) ON DELETE RESTRICT,

    actor_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    event_type VARCHAR(40) NOT NULL,

    from_custodian_id UUID
        REFERENCES users(id) ON DELETE RESTRICT,

    to_custodian_id UUID
        REFERENCES users(id) ON DELETE RESTRICT,

    reason TEXT,

    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_custody_event_type
        CHECK (
            event_type IN (
                'REGISTERED',
                'ACCESSED',
                'TRANSFERRED',
                'INTEGRITY_VERIFIED',
                'INTEGRITY_FAILED'
            )
        ),

    CONSTRAINT chk_custody_transfer
        CHECK (
            (
                event_type = 'TRANSFERRED'
                AND from_custodian_id IS NOT NULL
                AND to_custodian_id IS NOT NULL
                AND from_custodian_id <> to_custodian_id
                AND reason IS NOT NULL
                AND LENGTH(TRIM(reason)) > 0
            )
            OR
            (
                event_type <> 'TRANSFERRED'
                AND from_custodian_id IS NULL
                AND to_custodian_id IS NULL
            )
        )
);

CREATE INDEX idx_custody_evidence_time
    ON evidence_custody_events (
        evidence_id,
        occurred_at
    );

COMMIT;