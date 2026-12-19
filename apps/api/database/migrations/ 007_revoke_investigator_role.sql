UPDATE user_roles ur
SET
    revoked_at = NOW(),
    revoked_by = a.id,
    revocation_reason = 'Investigator responsibilities temporarily removed'
FROM users u, roles r, users a
WHERE ur.user_id = u.id
  AND ur.role_id = r.id
  AND LOWER(u.email) = 'prince@example.com'
  AND u.deleted_at IS NULL
  AND LOWER(a.email) = 'admin@example.com'
  AND a.deleted_at IS NULL
  AND r.code = 'INVESTIGATOR'
  AND ur.revoked_at IS NULL
RETURNING ur.*;