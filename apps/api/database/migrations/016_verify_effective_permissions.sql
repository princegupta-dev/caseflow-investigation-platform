
SELECT DISTINCT
    p.code,
    p.name

FROM users u

JOIN user_roles ur
    ON ur.user_id = u.id

JOIN roles r
    ON r.id = ur.role_id

JOIN role_permissions rp
    ON rp.role_id = r.id

JOIN permissions p
    ON p.id = rp.permission_id

WHERE LOWER(u.email) = 'prince@example.com'
    AND u.deleted_at IS NULL
    AND u.status = 'active'
    AND ur.revoked_at IS NULL
    AND rp.revoked_at IS NULL

ORDER BY p.code;
