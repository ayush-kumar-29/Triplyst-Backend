const mongoose = require("mongoose");

const TravelPlanInviteSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    travelPlan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TravelPlan",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("TravelPlanInvite", TravelPlanInviteSchema);
