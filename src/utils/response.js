function success(res, data, status = 200, meta) {
    const body = { success: true, data };
    if (meta) body.meta = meta;
    return res.status(status).json(body);
}

function fail(status, code, message, details) {
    const err = new Error(message);
    err.status = status;
    err.code = code;
    if (details) err.details = details;
    return err;
}

module.exports = { success, fail };