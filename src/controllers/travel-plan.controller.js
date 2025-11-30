const logger = require("../utils/logger");
const TravelPlan = require("../models/travel-plan.model");
const User = require("../models/user.model");
const TravelPlanInvite = require("./../models/travel-plan-invite.model.js");
const { createResponse } = require("./../utils/createResponse.js");
const { sanitizeTravelPlanObject } = require("./../utils/sanitizeTravelPlanObject.js");

const travelPlanQueryResponseFilter = {
  __v: 0,
  planTodos: 0,
  planNotes: 0,
};

const createTravelPlan = async (req, res) => {
  const payload = req.body;
  try {
    logger.info("Creating a new travel plan: " + JSON.stringify(payload));
    const newTravelPlan = new TravelPlan({
      planName: payload.planName,
      createdBy: req.loggedInUser.userId,
      planStatus: "Planning",
      travellers: [{ userId: req.loggedInUser.userId, role: "Creator" }],
    });
    await newTravelPlan.save();
    logger.info("Travel Plan created successfully.");
    createResponse(res, 201, true, "Travel plan created successfully.", newTravelPlan);
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Cannot create new travel plan.");
  }
};

const getAllTravelPlans = async (req, res) => {
  const planStatus = req.query?.status;
  logger.info(
    "Finding travel plans associated with user id: " +
      req.loggedInUser.userId +
      " and status: " +
      planStatus
  );
  try {
    const travelPlans = await TravelPlan.find(
      { "travellers.userId": req.loggedInUser.userId, planStatus },
      travelPlanQueryResponseFilter
    )
      .populate("createdBy", "_id firstName lastName userName")
      .populate("travellers.userId", "_id firstName lastName userName");

    createResponse(res, 200, true, "Travel plans fetched.", travelPlans);
  } catch (err) {
    logger.error("Error occured while finding travel plan: " + err.message);
    createResponse(res, 500, false, "Travel plan not found.");
  }
};

const getTravelPlan = async (req, res) => {
  const travelPlanId = req.params.planId;
  logger.info("Finding travel with id: " + travelPlanId);
  try {
    const travelPlan = await TravelPlan.findById(travelPlanId, travelPlanQueryResponseFilter)
      .populate("destinations", "_id fromLocation toLocation modeOfTransport dateOfTravel ")
      .populate("createdBy", "_id firstName lastName userName")
      .populate("travellers.userId", "_id firstName lastName userName")
      .populate("planAttachements", "_id originalName");
    createResponse(res, 200, true, "Travel plan fetched.", travelPlan);
  } catch (err) {
    logger.error("Error occured while finding travel plan: " + err.message);
    createResponse(res, 500, false, "Travel plan not found.");
  }
};

const updateTravelPlan = async (req, res) => {
  try {
    logger.info("Updating fields: " + JSON.stringify(req.body));
    const planId = req.params.planId;
    const travelPlan = await TravelPlan.findByIdAndUpdate(planId, req.body, { new: true })
      .populate("createdBy", "_id firstName lastName userName")
      .populate("travellers.userId", "_id firstName lastName userName");

    const io = req.app.get("io");
    io.to(`plan:${planId}`).emit("planUpdated", {
      planId,
      updatedAt: Date.now(),
    });

    logger.info("Travel plan updated.");
    createResponse(res, 200, true, "Travel plan updated.", sanitizeTravelPlanObject(travelPlan));
  } catch (err) {
    logger.error("Cannot update travel plan: " + err.message);
    createResponse(res, 200, false, "Cannot update travel plan.");
  }
};

const deleteTravelPlan = async (req, res) => {
  try {
    const planId = req.params.planId;
    logger.info("Travel plan Id to delete: " + planId);
    await TravelPlan.findByIdAndDelete(planId);
    logger.info("Travel plan deleted.");
    createResponse(res, 200, true, "Travel plan deleted.");
  } catch (err) {
    logger.error("Cannot delete travel plan: " + err.message);
    createResponse(res, 500, false, "Cannot delete travel plan.");
  }
};

const inviteTravellerToTravelPlan = async (req, res) => {
  const travellerId = req.body.travellerId;
  const currentUserId = req.loggedInUser.userId;
  const travelPlanId = req.params.planId;
  logger.info("Inviting traveller to travel plan with user id: " + travellerId);
  try {
    const user = await User.findById(travellerId);
    if (user) {
      logger.info("Found a user with user id: " + travellerId);

      const existinginvite = await TravelPlanInvite.find({
        $and: [
          { sender: { $eq: currentUserId } },
          { receiver: { $eq: travellerId } },
          { travelPlan: { $eq: travelPlanId } },
          { status: { $eq: "pending" } },
        ],
      });

      if (existinginvite.length > 0) {
        logger.info("Existing travel plan invite found.");
        createResponse(res, 409, false, "Invite already sent.");
      } else {
        const travePlanInvite = new TravelPlanInvite({
          sender: currentUserId,
          receiver: travellerId,
          travelPlan: travelPlanId,
        });
        await travePlanInvite.save();
        logger.info("Invite sent successfully.");
        createResponse(res, 201, true, "Invite sent.");
      }
    } else {
      logger.info("User details not found.");
      createResponse(res, 404, false, "User details not found.");
    }
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Cannot send travel plan invite.");
  }
};

const changeTravellerRole = async (req, res) => {
  try {
    logger.info("Changing traveler role fields: " + JSON.stringify(req.body));
    const planId = req.params.planId;
    const travellerId = req.body.travellerId;
    const newRole = req.body.newRole;

    await TravelPlan.updateOne(
      { _id: planId, "travellers.userId": travellerId },
      { $set: { "travellers.$.role": newRole } }
    );

    logger.info("Traveller role updated.");
    createResponse(res, 200, true, "Traveller role updated.");
  } catch (err) {
    logger.error("Cannot update traveller role: " + err.message);
    createResponse(res, 200, false, "Cannot update traveller role.");
  }
};

const removeUserFromTravelPlan = async (req, res) => {
  const travelPlanId = req.params?.planId;
  const travellerId = req.params?.travellerId;

  try {
    logger.info("Searching for travel plan : " + travelPlanId);
    const travelPlan = await TravelPlan.findById(travelPlanId);
    if (travelPlan) {
      await TravelPlan.updateOne(
        { _id: travelPlanId },
        { $pull: { travellers: { userId: travellerId } } }
      );

      createResponse(res, 200, true, "Traveller removed.");
    } else {
      logger.info("Travel plan not found.");
      createResponse(res, 404, false, "Travel plan not found.");
    }
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Cannot find travel plan.");
  }
};

const leaveTravelPlan = async (req, res) => {
  try {
    const travelPlanId = req.params.planId;
    logger.info("Finding travel plan with id: " + travelPlanId);
    const newCreatorId = req.body.newCreatorId;
    await TravelPlan.updateOne(
      { _id: travelPlanId, "travellers.userId": newCreatorId },
      { $set: { "travellers.$.role": "creator" } }
    );

    const currentUserId = req.loggedInUser.userId;
    await TravelPlan.updateOne(
      { _id: travelPlanId },
      { $pull: { travellers: { userId: currentUserId } } }
    );
    logger.info("Successfully left the travel plan.");
    createResponse(res, 200, true, "Successfully left the travel plan.");
  } catch (err) {
    logger.error("Error occured while leaving travel plan: " + err.message);
    createResponse(res, 500, false, "Cannot leave travel plan.");
  }
};

module.exports = {
  createTravelPlan,
  getAllTravelPlans,
  getTravelPlan,
  updateTravelPlan,
  deleteTravelPlan,
  inviteTravellerToTravelPlan,
  changeTravellerRole,
  removeUserFromTravelPlan,
  leaveTravelPlan,
};
