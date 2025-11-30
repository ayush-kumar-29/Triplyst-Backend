const express = require("express");
const router = express.Router();
const { login, refresh, guestLogin, logout } = require("../controllers/auth.controller");
const authenticateRequest = require("./../middlewares/auth");

router.post("/login", login);

router.post("/refresh", refresh);

router.post("/login/guest", guestLogin);

router.post("/logout", authenticateRequest, logout);

module.exports = router;
