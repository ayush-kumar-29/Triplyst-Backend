const logger = require("../src/utils/logger.js");
const express = require("express");
const app = express();
const http = require("http");
const { Server } = require("socket.io");
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const travePlanRoutes = require("./routes/travel-plan.routes");
const authenticateRequest = require("./middlewares/auth");
const { createResponse } = require("./utils/createResponse.js");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const server = http.createServer(app);
require("dotenv").config();
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_UI_URL,
    credentials: true,
    methods: ["GET", "POST", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
  },
});

io.on("connection", (socket) => {
  logger.info("User connected:" + socket.id);

  socket.on("joinPlanRoom", (planId) => {
    socket.join(`plan:${planId}`);
    logger.info(`User ${socket.id} joined plan:${planId}`);
  });

  socket.on("leavePlanRoom", (planId) => {
    socket.leave(`plan:${planId}`);
    logger.info(`User ${socket.id} left plan:${planId}`);
  });

  socket.on("disconnect", () => {
    logger.info("User disconnected:" + socket.id);
  });
});
app.set("io", io);
app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: process.env.FRONTEND_UI_URL,
    credentials: true,
    methods: ["GET", "POST", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use("/auth", authRoutes);

app.use("/users", userRoutes);
app.use("/travel-plans", authenticateRequest, travePlanRoutes);

app.get("/ping", (req, res) => {
  logger.info("Pinged!");
  createResponse(res, 200, true, "Hello from Triplyst backend server :)");
});

module.exports = server;
