const path = require("path");

require("dotenv").config({
    path:
        process.env.NODE_ENV === "test"
            ? path.resolve(__dirname, "../../.env.test")
            : path.resolve(__dirname, "../../.env")
});

const required = ["DATABASE_URL", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"];
for (const name of required) {
    if (!process.env[name]) throw new Error(`Не задана переменная окружения ${name}`);
}

module.exports = {
    port: Number(process.env.PORT) || 3000,
    nodeEnv: process.env.NODE_ENV || "development",
    redisUrl: process.env.REDIS_URL,
    jwt: {
        accessSecret: process.env.JWT_ACCESS_SECRET,
        refreshSecret: process.env.JWT_REFRESH_SECRET,
        accessTtl: process.env.JWT_ACCESS_TTL || "15m",
        refreshTtl: process.env.JWT_REFRESH_TTL || "7d"
    }
};