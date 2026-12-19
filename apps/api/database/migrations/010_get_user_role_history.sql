SELECT
    ur.id AS assignment_id,
    u.first_name,
    r.name AS role_name,

    CASE
        WHEN ur.revoked_at IS NULL THEN 'ACTIVE'
        ELSE 'REVOKED'
    END AS assignment_status,

    ur.granted_at,
    grantor.email AS granted_by,

    ur.revoked_at,
    revoker.email AS revoked_by,
    ur.revocation_reason

FROM user_roles ur

JOIN users u
    ON u.id = ur.user_id

JOIN roles r
    ON r.id = ur.role_id

LEFT JOIN users grantor
    ON grantor.id = ur.granted_by

LEFT JOIN users revoker
    ON revoker.id = ur.revoked_by

WHERE LOWER(u.email) = 'prince@example.com'
  AND u.deleted_at IS NULL

ORDER BY ur.granted_at ASC, r.name;