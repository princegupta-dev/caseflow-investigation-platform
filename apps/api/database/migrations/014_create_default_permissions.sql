
BEGIN;

INSERT INTO permissions (code, name, description)
VALUES
(
    'investigations:create',
    'Create Investigation',
    'Allows creation of investigations'
),
(
    'investigations:read',
    'Read Investigation',
    'Allows investigation access subject to resource policy'
),
(
    'investigations:review',
    'Review Investigation',
    'Allows reviewing investigations'
),
(
    'investigations:close',
    'Close Investigation',
    'Allows closing investigations'
),
(
    'investigations:reopen',
    'Reopen Investigation',
    'Allows reopening closed investigations'
),
(
    'evidence:upload',
    'Upload Evidence',
    'Allows uploading investigation evidence'
),
(
    'evidence:read',
    'Read Evidence',
    'Allows evidence access subject to resource policy'
),
(
    'users:manage',
    'Manage Users',
    'Allows managing user accounts'
),
(
    'roles:assign',
    'Assign Roles',
    'Allows authorized role assignment'
);

COMMIT;
