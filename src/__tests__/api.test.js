const request = require("supertest");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const app = require("../app");
const prisma = require("../db");

beforeEach(async () => {
    await prisma.vote.deleteMany();
    await prisma.competitionRoute.deleteMany();
    await prisma.stop.deleteMany();
    await prisma.route.deleteMany();
    await prisma.snail.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.user.deleteMany();
});

afterAll(async () => {
    await prisma.$disconnect();
});

async function createUser(email) {
    const password = await bcrypt.hash("password123", 10);

    return prisma.user.create({
        data: { email, password }
    });
}

function makeToken(user) {
    return jwt.sign(
        { sub: user.id, role: user.role },
        process.env.JWT_ACCESS_SECRET
    );
}

test("регистрация пользователя", async () => {
    const response = await request(app)
        .post("/api/auth/register")
        .send({ email: "one@example.com", password: "password123" });

    expect(response.status).toBe(201);
    expect(response.body.data.email).toBe("one@example.com");
});

test("регистрация проверяет формат email", async () => {
    const response = await request(app)
        .post("/api/auth/register")
        .send({ email: "bad-email", password: "password123" });

    expect(response.status).toBe(400);
});

test("логин выдаёт access и refresh токены", async () => {
    await createUser("one@example.com");

    const response = await request(app)
        .post("/api/auth/login")
        .send({ email: "one@example.com", password: "password123" });

    expect(response.status).toBe(200);
    expect(response.body.data.accessToken).toBeTruthy();
    expect(response.body.data.refreshToken).toBeTruthy();
});

test("логин с неправильным паролем запрещён", async () => {
    await createUser("one@example.com");

    const response = await request(app)
        .post("/api/auth/login")
        .send({ email: "one@example.com", password: "wrongpass" });

    expect(response.status).toBe(401);
});

test("нельзя создать улитку без токена", async () => {
    const response = await request(app)
        .post("/api/snails")
        .send({ name: "Листик" });

    expect(response.status).toBe(401);
});

test("авторизованный пользователь создаёт улитку", async () => {
    const user = await createUser("one@example.com");
    const token = makeToken(user);

    const response = await request(app)
        .post("/api/snails")
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "Листик" });

    expect(response.status).toBe(201);
    expect(response.body.data.name).toBe("Листик");
});

test("список улиток поддерживает пагинацию", async () => {
    const user = await createUser("one@example.com");

    await prisma.snail.createMany({
        data: [
            { name: "Первая", ownerId: user.id },
            { name: "Вторая", ownerId: user.id }
        ]
    });

    const response = await request(app)
        .get("/api/snails?page=1&limit=1");

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.meta.total).toBe(2);
});

test("владелец может изменить свою улитку", async () => {
    const user = await createUser("one@example.com");
    const snail = await prisma.snail.create({
        data: { name: "Старое имя", ownerId: user.id }
    });

    const response = await request(app)
        .patch(`/api/snails/${snail.id}`)
        .set("Authorization", `Bearer ${makeToken(user)}`)
        .send({ name: "Новое имя" });

    expect(response.status).toBe(200);
    expect(response.body.data.name).toBe("Новое имя");
});

test("пользователь не может изменить чужую улитку", async () => {
    const owner = await createUser("owner@example.com");
    const stranger = await createUser("stranger@example.com");

    const snail = await prisma.snail.create({
        data: { name: "Чужая улитка", ownerId: owner.id }
    });

    const response = await request(app)
        .patch(`/api/snails/${snail.id}`)
        .set("Authorization", `Bearer ${makeToken(stranger)}`)
        .send({ name: "Попытка изменить" });

    expect(response.status).toBe(403);
});

test("владелец может удалить свою улитку", async () => {
    const user = await createUser("one@example.com");
    const snail = await prisma.snail.create({
        data: { name: "На удаление", ownerId: user.id }
    });

    const response = await request(app)
        .delete(`/api/snails/${snail.id}`)
        .set("Authorization", `Bearer ${makeToken(user)}`);

    expect(response.status).toBe(204);
});