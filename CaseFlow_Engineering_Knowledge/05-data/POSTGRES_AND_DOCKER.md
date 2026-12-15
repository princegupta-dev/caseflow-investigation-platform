# Milestone 5.4 — PostgreSQL on Docker/Colima

## Mental model
macOS Docker CLI talks to Docker daemon inside Colima Linux VM through a socket. CLI is the client, Engine executes containers, Compose declares multiple services/network/volumes. Image = packaged filesystem/template; container = instance; named volume = persistent data outside a container's writable layer. Removing a container need not remove a volume; `docker compose down -v` can delete data, so never run on important data.

PostgreSQL hierarchy: server/cluster → database → schema → table → rows/columns. psql is a client, not database itself. Meta commands \l (databases), \dt (tables visible in search path), \q (exit) differ from SQL.

## Verified conversation evidence (not run again)
- Shell message `-bash: Must: command not found` appeared at login; cause not established, no fix confirmed. zsh default notice unrelated to DB.
- Docker CLI 29.10.1; Compose 5.8.0.
- Initial `docker info` context colima failed: missing `/Users/tech/.colima/default/docker.sock`.
- `colima start` completed; Docker Engine 29.5.2 on ARM64 Linux, Ubuntu 24.04.4 LTS, 2 CPUs, 1.913 GiB memory.
- `docker run --rm hello-world` pulled ARM64 image and printed success.
- From `/Users/tech/Projects/caseflow-investigation-platform`, touched `infrastructure/docker/.env`; `git check-ignore infrastructure/docker/.env` printed path before and after.
- Touched `infrastructure/docker/docker-compose.yml`; `docker compose -f infrastructure/docker/docker-compose.yml up -d` pulled postgres:17-alpine, created docker_default network, docker_caseflow_postgres_data volume, started caseflow-postgres.
- docker ps: healthy, container port 5432 published as `0.0.0.0:5432` and IPv6. `docker inspect --format='{{.State.Health.Status}}' caseflow-postgres` → healthy.
- `docker exec -it caseflow-postgres psql -U caseflow_user -d caseflow` → psql 17.12.
- SELECT version() returned PostgreSQL 17.12 on aarch64-unknown-linux-musl, GCC 15.2.0, 64-bit.
- SELECT current_database() → caseflow; SELECT current_user → caseflow_user; SELECT NOW() → 2026-12-13 18:27:31.143604+00.
- \l listed caseflow, postgres, template0, template1, all owned by caseflow_user in shown output.
- \dt → Did not find any relations.
- \q exited.

Connection inside container does not demonstrate a host TCP connection or application connection pool. Health check only demonstrates defined condition. Actual Compose and env values not accessible here.

## Reproduce (commands from history)
```bash
colima start
docker info
docker run --rm hello-world
docker compose -f infrastructure/docker/docker-compose.yml up -d
docker ps
docker inspect --format='{{.State.Health.Status}}' caseflow-postgres
git check-ignore infrastructure/docker/.env
docker exec -it caseflow-postgres psql -U caseflow_user -d caseflow
```
```sql
SELECT version();
SELECT current_database();
SELECT current_user;
SELECT NOW();
\l
\dt
\q
```
The last three are psql meta-commands. These were supplied with outputs. Do not expose .env values.

## Improvements pending
Local development should typically use `127.0.0.1:5432:5432` instead of all-interface binding; check port conflicts and VM networking. Provide .env.example with placeholders; verify .env not tracked rather than just ignored. PostgreSQL official image initialization variables apply on new volume; changing env after initialization does not magically rotate password. If POSTGRES_USER set to caseflow_user it is bootstrap superuser; use separate least-privileged app role in production. Inspect actual configuration safely. Test volume persistence across container recreation with disposable lab table; never delete named volume to test persistence. Add migrations and connection pool with bounded size and timeouts.

**Next:** UUID/BIGINT and first RBAC migration, not another Docker installation lesson.
