module.exports = (err, req, res, next) => {
    if (err.code === "P2002") {
        return res.status(409).json({
            success: false,
            error: {
                code: "CONFLICT",
                message: "Ресурс с такими уникальными полями уже существует",
                details: err.meta?.target || []
            }
        });
    }

    if (err.code === "P2025") {
        return res.status(404).json({
            success: false,
            error: { code: "NOT_FOUND", message: "Ресурс не найден" }
        });
    }

    const status = err.status || 500;
    const code = err.code || (status === 500 ? "INTERNAL_ERROR" : "ERROR");
    const message = err.message || "Внутренняя ошибка сервера";

    if (status >= 500) console.error("[ERROR]", err);

    res.status(status).json({
        success: false,
        error: {
            code,
            message,
            ...(err.details ? { details: err.details } : {})
        }
    });
};