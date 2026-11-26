const jwt = require("jsonwebtoken");
const config = require("../config");

function createAccessToken(user) {
    return jwt.sign({ sub: user.id, role: user.role }, config.jwt.accessSecret, {
        expiresIn: config.jwt.accessTtl
    });
}

function createRefreshToken(user) {
    return jwt.sign({ sub: user.id }, config.jwt.refreshSecret, {
        expiresIn: config.jwt.refreshTtl
    });
}

module.exports = { createAccessToken, createRefreshToken };