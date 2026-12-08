# courses-db

See [`file-summary.md`](file-summary.md) and [`use-cases.md`](use-cases.md).

## Setup

Requires Node.js 20.9 or newer and PostgreSQL.

### 1. Database

Create a database and load the schema and sample data. You can run these from the repository root; the SQL files are in `db/`.
Note that the seed uses the `pgcrypto` extension to hash passwords, so your database user needs permission to create extensions.

```sh
createdb courses-db
psql -d courses-db -f db/schema.sql
psql -d courses-db -f db/seed.sql
```

To repopulate the database with a new seed:

```sh
psql -d courses-db -f db/reset.sql -f db/seed.sql
```

### 2. App

Move into the `app` folder and install the dependencies:

```sh
cd app
npm install
```

Create an `.env.local` in the `app` folder with two entries:

- `DATABASE_URL`: your Postgres connection string
- `SESSION_SECRET`: the key the server uses to sign session cookies. For testing purposes, any non-empty string works.

Example:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/courses-db
SESSION_SECRET=0lOudNIEF5gTvFUNqET7zzrAi1botXtkw9cgEkxhMqQ=
```

### 3. Run

```sh
npm run dev
```

Open `localhost:3000` and sign in. Every seeded account's password is `123456`.
See the first insert statement in `db/seed.sql` for a list of all users and Net IDs (e.g., student `jw1`, admin `gd1`).

Do not sign in as an instructor.
