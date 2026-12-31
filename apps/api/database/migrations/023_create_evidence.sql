
BEGIN;

CREATE TABLE evidence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    investigation_id UUID NOT NULL
        REFERENCES investigations(id) ON DELETE RESTRICT,

    uploaded_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    original_filename VARCHAR(255) NOT NULL,
    content_type VARCHAR(150) NOT NULL,

    storage_key TEXT NOT NULL UNIQUE,

    size_bytes BIGINT NOT NULL,
    sha256 BYTEA NOT NULL,

    description TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_evidence_size
        CHECK (size_bytes >= 0),

    CONSTRAINT chk_evidence_hash
        CHECK (OCTET_LENGTH(sha256) = 32),

    CONSTRAINT uq_evidence_investigation_id
        UNIQUE (investigation_id, id)
);

COMMIT;
