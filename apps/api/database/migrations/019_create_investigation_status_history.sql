
BEGIN;

CREATE TABLE investigation_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    investigation_id UUID NOT NULL,
    actor_id UUID NOT NULL,

    event_type VARCHAR(50) NOT NULL,

    previous_status VARCHAR(30),
    current_status VARCHAR(30) NOT NULL,

    reason TEXT,

    version BIGINT NOT NULL,

    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_history_investigation
        FOREIGN KEY (investigation_id)
        REFERENCES investigations(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_history_actor
        FOREIGN KEY (actor_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT uq_history_investigation_version
        UNIQUE (investigation_id, version),

    CONSTRAINT chk_history_version
        CHECK (version >= 0),

    CONSTRAINT chk_history_transition
        CHECK (
            (
                event_type = 'CASE_CREATED'
                AND previous_status IS NULL
                AND current_status = 'OPEN'
                AND version = 0
            )
            OR
            (
                previous_status IS NOT NULL
                AND version > 0
                AND (
                    (
                        event_type = 'CASE_STARTED'
                        AND previous_status = 'OPEN'
                        AND current_status = 'IN_PROGRESS'
                    )
                    OR
                    (
                        event_type = 'CASE_SUBMITTED'
                        AND previous_status = 'IN_PROGRESS'
                        AND current_status = 'UNDER_REVIEW'
                    )
                    OR
                    (
                        event_type = 'CASE_CLOSED'
                        AND previous_status = 'UNDER_REVIEW'
                        AND current_status = 'CLOSED'
                    )
                    OR
                    (
                        event_type = 'CASE_REJECTED'
                        AND previous_status = 'UNDER_REVIEW'
                        AND current_status = 'IN_PROGRESS'
                    )
                    OR
                    (
                        event_type = 'CASE_REOPENED'
                        AND previous_status = 'CLOSED'
                        AND current_status = 'IN_PROGRESS'
                    )
                )
            )
        ),

    CONSTRAINT chk_history_reason
        CHECK (
            event_type NOT IN ('CASE_REJECTED', 'CASE_REOPENED')
            OR (
                reason IS NOT NULL
                AND LENGTH(TRIM(reason)) > 0
            )
        )
);

COMMIT;
