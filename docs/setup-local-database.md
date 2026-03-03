# Local database setup

Signup and the app need a running PostgreSQL database. Use **one** of the options below.

---

## Option A: Homebrew (Mac)

1. **Install PostgreSQL**
   ```bash
   brew install postgresql@16
   brew services start postgresql@16
   ```

2. **Create the database and user** (one-time)
   ```bash
   # Connect as your Mac user
   psql postgres -c "CREATE USER cc_user WITH PASSWORD 'cc_password';"
   psql postgres -c "CREATE DATABASE cc_db OWNER cc_user;"
   psql postgres -c "GRANT ALL PRIVILEGES ON DATABASE cc_db TO cc_user;"
   ```
   If `psql` isn’t in your PATH after installing:
   ```bash
   /opt/homebrew/opt/postgresql@16/bin/psql postgres -c "CREATE USER cc_user WITH PASSWORD 'cc_password';"
   /opt/homebrew/opt/postgresql@16/bin/psql postgres -c "CREATE DATABASE cc_db OWNER cc_user;"
   /opt/homebrew/opt/postgresql@16/bin/psql postgres -c "GRANT ALL PRIVILEGES ON DATABASE cc_db TO cc_user;"
   ```

3. **Enable pgvector** (required for embeddings later)
   ```bash
   brew install pgvector
   # Then connect to cc_db and run: CREATE EXTENSION IF NOT EXISTS vector;
   psql -U cc_user -d cc_db -c "CREATE EXTENSION IF NOT EXISTS vector;"
   ```

4. **Apply the schema**
   ```bash
   npm run prisma:db:push
   # or: ./node_modules/.bin/prisma db push
   ```

Your `.env` already has:
`DATABASE_URL=postgresql://cc_user:cc_password@localhost:5432/cc_db`

---

## Option B: Docker

If you use Docker:

```bash
docker compose up -d db
./node_modules/.bin/prisma db push
```

---

## Option C: Neon (free cloud Postgres)

1. Go to [neon.tech](https://neon.tech) and create a free account and project.
2. Copy the connection string (e.g. `postgresql://user:pass@ep-xxx.region.aws.neon.tech/neondb?sslmode=require`).
3. In `.env` set:
   ```bash
   DATABASE_URL=postgresql://user:pass@ep-xxx.region.aws.neon.tech/neondb?sslmode=require
   ```
4. In the Neon SQL editor run: `CREATE EXTENSION IF NOT EXISTS vector;`
5. Then:
   ```bash
   ./node_modules/.bin/prisma db push
   ```

---

After the database is running and `prisma db push` succeeds, restart the dev server and try signup again.
