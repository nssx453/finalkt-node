const Joi = require("joi");

const prisma = require("../db");
const auth = require("../middleware/auth");
const validate = require("../middleware/validate");
const asyncHandler = require("../utils/asyncHandler");
const { fail, success } = require("../utils/response");

const routeSchema = Joi.object({
    title: Joi.string().min(1).max(100).required(),
    description: Joi.string().max(1000).optional(),
    snailId: Joi.number().integer().positive().required()
});

const stopSchema = Joi.object({
    name: Joi.string().min(1).max(120).required(),
    description: Joi.string().max(500).optional(),
    order: Joi.number().integer().positive().required()
});

module.exports = (app) => {
    app.post(
        "/api/routes",
        auth,
        validate(routeSchema),
        asyncHandler(async (req, res, next) => {
            const { title, description, snailId } = req.validatedBody;

            const snail = await prisma.snail.findUnique({ where: { id: snailId } });
            if (!snail) return next(fail(404, "SNAIL_NOT_FOUND", "Улитка не найдена"));

            if (snail.ownerId !== req.user.id && req.user.role !== "ADMIN") {
                return next(
                    fail(403, "FORBIDDEN", "Можно создавать маршрут только для своей улитки")
                );
            }

            const route = await prisma.route.create({
                data: { title, description, snailId, authorId: req.user.id },
                include: { stops: true }
            });

            return success(res, route, 201);
        })
    );

    app.get(
        "/api/routes",
        asyncHandler(async (req, res) => {
            const page = Math.max(Number(req.query.page) || 1, 1);
            const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
            const search = req.query.search ? String(req.query.search) : "";
            const snailId = req.query.snailId ? Number(req.query.snailId) : undefined;
            const authorId = req.query.authorId ? Number(req.query.authorId) : undefined;
            const sort = String(req.query.sort || "-createdAt");

            const where = {
                ...(search ? { title: { contains: search, mode: "insensitive" } } : {}),
                ...(snailId ? { snailId } : {}),
                ...(authorId ? { authorId } : {})
            };

            const orderBy = sort.startsWith("-")
                ? { [sort.slice(1)]: "desc" }
                : { [sort]: "asc" };

            const [routes, total] = await Promise.all([
                prisma.route.findMany({
                    where,
                    include: {
                        stops: { orderBy: { order: "asc" } },
                        snail: true
                    },
                    skip: (page - 1) * limit,
                    take: limit,
                    orderBy
                }),
                prisma.route.count({ where })
            ]);

            return success(res, routes, 200, {
                page, limit, total, totalPages: Math.ceil(total / limit)
            });
        })
    );

    app.get(
        "/api/routes/:id",
        asyncHandler(async (req, res, next) => {
            const id = Number(req.params.id);
            if (!Number.isInteger(id) || id < 1) {
                return next(fail(400, "INVALID_ID", "Некорректный ID"));
            }

            const route = await prisma.route.findUnique({
                where: { id },
                include: {
                    stops: { orderBy: { order: "asc" } },
                    snail: true
                }
            });

            if (!route) return next(fail(404, "NOT_FOUND", "Маршрут не найден"));
            return success(res, route);
        })
    );

    app.patch(
        "/api/routes/:id",
        auth,
        validate(
            Joi.object({
                title: Joi.string().min(1).max(100).optional(),
                description: Joi.string().max(1000).optional(),
                snailId: Joi.number().integer().positive().optional()
            })
        ),
        asyncHandler(async (req, res, next) => {
            const id = Number(req.params.id);
            const route = await prisma.route.findUnique({ where: { id } });

            if (!route) return next(fail(404, "NOT_FOUND", "Маршрут не найден"));
            if (route.authorId !== req.user.id && req.user.role !== "ADMIN") {
                return next(fail(403, "FORBIDDEN", "Это чужой маршрут"));
            }

            const updated = await prisma.route.update({
                where: { id },
                data: req.validatedBody
            });
            return success(res, updated);
        })
    );

    app.delete(
        "/api/routes/:id",
        auth,
        asyncHandler(async (req, res, next) => {
            const id = Number(req.params.id);
            const route = await prisma.route.findUnique({ where: { id } });

            if (!route) return next(fail(404, "NOT_FOUND", "Маршрут не найден"));
            if (route.authorId !== req.user.id && req.user.role !== "ADMIN") {
                return next(fail(403, "FORBIDDEN", "Это чужой маршрут"));
            }

            await prisma.route.delete({ where: { id } });
            return res.status(204).send();
        })
    );

    app.post(
        "/api/routes/:id/stops",
        auth,
        validate(stopSchema),
        asyncHandler(async (req, res, next) => {
            const id = Number(req.params.id);
            const route = await prisma.route.findUnique({ where: { id } });

            if (!route) return next(fail(404, "NOT_FOUND", "Маршрут не найден"));
            if (route.authorId !== req.user.id && req.user.role !== "ADMIN") {
                return next(fail(403, "FORBIDDEN", "Это чужой маршрут"));
            }

            const stop = await prisma.stop.create({
                data: { ...req.validatedBody, routeId: id }
            });
            return success(res, stop, 201);
        })
    );
};