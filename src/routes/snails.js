const Joi = require("joi");

const prisma = require("../db");
const auth = require("../middleware/auth");
const allowRoles = require("../middleware/rbac");
const validate = require("../middleware/validate");
const asyncHandler = require("../utils/asyncHandler");
const { fail, success } = require("../utils/response");

const snailSchema = Joi.object({
    name: Joi.string().min(1).max(80).required(),
    description: Joi.string().max(500).optional()
});

const isOwnerOrAdmin = (snail, user) =>
    snail.ownerId === user.id || user.role === "ADMIN";

module.exports = (app) => {
    app.post(
        "/api/snails",
        auth,
        allowRoles("USER", "ADMIN"),
        validate(snailSchema),
        asyncHandler(async (req, res) => {
            const snail = await prisma.snail.create({
                data: { ...req.validatedBody, ownerId: req.user.id }
            });
            return success(res, snail, 201);
        })
    );

    app.get(
        "/api/snails",
        asyncHandler(async (req, res) => {
            const page = Math.max(Number(req.query.page) || 1, 1);
            const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
            const name = req.query.name ? String(req.query.name) : "";
            const ownerId = req.query.ownerId ? Number(req.query.ownerId) : undefined;
            const sort = String(req.query.sort || "-createdAt");

            const where = {
                ...(name ? { name: { contains: name, mode: "insensitive" } } : {}),
                ...(ownerId ? { ownerId } : {})
            };

            const orderBy = sort.startsWith("-")
                ? { [sort.slice(1)]: "desc" }
                : { [sort]: "asc" };

            const [snails, total] = await Promise.all([
                prisma.snail.findMany({
                    where,
                    skip: (page - 1) * limit,
                    take: limit,
                    orderBy
                }),
                prisma.snail.count({ where })
            ]);

            return success(res, snails, 200, {
                page, limit, total, totalPages: Math.ceil(total / limit)
            });
        })
    );

    app.get(
        "/api/snails/:id",
        asyncHandler(async (req, res, next) => {
            const id = Number(req.params.id);
            if (!Number.isInteger(id) || id < 1) {
                return next(fail(400, "INVALID_ID", "Некорректный ID"));
            }

            const snail = await prisma.snail.findUnique({
                where: { id },
                include: { routes: true }
            });

            if (!snail) return next(fail(404, "NOT_FOUND", "Улитка не найдена"));
            return success(res, snail);
        })
    );

    app.patch(
        "/api/snails/:id",
        auth,
        validate(
            Joi.object({
                name: Joi.string().min(1).max(80).optional(),
                description: Joi.string().max(500).optional()
            })
        ),
        asyncHandler(async (req, res, next) => {
            const id = Number(req.params.id);
            const snail = await prisma.snail.findUnique({ where: { id } });

            if (!snail) return next(fail(404, "NOT_FOUND", "Улитка не найдена"));
            if (!isOwnerOrAdmin(snail, req.user)) {
                return next(fail(403, "FORBIDDEN", "Это чужая улитка"));
            }

            const updated = await prisma.snail.update({
                where: { id },
                data: req.validatedBody
            });
            return success(res, updated);
        })
    );

    app.delete(
        "/api/snails/:id",
        auth,
        asyncHandler(async (req, res, next) => {
            const id = Number(req.params.id);
            const snail = await prisma.snail.findUnique({ where: { id } });

            if (!snail) return next(fail(404, "NOT_FOUND", "Улитка не найдена"));
            if (!isOwnerOrAdmin(snail, req.user)) {
                return next(fail(403, "FORBIDDEN", "Это чужая улитка"));
            }

            await prisma.snail.delete({ where: { id } });
            return res.status(204).send();
        })
    );
};