const server = require("./app");
const connectDB = require("./services/mongodb");
const logger = require("./utils/logger");
require("dotenv").config();

const PORT = process.argv[2] || process.env.PORT;

server.listen(PORT, async () => {
  logger.info("Starting Triplyst backend server...");
  logger.info("Connecting to MongoDB database...");
  await connectDB();
  logger.info(`Triplyst backend server running on port ${PORT}...`);
});
