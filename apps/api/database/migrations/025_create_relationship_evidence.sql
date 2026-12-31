BEGIN;

ALTER TABLE person_relationships
ADD CONSTRAINT uq_relationship_investigation_id
    UNIQUE (investigation_id, id);

CREATE TABLE relationship_evidence (
    investigation_id UUID NOT NULL,
    relationship_id UUID NOT NULL,
    evidence_id UUID NOT NULL,

    linked_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    linked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (relationship_id, evidence_id),

    FOREIGN KEY (investigation_id, relationship_id)
        REFERENCES person_relationships (
            investigation_id, id
        ) ON DELETE RESTRICT,

    FOREIGN KEY (investigation_id, evidence_id)
        REFERENCES evidence (
            investigation_id, id
        ) ON DELETE RESTRICT
);

COMMIT;