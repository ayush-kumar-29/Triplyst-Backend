const { createResponse } = require("./../utils/createResponse.js");
const s3 = require("../services/s3.js");
const { PutObjectCommand } = require("@aws-sdk/client-s3");
const { GetObjectCommand } = require("@aws-sdk/client-s3");
const { Attachment } = require("../models/attachment.model.js");
const TravelPlan = require("../models/travel-plan.model");
const { Destination } = require("../models/destination.model");
// const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const stream = require("stream");
const util = require("util");
const logger = require("../utils/logger");
require("dotenv").config();

const uploadAttachment = async (req, res) => {
  try {
    const file = req.file;
    logger.info(`Uplaoding file: ${file.originalname}`);
    if (!file) {
      logger.info("No file found.");
      createResponse(res, 400, false, "No file uploaded.");
    }

    let key = "";
    const travelPlanId = req.params.planId;
    if (travelPlanId) {
      key = `travel-plan/${travelPlanId}`;
    }
    const destinationId = req.params?.destinationId;
    if (destinationId) {
      key += `/destination/${destinationId}`;
    }
    key += `/${Date.now()}##${file.originalname}`;

    const params = {
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    };

    await s3.send(new PutObjectCommand(params));

    const attachment = new Attachment({
      originalName: file.originalname,
      mimeType: file.mimetype,
      s3Key: key,
      size: file.size,
      uploadedBy: req.loggedInUser.userId,
      travelPlanId: travelPlanId,
      destinationId: destinationId,
    });
    await attachment.save();

    if (destinationId) {
      await Destination.findByIdAndUpdate(destinationId, {
        $addToSet: { destinationAttachements: attachment["_id"] },
      });
    } else if (travelPlanId) {
      await TravelPlan.findByIdAndUpdate(travelPlanId, {
        $addToSet: { planAttachements: attachment["_id"] },
      });
    }

    const io = req.app.get("io");
    io.to(`plan:${travelPlanId}`).emit("planUpdated", {
      travelPlanId,
      updatedAt: Date.now(),
    });

    logger.info("Attachment uploaded.");
    createResponse(res, 200, true, "Attachment uploaded.", {
      _id: attachment["_id"],
      originalName: attachment.originalName,
    });
  } catch (err) {
    console.error("Upload Error:", err);
    createResponse(res, 500, false, "Upload failed.");
  }
};

const getAllAttachments = async (req, res) => {
  try {
    const travelPlanId = req.params?.planId;
    const destinationId = req.params?.destinationId;
    let attachments = [];
    if (destinationId) {
      attachments = await Destination.findById(destinationId)
        .select("destinationAttachements")
        .populate("destinationAttachements", "_id originalName");
    } else if (travelPlanId) {
      attachments = await TravelPlan.findById(travelPlanId)
        .select("planAttachements")
        .populate("planAttachements", "_id originalName");
    }
    logger.info("Attachments fetched.");
    createResponse(res, 200, true, "Attachments fetched.", attachments);
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Cannot fetch attachments.");
  }
};

const removeAttachment = async (req, res) => {
  try {
    const travelPlanId = req.params?.planId;
    const destinationId = req.params?.destinationId;
    const attachmentId = req.params?.attachmentId;
    let attachments = [];
    if (destinationId) {
      await Destination.findByIdAndUpdate(destinationId, {
        $pull: { destinationAttachements: attachmentId },
      });

      attachments = await Destination.findById(destinationId)
        .select("destinationAttachements")
        .populate("destinationAttachements", "_id originalName");
    } else if (travelPlanId) {
      await TravelPlan.findByIdAndUpdate(travelPlanId, {
        $pull: { planAttachements: attachmentId },
      });

      attachments = await TravelPlan.findById(travelPlanId)
        .select("planAttachements")
        .populate("planAttachements", "_id originalName");
    }
    await Attachment.findByIdAndDelete(attachmentId);
    const io = req.app.get("io");
    io.to(`plan:${travelPlanId}`).emit("planUpdated", {
      travelPlanId,
      updatedAt: Date.now(),
    });
    logger.info("Attachments deleted.");
    createResponse(res, 200, true, "Attachments deleted.", attachments);
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, true, "Cannot delete attachments.");
  }
};

const downloadAttachment = async (req, res) => {
  try {
    const attachmentId = req.params?.attachmentId;
    logger.info(`Downloading attachment with id: ${attachmentId}`);

    const attachment = await Attachment.findById(attachmentId);

    if (!attachment) {
      createResponse(res, 404, false, "Attachment not found.");
      return;
    }

    logger.info("Downloading file: " + attachment.originalName);

    const command = new GetObjectCommand({
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: attachment.s3Key,
    });

    const s3Response = await s3.send(command);

    res.setHeader("Content-Type", s3Response.ContentType || "application/octet-stream");
    res.setHeader("Content-Disposition", `attachment; filename="${attachment.originalName}"`);

    const pipeline = util.promisify(stream.pipeline);
    await pipeline(s3Response.Body, res);
  } catch (err) {
    console.error("Download Error:", err);
    res.status(500).json({ message: "Download failed" });
  }
};

module.exports = {
  uploadAttachment,
  getAllAttachments,
  removeAttachment,
  downloadAttachment,
};
