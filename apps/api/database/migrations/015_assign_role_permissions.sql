
BEGIN;

INSERT INTO role_permissions (
    role_id,
    permission_id
)
SELECT
    r.id,
    p.id
FROM (
    VALUES
        ('INVESTIGATOR', 'investigations:create'),
        ('INVESTIGATOR', 'investigations:read'),
        ('INVESTIGATOR', 'evidence:upload'),
        ('INVESTIGATOR', 'evidence:read'),

        ('SUPERVISOR', 'investigations:read'),
        ('SUPERVISOR', 'investigations:review'),
        ('SUPERVISOR', 'investigations:close'),
        ('SUPERVISOR', 'investigations:reopen'),
        ('SUPERVISOR', 'evidence:read'),

        ('ADMIN', 'users:manage'),
        ('ADMIN', 'roles:assign')
) AS mapping(role_code, permission_code)

JOIN roles r
    ON r.code = mapping.role_code

JOIN permissions p
    ON p.code = mapping.permission_code;

DO $$
BEGIN
    IF (
        SELECT COUNT(*)
        FROM role_permissions
        WHERE revoked_at IS NULL
    ) <> 11 THEN
        RAISE EXCEPTION 'Expected 11 active permission mappings';
    END IF;
END;
$$;

COMMIT;
