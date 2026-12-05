const multer = require("multer");
const { ApiError } = require("../utils/helpers");

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 10,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(
        new ApiError(
          400,
          "Only JPG, PNG, WebP, and AVIF image files are allowed.",
          "INVALID_FILE_TYPE"
        )
      );
      return;
    }
    cb(null, true);
  },
});

module.exports = imageUpload;
