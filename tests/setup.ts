// The database client reads this on first use, so it has to be set before any test runs.
process.env.TURSO_DATABASE_URL = ':memory:'
