
BEGIN;

CREATE TABLE investigation_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    investigation_id UUID NOT NULL,
    investigator_id UUID NOT NULL,
    assigned_by UUID NOT NULL,

    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    ended_at TIMESTAMPTZ,
    ended_by UUID,
    end_reason TEXT,

    CONSTRAINT fk_assignment_investigation
        FOREIGN KEY (investigation_id)
        REFERENCES investigations(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_assignment_investigator
        FOREIGN KEY (investigator_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_assignment_assigned_by
        FOREIGN KEY (assigned_by)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_assignment_ended_by
        FOREIGN KEY (ended_by)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_assignment_end
        CHECK (
            (
                ended_at IS NULL
                AND ended_by IS NULL
                AND end_reason IS NULL
            )
            OR
            (
                ended_at IS NOT NULL
                AND ended_at >= assigned_at
                AND ended_by IS NOT NULL
                AND end_reason IS NOT NULL
                AND LENGTH(TRIM(end_reason)) > 0
            )
        )
);

CREATE UNIQUE INDEX uq_investigation_active_assignment
    ON investigation_assignments (investigation_id)
    WHERE ended_at IS NULL;

CREATE INDEX idx_assignments_investigator
    ON investigation_assignments (investigator_id);

COMMIT;
