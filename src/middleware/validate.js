const { fail } = require("../utils/response");

module.exports = (schema) => (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
        abortEarly: false,
        stripUnknown: true
    });

    if (error) {
        return next(
            fail(
                400,
                "VALIDATION_ERROR",
                "Некорректные данные",
                error.details.map((d) => ({ path: d.path.join("."), message: d.message }))
            )
        );
    }

    req.validatedBody = value;
    next();
};