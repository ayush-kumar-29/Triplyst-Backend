const mongoose = require("mongoose");

const attachmentSchema = new mongoose.Schema(
  {
    originalName: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    s3Key: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
    },
    uploadedBy: {
      type: String,
    },
    travelPlanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TravelPlan",
    },
    destinationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Destination",
    },
  },
  { timestamps: true }
);

const Attachment = mongoose.model("Attachment", attachmentSchema);

module.exports = { Attachment };
