const express = require("express");
const router = express.Router();
const {
  createTravelPlan,
  getAllTravelPlans,
  getTravelPlan,
  updateTravelPlan,
  deleteTravelPlan,
  inviteTravellerToTravelPlan,
  changeTravellerRole,
  removeUserFromTravelPlan,
  leaveTravelPlan,
} = require("../controllers/travel-plan.controller");

const destinationRoutes = require("./destination.routes");
const attachmentRoutes = require("./attachment.routes");

router.post("/", createTravelPlan);

router.get("/", getAllTravelPlans);

router.get("/:planId", getTravelPlan);

router.patch("/:planId", updateTravelPlan);

router.delete("/:planId", deleteTravelPlan);

router.post("/:planId/invite", inviteTravellerToTravelPlan);

router.patch("/:planId/changeRole", changeTravellerRole);

router.patch("/:planId/removeUser/:travellerId", removeUserFromTravelPlan);

router.patch("/:planId/leave", leaveTravelPlan);

router.use("/:planId/destinations", destinationRoutes);

router.use("/:planId/attachments", attachmentRoutes);

// router.use("/:planId/destinations", noteRoutes);

// router.use("/:planId/destinations", todoRoutes);

module.exports = router;
