
BEGIN;

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    email VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100),

    status VARCHAR(20) NOT NULL DEFAULT 'active',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,

    CONSTRAINT chk_users_status
        CHECK (status IN ('active', 'blocked'))
);

CREATE UNIQUE INDEX uq_users_active_email
    ON users (LOWER(email))
    WHERE deleted_at IS NULL;


CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    description TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


CREATE TABLE user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL,
    role_id UUID NOT NULL,

    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    granted_by UUID,

    revoked_at TIMESTAMPTZ,
    revoked_by UUID,
    revocation_reason TEXT,

    CONSTRAINT fk_user_roles_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_user_roles_role
        FOREIGN KEY (role_id)
        REFERENCES roles(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_user_roles_granted_by
        FOREIGN KEY (granted_by)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_user_roles_revoked_by
        FOREIGN KEY (revoked_by)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_user_roles_revocation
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

CREATE UNIQUE INDEX uq_user_roles_active
    ON user_roles (user_id, role_id)
    WHERE revoked_at IS NULL;

CREATE INDEX idx_user_roles_role_id
    ON user_roles (role_id);

COMMIT;
