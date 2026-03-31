const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
require("dotenv").config();

const apiRouter = require("./consultas");

const app = express();
const port = Number(process.env.PORT || 3000);

app.disable("x-powered-by");
app.use(cors());
app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", apiRouter);

app.get("/", (req, res) => {
  res.json({
    ok: true,
    message: "API lista",
    docs: {
      login: "/api/login",
      usuarios: "/api/usuarios",
      facturas: "/api/facturas",
      reporte: "/api/reporte"
    }
  });
});

app.use((req, res) => {
  res.status(404).json({
    ok: false,
    error: "Ruta no encontrada"
  });
});

app.use((error, req, res, next) => {
  console.error("Error no controlado:", error.message);
  res.status(500).json({
    ok: false,
    error: "Error interno del servidor",
    details: process.env.NODE_ENV === "production" ? undefined : error.message
  });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`API base escuchando en http://localhost:${port}`);
});
