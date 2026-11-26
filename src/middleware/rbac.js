const { fail } = require("../utils/response");

module.exports = (...roles) => (req, res, next) => {
    if (!req.user) return next(fail(401, "UNAUTHORIZED", "Требуется авторизация"));
    if (!roles.includes(req.user.role)) {
        return next(fail(403, "FORBIDDEN", "Недостаточно прав"));
    }
    next();
};