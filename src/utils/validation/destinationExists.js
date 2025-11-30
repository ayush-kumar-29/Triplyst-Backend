const TravelPlan = require("../../models/travel-plan.model");
const logger = require("../logger");

const destinationExists = async (destinationId) => {
  try {
    logger.info("Checking if a travel plan exists for plan ID: " + destinationId);
    const destination = await TravelPlan.findOne({ "destinations._id": destinationId });
    return destination != null;
  } catch (err) {
    logger.error("Cannot find destination: " + err.message);
    return false;
  }
};

module.exports = { destinationExists };
