const express = require("express");
const router = express.Router({ mergeParams: true });
const {
  addDestination,
  getAllDestinations,
  updateDestination,
  removeDestination,
} = require("../controllers/destination.controller");
const attachmentRoutes = require("./attachment.routes");

router.post("/", addDestination);

router.get("/", getAllDestinations);

router.patch("/:destinationId", updateDestination);

router.delete("/:destinationId", removeDestination);

router.use("/:destinationId/attachments", attachmentRoutes);

module.exports = router;
