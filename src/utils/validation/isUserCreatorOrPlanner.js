const TravelPlan = require("../../models/travel-plan.model");
const logger = require("../logger");

const isUserCreatorOrPlanner = async (planId, userId) => {
  try {
    logger.info("Checking if current user is a creator or planner.");
    const travelPlan = await TravelPlan.findOne({ _id: planId });
    const traveller = travelPlan.travelers.find(
      (traveller) =>
        (traveller.role === "creator" || traveller.role === "planner") &&
        traveller.userId.equals(userId)
    );

    if (!traveller) {
      logger.info("Current user is not a creator or planner.");
      return false;
    }
    logger.info("Current user is a creator or planner.");
    return true;
  } catch (err) {
    logger.error("Cannot find creator: " + err.message);
    return null;
  }
};

module.exports = { isUserCreatorOrPlanner };
