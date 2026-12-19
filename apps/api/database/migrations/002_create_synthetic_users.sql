insert into users (email, first_name, last_name, status) values( 'prince@example.com',
    'Prince',
    'Gupta',
    'active')
    RETURNING *;


INSERT INTO users (
    email,
    first_name,
    last_name
)
VALUES (
    'admin@example.com',
    'System',
    'Admin',
    'active'
)
RETURNING *;