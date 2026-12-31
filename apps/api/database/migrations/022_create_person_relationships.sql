
BEGIN;

CREATE TABLE person_relationships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    investigation_id UUID NOT NULL,

    source_person_id UUID NOT NULL,
    target_person_id UUID NOT NULL,

    relationship_type VARCHAR(50) NOT NULL,

    description TEXT,

    verification_status VARCHAR(20)
        NOT NULL DEFAULT 'UNVERIFIED',

    recorded_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_relationship_source
        FOREIGN KEY (
            investigation_id,
            source_person_id
        )
        REFERENCES investigation_persons (
            investigation_id,
            person_id
        ) ON DELETE RESTRICT,

    CONSTRAINT fk_relationship_target
        FOREIGN KEY (
            investigation_id,
            target_person_id
        )
        REFERENCES investigation_persons (
            investigation_id,
            person_id
        ) ON DELETE RESTRICT,

    CONSTRAINT chk_relationship_self
        CHECK (source_person_id <> target_person_id),

    CONSTRAINT chk_relationship_type
        CHECK (
            relationship_type IN (
                'KNOWS',
                'RELATED_TO',
                'EMPLOYED_BY',
                'TRANSFERRED_TO'
            )
        ),

    CONSTRAINT chk_relationship_verification
        CHECK (
            verification_status IN (
                'UNVERIFIED',
                'CORROBORATED',
                'DISPUTED'
            )
        ),

    CONSTRAINT uq_person_relationship
        UNIQUE (
            investigation_id,
            source_person_id,
            target_person_id,
            relationship_type
        )
);

CREATE INDEX idx_relationship_target
    ON person_relationships (
        investigation_id,
        target_person_id
    );

COMMIT;
