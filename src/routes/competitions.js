const Joi = require("joi");

const prisma = require("../db");
const auth = require("../middleware/auth");
const allowRoles = require("../middleware/rbac");
const validate = require("../middleware/validate");
const asyncHandler = require("../utils/asyncHandler");
const { fail, success } = require("../utils/response");

const competitionSchema = Joi.object({
    title: Joi.string().min(1).max(150).required(),
    theme: Joi.string().max(300).optional(),
    status: Joi.string().valid("DRAFT", "ACTIVE", "FINISHED").default("DRAFT"),
    startsAt: Joi.date().iso().required(),
    endsAt: Joi.date().iso().greater(Joi.ref("startsAt")).required()
});

module.exports = (app) => {
    app.post(
        "/api/competitions",
        auth,
        allowRoles("ADMIN"),
        validate(competitionSchema),
        asyncHandler(async (req, res) => {
            const competition = await prisma.competition.create({
                data: req.validatedBody
            });
            return success(res, competition, 201);
        })
    );

    app.get(
        "/api/competitions",
        asyncHandler(async (req, res) => {
            const page = Math.max(Number(req.query.page) || 1, 1);
            const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
            const status = req.query.status ? String(req.query.status) : undefined;

            const where = status ? { status } : {};

            const [competitions, total] = await Promise.all([
                prisma.competition.findMany({
                    where,
                    skip: (page - 1) * limit,
                    take: limit,
                    orderBy: { createdAt: "desc" }
                }),
                prisma.competition.count({ where })
            ]);

            return success(res, competitions, 200, {
                page, limit, total, totalPages: Math.ceil(total / limit)
            });
        })
    );

    app.get(
        "/api/competitions/:id",
        asyncHandler(async (req, res, next) => {
            const id = Number(req.params.id);
            if (!Number.isInteger(id) || id < 1) {
                return next(fail(400, "INVALID_ID", "Некорректный ID"));
            }

            const competition = await prisma.competition.findUnique({
                where: { id },
                include: { participations: { include: { route: true } } }
            });

            if (!competition) return next(fail(404, "NOT_FOUND", "Соревнование не найдено"));
            return success(res, competition);
        })
    );

    app.patch(
        "/api/competitions/:id",
        auth,
        allowRoles("ADMIN"),
        validate(
            Joi.object({
                title: Joi.string().min(1).max(150).optional(),
                theme: Joi.string().max(300).optional(),
                status: Joi.string().valid("DRAFT", "ACTIVE", "FINISHED").optional(),
                startsAt: Joi.date().iso().optional(),
                endsAt: Joi.date().iso().optional()
            })
        ),
        asyncHandler(async (req, res, next) => {
            const id = Number(req.params.id);
            const exists = await prisma.competition.findUnique({ where: { id } });
            if (!exists) return next(fail(404, "NOT_FOUND", "Соревнование не найдено"));

            const updated = await prisma.competition.update({
                where: { id },
                data: req.validatedBody
            });
            return success(res, updated);
        })
    );

    app.delete(
        "/api/competitions/:id",
        auth,
        allowRoles("ADMIN"),
        asyncHandler(async (req, res, next) => {
            const id = Number(req.params.id);
            const exists = await prisma.competition.findUnique({ where: { id } });
            if (!exists) return next(fail(404, "NOT_FOUND", "Соревнование не найдено"));

            await prisma.competition.delete({ where: { id } });
            return res.status(204).send();
        })
    );

    app.post(
        "/api/competitions/:id/routes",
        auth,
        validate(Joi.object({ routeId: Joi.number().integer().positive().required() })),
        asyncHandler(async (req, res, next) => {
            const competitionId = Number(req.params.id);
            const { routeId } = req.validatedBody;

            const [competition, route] = await Promise.all([
                prisma.competition.findUnique({ where: { id: competitionId } }),
                prisma.route.findUnique({ where: { id: routeId } })
            ]);

            if (!competition) return next(fail(404, "NOT_FOUND", "Соревнование не найдено"));
            if (!route) return next(fail(404, "ROUTE_NOT_FOUND", "Маршрут не найден"));
            if (route.authorId !== req.user.id && req.user.role !== "ADMIN") {
                return next(fail(403, "FORBIDDEN", "Можно регистрировать только свой маршрут"));
            }

            const participation = await prisma.participation.create({
                data: { competitionId, routeId }
            });
            return success(res, participation, 201);
        })
    );

    app.post(
        "/api/competitions/:id/votes",
        auth,
        allowRoles("USER", "ADMIN"),
        validate(
            Joi.object({
                routeId: Joi.number().integer().positive().required(),
                value: Joi.number().integer().min(1).max(5).default(1)
            })
        ),
        asyncHandler(async (req, res, next) => {
            const competitionId = Number(req.params.id);
            const { routeId, value } = req.validatedBody;

            const competition = await prisma.competition.findUnique({
                where: { id: competitionId }
            });
            if (!competition) return next(fail(404, "NOT_FOUND", "Соревнование не найдено"));
            if (competition.status !== "ACTIVE") {
                return next(fail(400, "COMPETITION_NOT_ACTIVE", "Голосование недоступно"));
            }

            const participation = await prisma.participation.findUnique({
                where: { competitionId_routeId: { competitionId, routeId } }
            });
            if (!participation) {
                return next(fail(400, "ROUTE_NOT_IN_COMPETITION", "Маршрут не участвует"));
            }

            const vote = await prisma.vote.create({
                data: { competitionId, routeId, userId: req.user.id, value }
            });

            return success(res, vote, 201);
        })
    );

    app.get(
        "/api/competitions/:id/leaderboard",
        asyncHandler(async (req, res, next) => {
            const competitionId = Number(req.params.id);
            const competition = await prisma.competition.findUnique({
                where: { id: competitionId }
            });
            if (!competition) return next(fail(404, "NOT_FOUND", "Соревнование не найдено"));

            const grouped = await prisma.vote.groupBy({
                by: ["routeId"],
                where: { competitionId },
                _sum: { value: true },
                _count: { _all: true },
                orderBy: { _sum: { value: "desc" } }
            });

            const routeIds = grouped.map((g) => g.routeId);
            const routes = await prisma.route.findMany({
                where: { id: { in: routeIds } },
                include: { snail: true }
            });
            const byId = new Map(routes.map((r) => [r.id, r]));

            const leaderboard = grouped.map((g, i) => ({
                rank: i + 1,
                routeId: g.routeId,
                route: byId.get(g.routeId) || null,
                totalScore: g._sum.value || 0,
                votesCount: g._count._all
            }));

            return success(res, leaderboard);
        })
    );
};