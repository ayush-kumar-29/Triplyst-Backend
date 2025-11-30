const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const getHashedPassword = async (rawPassword) => {
  return await bcrypt.hash(rawPassword, 10);
};

const generateAccessToken = (userName, userId) => {
  return jwt.sign(
    {
      userName: userName,
      userId: userId
    },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES }
  );
};

const generateRefreshToken = (userId, tokenVersion) => {
  return jwt.sign(
    {
      userId: userId,
      tokenVersion: tokenVersion,
    },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES }
  );
};

module.exports = {
  getHashedPassword,
  generateAccessToken,
  generateRefreshToken,
};
