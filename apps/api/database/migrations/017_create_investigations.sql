
BEGIN;

CREATE TABLE investigations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    title VARCHAR(255) NOT NULL,
    description TEXT,

    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',

    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',

    created_by UUID NOT NULL,

    version BIGINT NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_investigations_status
        CHECK (
            status IN (
                'OPEN',
                'IN_PROGRESS',
                'UNDER_REVIEW',
                'CLOSED'
            )
        ),

    CONSTRAINT chk_investigations_priority
        CHECK (
            priority IN (
                'LOW',
                'MEDIUM',
                'HIGH',
                'CRITICAL'
            )
        ),

    CONSTRAINT chk_investigations_title
        CHECK (LENGTH(TRIM(title)) > 0),

    CONSTRAINT chk_investigations_version
        CHECK (version >= 0),

    CONSTRAINT fk_investigations_created_by
        FOREIGN KEY (created_by)
        REFERENCES users(id)
        ON DELETE RESTRICT
);

COMMIT;
