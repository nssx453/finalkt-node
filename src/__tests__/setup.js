process.env.DATABASE_URL =
    process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/snaildb_test";
process.env.JWT_ACCESS_SECRET = "test_access";
process.env.JWT_REFRESH_SECRET = "test_refresh";