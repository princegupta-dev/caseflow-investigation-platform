SELECT
    u.first_name,

    COUNT(*) AS total_assignments,

    COUNT(*) FILTER (
        WHERE ur.revoked_at IS NULL
    ) AS active_assignments,

    COUNT(*) FILTER (
        WHERE ur.revoked_at IS NOT NULL
    ) AS revoked_assignments,

    COUNT(DISTINCT ur.role_id) AS distinct_roles

FROM users u
JOIN user_roles ur
    ON ur.user_id = u.id

WHERE LOWER(u.email) = 'prince@example.com'
  AND u.deleted_at IS NULL

GROUP BY u.id, u.first_name;