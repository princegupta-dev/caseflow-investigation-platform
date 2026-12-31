
BEGIN;

CREATE TABLE persons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    full_name VARCHAR(255) NOT NULL,
    date_of_birth DATE,

    created_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_person_name
        CHECK (LENGTH(TRIM(full_name)) > 0)
);


CREATE TABLE investigation_persons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    investigation_id UUID NOT NULL
        REFERENCES investigations(id) ON DELETE RESTRICT,

    person_id UUID NOT NULL
        REFERENCES persons(id) ON DELETE RESTRICT,

    added_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_investigation_person
        UNIQUE (investigation_id, person_id)
);


CREATE TABLE investigation_person_roles (
    investigation_person_id UUID NOT NULL
        REFERENCES investigation_persons(id) ON DELETE RESTRICT,

    role VARCHAR(30) NOT NULL,

    assigned_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (investigation_person_id, role),

    CONSTRAINT chk_person_role
        CHECK (
            role IN (
                'SUSPECT',
                'VICTIM',
                'WITNESS',
                'RELATED_PERSON'
            )
        )
);

CREATE INDEX idx_investigation_persons_person
    ON investigation_persons(person_id);

COMMIT;
