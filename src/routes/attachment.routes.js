const express = require("express");
const router = express.Router({ mergeParams: true });
const fileUpload = require("../middlewares/multer");
const {
  uploadAttachment,
  getAllAttachments,
  removeAttachment,
  downloadAttachment,
} = require("../controllers/attachment.controller");

router.get("/", getAllAttachments);

router.get("/download/:attachmentId", downloadAttachment);

router.post("/upload", fileUpload.single("file"), uploadAttachment);

router.patch("/:attachmentId", removeAttachment);

module.exports = router;
