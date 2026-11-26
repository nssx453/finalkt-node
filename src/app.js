const express = require("express");
const swaggerUi = require("swagger-ui-express");
const config = require("./config");
const swaggerDocument = require("./config/swagger");
const errorHandler = require("./middleware/errorHandler");

const authRoutes = require("./routes/auth");
const snailRoutes = require("./routes/snails");
const routeRoutes = require("./routes/routes");
const competitionRoutes = require("./routes/competitions");

const app = express();

app.use(express.json());

app.get("/health", (req, res) => res.json({ status: "ok" }));

authRoutes(app);
snailRoutes(app);
routeRoutes(app);
competitionRoutes(app);

app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.use((req, res, next) => {
    const err = new Error("Маршрут не найден");
    err.status = 404;
    err.code = "NOT_FOUND";
    next(err);
});

app.use(errorHandler);

if (require.main === module) {
    const port = process.env.PORT || config.port;
    app.listen(port, "0.0.0.0", () => {
        console.log(`Server on http://0.0.0.0:${port}`);
        console.log(`Swagger: http://0.0.0.0:${port}/api/docs`);
    });
}

module.exports = app;