module.exports = {
    openapi: "3.0.3",
    info: {
        title: "Парад улиток API",
        version: "1.0.0",
        description:
            "REST API платформы «Парад улиток»: улитки, маршруты, остановки, соревнования и голосование. " +
            "Побеждает не скорость, а эффектный и продуманный маршрут."
    },
    servers: [
        { url: "/api", description: "Текущий сервер" },
        { url: "http://localhost:3000/api", description: "Локальная разработка" }
    ],
    tags: [
        { name: "Auth", description: "Регистрация, логин, refresh, logout, профиль" },
        { name: "Snails", description: "Улитки" },
        { name: "Routes", description: "Маршруты и остановки" },
        { name: "Competitions", description: "Соревнования, участие и голоса" }
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT"
            }
        },
        parameters: {
            PageParam: {
                name: "page",
                in: "query",
                schema: { type: "integer", minimum: 1, default: 1 }
            },
            LimitParam: {
                name: "limit",
                in: "query",
                schema: { type: "integer", minimum: 1, maximum: 100, default: 20 }
            },
            SortParam: {
                name: "sort",
                in: "query",
                description: "Поле сортировки; префикс `-` — по убыванию",
                schema: { type: "string", example: "-createdAt" }
            },
            IdParam: {
                name: "id",
                in: "path",
                required: true,
                schema: { type: "integer", minimum: 1 }
            }
        },
        schemas: {
            User: {
                type: "object",
                properties: {
                    id: { type: "integer", example: 1 },
                    email: { type: "string", format: "email", example: "user@example.com" },
                    role: { type: "string", enum: ["USER", "ADMIN"], example: "USER" },
                    createdAt: { type: "string", format: "date-time" }
                }
            },
            AuthTokens: {
                type: "object",
                properties: {
                    accessToken: { type: "string" },
                    refreshToken: { type: "string" }
                }
            },
            Snail: {
                type: "object",
                properties: {
                    id: { type: "integer", example: 1 },
                    name: { type: "string", example: "Улитка А" },
                    description: { type: "string", nullable: true },
                    ownerId: { type: "integer", example: 1 },
                    createdAt: { type: "string", format: "date-time" }
                }
            },
            Stop: {
                type: "object",
                properties: {
                    id: { type: "integer", example: 1 },
                    name: { type: "string", example: "Старт у фонтана" },
                    description: { type: "string", nullable: true },
                    order: { type: "integer", example: 1 },
                    routeId: { type: "integer", example: 1 }
                }
            },
            Route: {
                type: "object",
                properties: {
                    id: { type: "integer", example: 1 },
                    title: { type: "string", example: "Утренняя прогулка" },
                    description: { type: "string", nullable: true },
                    snailId: { type: "integer", example: 1 },
                    authorId: { type: "integer", example: 1 },
                    createdAt: { type: "string", format: "date-time" },
                    stops: { type: "array", items: { $ref: "#/components/schemas/Stop" } },
                    snail: { $ref: "#/components/schemas/Snail" }
                }
            },
            Competition: {
                type: "object",
                properties: {
                    id: { type: "integer", example: 1 },
                    title: { type: "string", example: "Весенний парад" },
                    theme: { type: "string", nullable: true },
                    status: {
                        type: "string",
                        enum: ["DRAFT", "ACTIVE", "FINISHED"],
                        example: "ACTIVE"
                    },
                    startsAt: { type: "string", format: "date-time" },
                    endsAt: { type: "string", format: "date-time" },
                    createdAt: { type: "string", format: "date-time" }
                }
            },
            Vote: {
                type: "object",
                properties: {
                    id: { type: "integer" },
                    userId: { type: "integer" },
                    competitionId: { type: "integer" },
                    routeId: { type: "integer" },
                    value: { type: "integer", minimum: 1, maximum: 5 },
                    createdAt: { type: "string", format: "date-time" }
                }
            },
            Participation: {
                type: "object",
                properties: {
                    id: { type: "integer" },
                    competitionId: { type: "integer" },
                    routeId: { type: "integer" }
                }
            },
            LeaderboardEntry: {
                type: "object",
                properties: {
                    rank: { type: "integer", example: 1 },
                    routeId: { type: "integer", example: 5 },
                    route: { $ref: "#/components/schemas/Route" },
                    totalScore: { type: "integer", example: 42 },
                    votesCount: { type: "integer", example: 12 }
                }
            },
            ErrorResponse: {
                type: "object",
                properties: {
                    success: { type: "boolean", example: false },
                    error: {
                        type: "object",
                        properties: {
                            code: { type: "string", example: "VALIDATION_ERROR" },
                            message: { type: "string", example: "Некорректные данные" },
                            details: {
                                type: "array",
                                items: {
                                    type: "object",
                                    properties: {
                                        path: { type: "string", example: "email" },
                                        message: { type: "string", example: "email must be a valid email" }
                                    }
                                }
                            }
                        }
                    }
                }
            },
            PaginatedResponse: {
                type: "object",
                properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "array", items: {} },
                    meta: {
                        type: "object",
                        properties: {
                            page: { type: "integer", example: 1 },
                            limit: { type: "integer", example: 20 },
                            total: { type: "integer", example: 42 },
                            totalPages: { type: "integer", example: 3 }
                        }
                    }
                }
            }
        },

        responses: {
            Unauthorized: {
                description: "Пользователь не авторизован",
                content: {
                    "application/json": {
                        schema: { $ref: "#/components/schemas/ErrorResponse" },
                        example: {
                            success: false,
                            error: { code: "UNAUTHORIZED", message: "Требуется авторизация" }
                        }
                    }
                }
            },
            Forbidden: {
                description: "Недостаточно прав",
                content: {
                    "application/json": {
                        schema: { $ref: "#/components/schemas/ErrorResponse" },
                        example: {
                            success: false,
                            error: { code: "FORBIDDEN", message: "Это чужой ресурс" }
                        }
                    }
                }
            },
            NotFound: {
                description: "Ресурс не найден",
                content: {
                    "application/json": {
                        schema: { $ref: "#/components/schemas/ErrorResponse" },
                        example: {
                            success: false,
                            error: { code: "NOT_FOUND", message: "Ресурс не найден" }
                        }
                    }
                }
            },
            ValidationError: {
                description: "Ошибка валидации",
                content: {
                    "application/json": {
                        schema: { $ref: "#/components/schemas/ErrorResponse" },
                        example: {
                            success: false,
                            error: {
                                code: "VALIDATION_ERROR",
                                message: "Некорректные данные",
                                details: [{ path: "email", message: "email must be a valid email" }]
                            }
                        }
                    }
                }
            },
            Conflict: {
                description: "Конфликт (например, занятый email)",
                content: {
                    "application/json": {
                        schema: { $ref: "#/components/schemas/ErrorResponse" },
                        example: {
                            success: false,
                            error: { code: "CONFLICT", message: "Email уже занят" }
                        }
                    }
                }
            }
        }
    },
    paths: {
        "/auth/register": {
            post: {
                tags: ["Auth"],
                summary: "Регистрация",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["email", "password"],
                                properties: {
                                    email: { type: "string", format: "email" },
                                    password: { type: "string", minLength: 8, maxLength: 100 }
                                }
                            },
                            example: { email: "user@example.com", password: "password123" }
                        }
                    }
                },
                responses: {
                    201: {
                        description: "Пользователь создан",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        success: { type: "boolean", example: true },
                                        data: { $ref: "#/components/schemas/User" }
                                    }
                                }
                            }
                        }
                    },
                    400: { $ref: "#/components/responses/ValidationError" },
                    409: { $ref: "#/components/responses/Conflict" }
                }
            }
        },
        "/auth/login": {
            post: {
                tags: ["Auth"],
                summary: "Логин",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["email", "password"],
                                properties: {
                                    email: { type: "string", format: "email" },
                                    password: { type: "string" }
                                }
                            },
                            example: { email: "user@example.com", password: "password123" }
                        }
                    }
                },
                responses: {
                    200: {
                        description: "Токены выданы",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        success: { type: "boolean", example: true },
                                        data: { $ref: "#/components/schemas/AuthTokens" }
                                    }
                                }
                            }
                        }
                    },
                    400: { $ref: "#/components/responses/ValidationError" },
                    401: {
                        description: "Неверный email или пароль",
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/ErrorResponse" },
                                example: {
                                    success: false,
                                    error: { code: "INVALID_CREDENTIALS", message: "Неверный email или пароль" }
                                }
                            }
                        }
                    }
                }
            }
        },
        "/auth/refresh": {
            post: {
                tags: ["Auth"],
                summary: "Обновить access-токен по refresh-токену",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["refreshToken"],
                                properties: { refreshToken: { type: "string" } }
                            }
                        }
                    }
                },
                responses: {
                    200: {
                        description: "Новый access-токен",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        success: { type: "boolean", example: true },
                                        data: {
                                            type: "object",
                                            properties: { accessToken: { type: "string" } }
                                        }
                                    }
                                }
                            }
                        }
                    },
                    400: { $ref: "#/components/responses/ValidationError" },
                    401: {
                        description: "Refresh-токен недействителен",
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/ErrorResponse" }
                            }
                        }
                    }
                }
            }
        },
        "/auth/logout": {
            post: {
                tags: ["Auth"],
                summary: "Выход из аккаунта (удаление refresh-токена)",
                security: [{ bearerAuth: [] }],
                responses: {
                    200: { description: "Выход выполнен" },
                    401: { $ref: "#/components/responses/Unauthorized" }
                }
            }
        },
        "/auth/me": {
            get: {
                tags: ["Auth"],
                summary: "Текущий пользователь",
                security: [{ bearerAuth: [] }],
                responses: {
                    200: {
                        description: "OK",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        success: { type: "boolean", example: true },
                                        data: { $ref: "#/components/schemas/User" }
                                    }
                                }
                            }
                        }
                    },
                    401: { $ref: "#/components/responses/Unauthorized" }
                }
            }
        },
        "/snails": {
            get: {
                tags: ["Snails"],
                summary: "Список улиток",
                parameters: [
                    { $ref: "#/components/parameters/PageParam" },
                    { $ref: "#/components/parameters/LimitParam" },
                    { name: "name", in: "query", schema: { type: "string" } },
                    { name: "ownerId", in: "query", schema: { type: "integer" } },
                    { $ref: "#/components/parameters/SortParam" }
                ],
                responses: {
                    200: {
                        description: "OK",
                        content: {
                            "application/json": {
                                schema: {
                                    allOf: [
                                        { $ref: "#/components/schemas/PaginatedResponse" },
                                        {
                                            type: "object",
                                            properties: {
                                                data: { type: "array", items: { $ref: "#/components/schemas/Snail" } }
                                            }
                                        }
                                    ]
                                }
                            }
                        }
                    }
                }
            },
            post: {
                tags: ["Snails"],
                summary: "Создать улитку",
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["name"],
                                properties: {
                                    name: { type: "string", minLength: 1, maxLength: 80 },
                                    description: { type: "string", maxLength: 500 }
                                }
                            },
                            example: { name: "Улитка А", description: "Любит утренние прогулки" }
                        }
                    }
                },
                responses: {
                    201: {
                        description: "Улитка создана",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        success: { type: "boolean", example: true },
                                        data: { $ref: "#/components/schemas/Snail" }
                                    }
                                }
                            }
                        }
                    },
                    400: { $ref: "#/components/responses/ValidationError" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                    403: { $ref: "#/components/responses/Forbidden" }
                }
            }
        },
        "/snails/{id}": {
            get: {
                tags: ["Snails"],
                summary: "Улитка по ID",
                parameters: [{ $ref: "#/components/parameters/IdParam" }],
                responses: {
                    200: {
                        description: "OK",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        success: { type: "boolean", example: true },
                                        data: { $ref: "#/components/schemas/Snail" }
                                    }
                                }
                            }
                        }
                    },
                    400: { $ref: "#/components/responses/ValidationError" },
                    404: { $ref: "#/components/responses/NotFound" }
                }
            },
            patch: {
                tags: ["Snails"],
                summary: "Обновить улитку (владелец или ADMIN)",
                security: [{ bearerAuth: [] }],
                parameters: [{ $ref: "#/components/parameters/IdParam" }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    name: { type: "string", minLength: 1, maxLength: 80 },
                                    description: { type: "string", maxLength: 500 }
                                }
                            }
                        }
                    }
                },
                responses: {
                    200: { description: "Обновлено" },
                    400: { $ref: "#/components/responses/ValidationError" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                    403: { $ref: "#/components/responses/Forbidden" },
                    404: { $ref: "#/components/responses/NotFound" }
                }
            },
            delete: {
                tags: ["Snails"],
                summary: "Удалить улитку (владелец или ADMIN)",
                security: [{ bearerAuth: [] }],
                parameters: [{ $ref: "#/components/parameters/IdParam" }],
                responses: {
                    204: { description: "Удалено" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                    403: { $ref: "#/components/responses/Forbidden" },
                    404: { $ref: "#/components/responses/NotFound" }
                }
            }
        },
        "/routes": {
            get: {
                tags: ["Routes"],
                summary: "Список маршрутов",
                parameters: [
                    { $ref: "#/components/parameters/PageParam" },
                    { $ref: "#/components/parameters/LimitParam" },
                    { name: "search", in: "query", schema: { type: "string" } },
                    { name: "snailId", in: "query", schema: { type: "integer" } },
                    { name: "authorId", in: "query", schema: { type: "integer" } },
                    { $ref: "#/components/parameters/SortParam" }
                ],
                responses: {
                    200: {
                        description: "OK",
                        content: {
                            "application/json": {
                                schema: {
                                    allOf: [
                                        { $ref: "#/components/schemas/PaginatedResponse" },
                                        {
                                            type: "object",
                                            properties: {
                                                data: { type: "array", items: { $ref: "#/components/schemas/Route" } }
                                            }
                                        }
                                    ]
                                }
                            }
                        }
                    }
                }
            },
            post: {
                tags: ["Routes"],
                summary: "Создать маршрут (для своей улитки)",
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["title", "snailId"],
                                properties: {
                                    title: { type: "string", minLength: 1, maxLength: 100 },
                                    description: { type: "string", maxLength: 1000 },
                                    snailId: { type: "integer", minimum: 1 }
                                }
                            },
                            example: { title: "Утренняя прогулка", snailId: 1 }
                        }
                    }
                },
                responses: {
                    201: {
                        description: "Создан",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        success: { type: "boolean", example: true },
                                        data: { $ref: "#/components/schemas/Route" }
                                    }
                                }
                            }
                        }
                    },
                    400: { $ref: "#/components/responses/ValidationError" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                    403: { $ref: "#/components/responses/Forbidden" },
                    404: { $ref: "#/components/responses/NotFound" }
                }
            }
        },
        "/routes/{id}": {
            get: {
                tags: ["Routes"],
                summary: "Маршрут по ID (с остановками)",
                parameters: [{ $ref: "#/components/parameters/IdParam" }],
                responses: {
                    200: {
                        description: "OK",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        success: { type: "boolean", example: true },
                                        data: { $ref: "#/components/schemas/Route" }
                                    }
                                }
                            }
                        }
                    },
                    404: { $ref: "#/components/responses/NotFound" }
                }
            },
            patch: {
                tags: ["Routes"],
                summary: "Обновить маршрут (автор или ADMIN)",
                security: [{ bearerAuth: [] }],
                parameters: [{ $ref: "#/components/parameters/IdParam" }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    title: { type: "string" },
                                    description: { type: "string" },
                                    snailId: { type: "integer" }
                                }
                            }
                        }
                    }
                },
                responses: {
                    200: { description: "Обновлено" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                    403: { $ref: "#/components/responses/Forbidden" },
                    404: { $ref: "#/components/responses/NotFound" }
                }
            },
            delete: {
                tags: ["Routes"],
                summary: "Удалить маршрут (автор или ADMIN)",
                security: [{ bearerAuth: [] }],
                parameters: [{ $ref: "#/components/parameters/IdParam" }],
                responses: {
                    204: { description: "Удалено" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                    403: { $ref: "#/components/responses/Forbidden" },
                    404: { $ref: "#/components/responses/NotFound" }
                }
            }
        },
        "/routes/{id}/stops": {
            post: {
                tags: ["Routes"],
                summary: "Добавить остановку в маршрут",
                security: [{ bearerAuth: [] }],
                parameters: [{ $ref: "#/components/parameters/IdParam" }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["name", "order"],
                                properties: {
                                    name: { type: "string", minLength: 1, maxLength: 120 },
                                    description: { type: "string", maxLength: 500 },
                                    order: { type: "integer", minimum: 1 }
                                }
                            },
                            example: { name: "Старт у фонтана", order: 1 }
                        }
                    }
                },
                responses: {
                    201: {
                        description: "Остановка создана",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        success: { type: "boolean", example: true },
                                        data: { $ref: "#/components/schemas/Stop" }
                                    }
                                }
                            }
                        }
                    },
                    400: { $ref: "#/components/responses/ValidationError" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                    403: { $ref: "#/components/responses/Forbidden" },
                    404: { $ref: "#/components/responses/NotFound" }
                }
            }
        },

        // ═════════════════════════ COMPETITIONS ═════════════════════════
        "/competitions": {
            get: {
                tags: ["Competitions"],
                summary: "Список соревнований",
                parameters: [
                    { $ref: "#/components/parameters/PageParam" },
                    { $ref: "#/components/parameters/LimitParam" },
                    {
                        name: "status",
                        in: "query",
                        schema: { type: "string", enum: ["DRAFT", "ACTIVE", "FINISHED"] }
                    }
                ],
                responses: {
                    200: {
                        description: "OK",
                        content: {
                            "application/json": {
                                schema: {
                                    allOf: [
                                        { $ref: "#/components/schemas/PaginatedResponse" },
                                        {
                                            type: "object",
                                            properties: {
                                                data: {
                                                    type: "array",
                                                    items: { $ref: "#/components/schemas/Competition" }
                                                }
                                            }
                                        }
                                    ]
                                }
                            }
                        }
                    }
                }
            },
            post: {
                tags: ["Competitions"],
                summary: "Создать соревнование (только ADMIN)",
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["title", "startsAt", "endsAt"],
                                properties: {
                                    title: { type: "string", maxLength: 150 },
                                    theme: { type: "string", maxLength: 300 },
                                    status: { type: "string", enum: ["DRAFT", "ACTIVE", "FINISHED"] },
                                    startsAt: { type: "string", format: "date-time" },
                                    endsAt: { type: "string", format: "date-time" }
                                }
                            }
                        }
                    }
                },
                responses: {
                    201: {
                        description: "Создано",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        success: { type: "boolean", example: true },
                                        data: { $ref: "#/components/schemas/Competition" }
                                    }
                                }
                            }
                        }
                    },
                    400: { $ref: "#/components/responses/ValidationError" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                    403: { $ref: "#/components/responses/Forbidden" }
                }
            }
        },
        "/competitions/{id}": {
            get: {
                tags: ["Competitions"],
                summary: "Соревнование по ID",
                parameters: [{ $ref: "#/components/parameters/IdParam" }],
                responses: {
                    200: {
                        description: "OK",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        success: { type: "boolean", example: true },
                                        data: { $ref: "#/components/schemas/Competition" }
                                    }
                                }
                            }
                        }
                    },
                    404: { $ref: "#/components/responses/NotFound" }
                }
            },
            patch: {
                tags: ["Competitions"],
                summary: "Обновить соревнование (только ADMIN)",
                security: [{ bearerAuth: [] }],
                parameters: [{ $ref: "#/components/parameters/IdParam" }],
                responses: {
                    200: { description: "Обновлено" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                    403: { $ref: "#/components/responses/Forbidden" },
                    404: { $ref: "#/components/responses/NotFound" }
                }
            },
            delete: {
                tags: ["Competitions"],
                summary: "Удалить соревнование (только ADMIN)",
                security: [{ bearerAuth: [] }],
                parameters: [{ $ref: "#/components/parameters/IdParam" }],
                responses: {
                    204: { description: "Удалено" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                    403: { $ref: "#/components/responses/Forbidden" },
                    404: { $ref: "#/components/responses/NotFound" }
                }
            }
        },
        "/competitions/{id}/routes": {
            post: {
                tags: ["Competitions"],
                summary: "Зарегистрировать маршрут в соревновании",
                description: "Доступно владельцу маршрута или ADMIN.",
                security: [{ bearerAuth: [] }],
                parameters: [{ $ref: "#/components/parameters/IdParam" }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["routeId"],
                                properties: { routeId: { type: "integer", minimum: 1 } }
                            },
                            example: { routeId: 1 }
                        }
                    }
                },
                responses: {
                    201: {
                        description: "Маршрут зарегистрирован",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        success: { type: "boolean", example: true },
                                        data: { $ref: "#/components/schemas/Participation" }
                                    }
                                }
                            }
                        }
                    },
                    400: { $ref: "#/components/responses/ValidationError" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                    403: { $ref: "#/components/responses/Forbidden" },
                    404: { $ref: "#/components/responses/NotFound" },
                    409: { $ref: "#/components/responses/Conflict" }
                }
            }
        },
        "/competitions/{id}/votes": {
            post: {
                tags: ["Competitions"],
                summary: "Проголосовать за маршрут в соревновании",
                security: [{ bearerAuth: [] }],
                parameters: [{ $ref: "#/components/parameters/IdParam" }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["routeId"],
                                properties: {
                                    routeId: { type: "integer", minimum: 1 },
                                    value: { type: "integer", minimum: 1, maximum: 5, default: 1 }
                                }
                            },
                            example: { routeId: 1, value: 5 }
                        }
                    }
                },
                responses: {
                    201: {
                        description: "Голос учтён",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        success: { type: "boolean", example: true },
                                        data: { $ref: "#/components/schemas/Vote" }
                                    }
                                }
                            }
                        }
                    },
                    400: { $ref: "#/components/responses/ValidationError" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                    403: { $ref: "#/components/responses/Forbidden" },
                    404: { $ref: "#/components/responses/NotFound" },
                    409: { $ref: "#/components/responses/Conflict" }
                }
            }
        },
        "/competitions/{id}/leaderboard": {
            get: {
                tags: ["Competitions"],
                summary: "Таблица лидеров соревнования",
                parameters: [{ $ref: "#/components/parameters/IdParam" }],
                responses: {
                    200: {
                        description: "OK",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        success: { type: "boolean", example: true },
                                        data: {
                                            type: "array",
                                            items: { $ref: "#/components/schemas/LeaderboardEntry" }
                                        }
                                    }
                                }
                            }
                        }
                    },
                    404: { $ref: "#/components/responses/NotFound" }
                }
            }
        }
    }
};