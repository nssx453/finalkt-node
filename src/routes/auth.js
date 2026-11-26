const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Joi = require("joi");

const prisma = require("../db");
const config = require("../config");
const validate = require("../middleware/validate");
const auth = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");
const { fail, success } = require("../utils/response");
const { createAccessToken, createRefreshToken } = require("../utils/jwt");

const credentialsSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(8).max(100).required()
});

module.exports = (app) => {
    app.post(
        "/api/auth/register",
        validate(credentialsSchema),
        asyncHandler(async (req, res) => {
            const { email, password } = req.validatedBody;
            const passwordHash = await bcrypt.hash(password, 10);

            const user = await prisma.user.create({
                data: { email, password: passwordHash },
                select: { id: true, email: true, role: true, createdAt: true }
            });

            return success(res, user, 201);
        })
    );

    app.post(
        "/api/auth/login",
        validate(credentialsSchema),
        asyncHandler(async (req, res, next) => {
            const { email, password } = req.validatedBody;

            const user = await prisma.user.findUnique({ where: { email } });

            if (!user || !(await bcrypt.compare(password, user.password))) {
                return next(fail(401, "INVALID_CREDENTIALS", "Неверный email или пароль"));
            }

            const accessToken = createAccessToken(user);
            const refreshToken = createRefreshToken(user);
            const tokenHash = await bcrypt.hash(refreshToken, 10);
            const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

            await prisma.refreshToken.upsert({
                where: { userId: user.id },
                create: { userId: user.id, tokenHash, expiresAt },
                update: { tokenHash, expiresAt }
            });

            return success(res, { accessToken, refreshToken });
        })
    );

    app.post(
        "/api/auth/refresh",
        asyncHandler(async (req, res, next) => {
            const { refreshToken } = req.body;

            if (!refreshToken) {
                return next(fail(400, "VALIDATION_ERROR", "Не передан refreshToken"));
            }

            const payload = jwt.verify(refreshToken, config.jwt.refreshSecret, (err, p) =>
                err ? null : p
            );

            if (!payload) {
                return next(fail(401, "INVALID_REFRESH_TOKEN", "Refresh-токен недействителен"));
            }

            const saved = await prisma.refreshToken.findUnique({
                where: { userId: Number(payload.sub) }
            });

            const matches =
                saved &&
                saved.expiresAt > new Date() &&
                (await bcrypt.compare(refreshToken, saved.tokenHash));

            if (!matches) {
                return next(fail(401, "INVALID_REFRESH_TOKEN", "Refresh-токен не найден"));
            }

            const user = await prisma.user.findUnique({ where: { id: Number(payload.sub) } });
            return success(res, { accessToken: createAccessToken(user) });
        })
    );

    app.post(
        "/api/auth/logout",
        auth,
        asyncHandler(async (req, res) => {
            await prisma.refreshToken.deleteMany({ where: { userId: req.user.id } });
            return success(res, { message: "Вы вышли из аккаунта" });
        })
    );

    app.get(
        "/api/auth/me",
        auth,
        asyncHandler(async (req, res) => {
            const user = await prisma.user.findUnique({
                where: { id: req.user.id },
                select: { id: true, email: true, role: true, createdAt: true }
            });
            return success(res, user);
        })
    );
};