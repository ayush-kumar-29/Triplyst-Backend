const User = require("../models/user.model");
const logger = require("./../utils/logger");
const jwt = require("jsonwebtoken");
const { createResponse } = require("./../utils/createResponse.js");

const authenticateRequest = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    logger.info("Authentication header not found.");
    createResponse(res, 401, false, "Authentication failed.");
    return;
  }

  try {
    const token = authHeader.split(" ")[1];

    if (!token) {
      logger.info("Access token not found.");
      createResponse(res, 401, false, "Authentication failed.");
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    logger.info("Request authenticated.");
    req.loggedInUser = decoded;
    next();
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 401, false, "Authentication failed.");
  }
};

module.exports = authenticateRequest;
