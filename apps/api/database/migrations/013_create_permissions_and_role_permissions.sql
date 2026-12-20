
BEGIN;

CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    code VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    description TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    role_id UUID NOT NULL,
    permission_id UUID NOT NULL,

    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    granted_by UUID,

    revoked_at TIMESTAMPTZ,
    revoked_by UUID,
    revocation_reason TEXT,

    CONSTRAINT fk_role_permissions_role
        FOREIGN KEY (role_id)
        REFERENCES roles(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_role_permissions_permission
        FOREIGN KEY (permission_id)
        REFERENCES permissions(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_role_permissions_granted_by
        FOREIGN KEY (granted_by)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_role_permissions_revoked_by
        FOREIGN KEY (revoked_by)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_role_permissions_revocation
        CHECK (
            (
                revoked_at IS NULL
                AND revoked_by IS NULL
                AND revocation_reason IS NULL
            )
            OR
            (
                revoked_at IS NOT NULL
                AND revoked_at >= granted_at
                AND revoked_by IS NOT NULL
                AND revocation_reason IS NOT NULL
                AND LENGTH(TRIM(revocation_reason)) > 0
            )
        )
);

CREATE UNIQUE INDEX uq_role_permissions_active
    ON role_permissions (role_id, permission_id)
    WHERE revoked_at IS NULL;

CREATE INDEX idx_role_permissions_permission_id
    ON role_permissions (permission_id);

COMMIT;
