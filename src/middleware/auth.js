const jwt = require("jsonwebtoken");
const config = require("../config");
const { fail } = require("../utils/response");

module.exports = (req, res, next) => {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
        return next(fail(401, "UNAUTHORIZED", "Требуется авторизация"));
    }

    const token = header.slice("Bearer ".length);

    jwt.verify(token, config.jwt.accessSecret, (err, payload) => {
        if (err) {
            return next(fail(401, "INVALID_TOKEN", "Токен недействителен или истёк"));
        }
        req.user = { id: Number(payload.sub), role: payload.role };
        next();
    });
};