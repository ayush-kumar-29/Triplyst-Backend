const mongoose = require("mongoose");

const destinationSchema = new mongoose.Schema(
  {
    fromLocation: {
      type: String,
    },
    toLocation: {
      type: String,
    },
    // fromLocation: {
    //   type: {
    //     type: String,
    //     enum: ["Pount"],
    //   },
    //   coordinates: {
    //     type: [Number],
    //   },
    // },
    // toLocation: {
    //   type: {
    //     type: String,
    //     enum: ["Pount"],
    //   },
    //   coordinates: {
    //     type: [Number],
    //   },
    // },
    modeOfTransport: {
      type: String,
      enum: ["Airplane", "Train", "Bus", "Taxi", "Others"],
      default: "others",
    },
    dateOfTravel: {
      type: Date,
    },
    googleMapsLocation: {
      type: String,
    },
    destinationTodos: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Todo",
        },
      ],
    },
    destinationAttachements: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Attachment",
        },
      ],
    },
    destinationNotes: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Note",
        },
      ],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    travelPlanId:{
      type: mongoose.Schema.Types.ObjectId,
      ref: "TravelPlan",
    }
  },
  { timestamps: true }
);

const Destination = mongoose.model("Destination", destinationSchema);

module.exports = { Destination, destinationSchema };
