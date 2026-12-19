UPDATE user_roles
SET revoked_at = NOW()
WHERE user_id = (
    SELECT id
    FROM users
    WHERE LOWER(email) = 'prince@example.com'
      AND deleted_at IS NULL
)
AND role_id = (
    SELECT id
    FROM roles
    WHERE code = 'INVESTIGATOR'
)
AND revoked_at IS NULL;