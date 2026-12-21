
BEGIN;

WITH new_investigation AS (
    INSERT INTO investigations (
        title,
        description,
        priority,
        created_by
    )
    SELECT
        'Synthetic Investigation 001',
        'CaseFlow development experiment',
        'HIGH',
        id
    FROM users
    WHERE LOWER(email) = 'prince@example.com'
        AND deleted_at IS NULL
        AND status = 'active'

    RETURNING id, created_by, status, version
)

INSERT INTO investigation_status_history (
    investigation_id,
    actor_id,
    event_type,
    previous_status,
    current_status,
    version
)
SELECT
    id,
    created_by,
    'CASE_CREATED',
    NULL,
    status,
    version
FROM new_investigation

RETURNING *;

COMMIT;
