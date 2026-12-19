INSERT INTO roles (code, name, description)
VALUES
(
    'ADMINISTRATOR',
    'Administrator',
    'Manages users, roles and system configuration'
),
(
    'INVESTIGATOR',
    'Investigator',
    'Investigates assigned cases and manages evidence'
),
(
    'SUPERVISOR',
    'Supervisor',
    'Reviews investigations and supervises investigators'
)
RETURNING *;