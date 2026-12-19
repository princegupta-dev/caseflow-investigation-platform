INSERT INTO user_roles (
    user_id,
    role_id,
    granted_by
)
SELECT
    u.id,
    r.id,
    a.id
FROM users u
CROSS JOIN roles r
CROSS JOIN users a
WHERE LOWER(u.email) = 'prince@example.com'
  AND u.deleted_at IS NULL
  AND LOWER(a.email) = 'admin@example.com'
  AND a.deleted_at IS NULL
  AND r.code IN ('INVESTIGATOR', 'SUPERVISOR')
RETURNING *;