const User = require("./../models/user.model.js");
const logger = require("../utils/logger");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
require("dotenv").config();
const { generateAccessToken, generateRefreshToken } = require("../utils/authenticationUtils.js");
const { createResponse } = require("./../utils/createResponse.js");
const sanitizeUserObject = require("../utils/sanitizeUserObject");

const login = async (req, res) => {
  const payload = req.body;
  try {
    logger.info("Logging in user: " + payload.userNameOrEmail);

    const user = await User.find({
      $or: [
        { emailId: { $eq: payload.userNameOrEmail } },
        { userName: { $eq: payload.userNameOrEmail } },
      ],
    });

    if (user && user.length == 1) {
      const isPasswordCorrect = await bcrypt.compare(payload.password, user[0].password);

      if (isPasswordCorrect) {
        const accessToken = generateAccessToken(user[0].userName, user[0]._id);
        const refreshToken = generateRefreshToken(user[0]["_id"], user[0].tokenVersion);

        res.cookie("refreshToken", refreshToken, {
          httpOnly: true,
          path: "/",
          maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        createResponse(res, 200, true, "Login successful.", { ...sanitizeUserObject(user), accessToken });
      } else {
        createResponse(res, 401, false, "Incorrect login credentials.");
      }
    } else {
      createResponse(res, 401, false, "Incorrect login credentials.");
    }
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Error occured during log in.");
  }
};

const refresh = async (req, res) => {
  logger.info("Creating new refresh token.");
  try {
    // const refreshToken = req.headers.cookie.split("=")[1];
    const refreshToken = req.cookies.refreshToken;
    

    if (refreshToken) {
      const { userId, tokenVersion } = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

      const user = await User.findById(userId);
      if (!user) {
        logger.error("User not found.");
        createResponse(res, 401, false, "Authentication failed.");
        return;
      }

      if (user.tokenVersion !== tokenVersion) {
        logger.error("Token version doesn't matches.");
        createResponse(res, 401, false, "Authentication failed.");
        return;
      }

      const accessToken = generateAccessToken(user.userName, user["_id"]);
      logger.info("New access token created.");
      createResponse(res, 200, true, "Login successful.", { accessToken });
    } else {
      createResponse(res, 401, false, "Authentication failed.");
    }
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Some error occured. Please reauthenticate.");
  }
};

const guestLogin = async (req, res) => {
  try {
    logger.info("Logging in as a guest user.");

    const user = await User.find({ userName: { $eq: process.env.GUEST_LOGIN_USERNAME } });

    if (user && user.length == 1) {
      const accessToken = generateAccessToken(user[0].userName, user[0]._id);
      const refreshToken = generateRefreshToken(user[0]["_id"], user[0].tokenVersion);

      res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        path: "/",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
      logger.info("Logged in as : " + user[0].userName);
      createResponse(res, 200, true, "Guest login successful.", { ...sanitizeUserObject(user), accessToken });
    } else {
      createResponse(res, 401, false, "Guest login failed.");
    }
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Error occured during guest login.");
  }
};

const logout = async (req, res) => {
  logger.info("Logging out user.");
  try {
    const userId = req.loggedInUser.userId;
    const user = await User.findById(userId);
    user.tokenVersion++;
    await user.save();
    res.clearCookie("refreshToken", { httpOnly: true, path: "/" });
    createResponse(res, 200, true, "User logged out");
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Some error occured. Please reauthenticate.");
  }
};

module.exports = {
  login,
  refresh,
  guestLogin,
  logout,
};
