SELECT
    u.first_name,
    u.last_name,
    r.code,
    r.name AS role_name,
    ur.granted_at
FROM users u
JOIN user_roles ur
    ON ur.user_id = u.id
JOIN roles r
    ON r.id = ur.role_id
WHERE LOWER(u.email) = 'prince@example.com'
  AND u.deleted_at IS NULL
  AND u.status = 'active'
  AND ur.revoked_at IS NULL
ORDER BY r.name;