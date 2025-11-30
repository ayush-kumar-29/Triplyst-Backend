const { createLogger, format, transports } = require("winston");
const {getCurrentDate} = require("../utils/getDateTime");

const myFormat = format.printf(({ level, message, label, timestamp }) => {
  return `${timestamp} ${level}: ${message}`;
});

const logger = createLogger({
  level: "info", // default log level
  format: format.combine(
    // format.label({ label: "" }),
    format.timestamp(),
    myFormat
  ), //format.combine(format.timestamp(), format.json()),
  transports: [
    new transports.Console(),
    // new transports.File({ filename: 'logs/error.log', level: 'error' }), // log errors to file
    new transports.File({ filename: `logs/logs_${getCurrentDate()}.log` }), // all logs
  ],
});

module.exports = logger;
