const logger = require("../utils/logger");
const TravelPlan = require("../models/travel-plan.model");
const { Destination } = require("../models/destination.model");
const { createResponse } = require("./../utils/createResponse.js");

const addDestination = async (req, res) => {
  const newDestination = req.body;
  try {
    const planId = req.params.planId;

    logger.info("Creating a new destination: " + JSON.stringify(newDestination));
    newDestination["createdBy"] = req.loggedInUser.userId;
    newDestination["planId"] = planId;
    const destination = new Destination(newDestination);
    await destination.save();
    await TravelPlan.findByIdAndUpdate(
      planId,
      {
        $push: {
          destinations: destination["_id"],
        },
      },
      { new: true }
    );
    const destinations = await TravelPlan.findById(planId)
      .populate("destinations")
      .populate({
        path: "destinations",
        populate: {
          path: "destinationAttachements",
          select: "_id originalName",
        },
      });
    logger.info("New destination added successfully.");
    createResponse(res, 201, true, "New destination added successfully.", destinations);
  } catch (err) {
    logger.error("Cannot add a new destination: " + err.message);
    createResponse(res, 500, false, "Cannot add a new destination.");
  }
};

const getAllDestinations = async (req, res) => {
  try {
    const planId = req.params.planId;
    const destinations = await TravelPlan.findById(planId)
      .populate("destinations")
      .populate({
        path: "destinations",
        populate: {
          path: "destinationAttachements",
          select: "_id originalName",
        },
      });
    logger.info(`${destinations.destinations.length} destinations fetched.`);
    createResponse(
      res,
      200,
      true,
      `${destinations.destinations.length} destinations fetched.`,
      destinations
    );
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, true, "Cannot fetch destinations.");
  }
};

const updateDestination = async (req, res) => {
  try {
    logger.info("Updating fields: " + JSON.stringify(req.body));
    const destinationId = req.params.destinationId;
    const planId = req.params.planId;
    const currentUser = req.loggedInUser.userId;
    const payload = { ...req.body, createdBy: currentUser };
    await Destination.updateOne({ _id: destinationId }, { $set: payload });
    const destination = await TravelPlan.findById(planId)
      .populate("destinations")
      .populate({
        path: "destinations",
        populate: {
          path: "destinationAttachements",
          select: "_id originalName",
        },
      });
    const io = req.app.get("io");
    io.to(`plan:${planId}`).emit("planUpdated", {
      planId,
      updatedAt: Date.now(),
    });
    logger.info("Destination updated.");
    createResponse(res, 200, true, "Destination updated.", destination);
  } catch (err) {
    logger.error("Cannot update destination: " + err.message);
    res.status(500).json({ success: false, message: "Cannot update destination." });
  }
};

const removeDestination = async (req, res) => {
  try {
    logger.info("Deleting destination with id: " + req.params.destinationId);
    const planId = req.params.planId;
    const destinationId = req.params.destinationId;
    await TravelPlan.findByIdAndUpdate(planId, {
      $pull: { destinations: destinationId },
    });
    await Destination.findByIdAndDelete(destinationId);
    const destinations = await TravelPlan.findById(planId)
      .populate("destinations")
      .populate({
        path: "destinations",
        populate: {
          path: "destinationAttachements",
          select: "_id originalName",
        },
      });
    const io = req.app.get("io");
    io.to(`plan:${planId}`).emit("planUpdated", {
      planId,
      updatedAt: Date.now(),
    });
    logger.info("Destination deleted.");
    createResponse(res, 200, true, "Destination deleted.", destinations);
  } catch (err) {
    logger.error("Error in deleting desination: " + err.message);
    createResponse(res, 500, false, "Cannot delete destination.");
  }
};

module.exports = {
  addDestination,
  getAllDestinations,
  updateDestination,
  removeDestination,
};
