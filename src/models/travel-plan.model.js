const mongoose = require("mongoose");
const { destinationSchema } = require("./destination.model");

const travelPlanSchema = new mongoose.Schema(
  {
    planName: {
      type: String,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    planStatus: {
      type: String,
      enum: ["Planning", "Upcoming", "Completed", "Cancelled"],
    },
    travellers: {
      type: [
        {
          userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
          },
          role: {
            type: String,
            enum: ["Creator", "Planner", "Traveller"],
          },
        },
      ],
    },
    destinations: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Destination",
        },
      ],
    },
    planTodos: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Todo",
        },
      ],
    },
    planAttachements: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Attachment",
        },
      ],
    },
    planNotes: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Note",
        },
      ],
    },
  },
  { timestamps: true }
);

const TravelPlan = mongoose.model("TravelPlan", travelPlanSchema);

module.exports = TravelPlan;
