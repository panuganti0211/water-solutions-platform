const { cloudinary, isCloudinaryConfigured } = require("../../config/db");
const env = require("../../config/env");
const { ApiError, sendSuccess } = require("../../utils/helpers");

function uploadBufferToCloudinary(buffer, subfolder = "general") {
  if (!isCloudinaryConfigured()) {
    return Promise.reject(
      new ApiError(
        503,
        "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server environment variables, or provide an image URL.",
        "CLOUDINARY_NOT_CONFIGURED"
      )
    );
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `${env.CLOUDINARY_FOLDER}/${subfolder}`,
        resource_type: "image",
        transformation: [{ quality: "auto", fetch_format: "auto" }],
      },
      (error, result) => {
        if (error || !result) {
          reject(
            new ApiError(
              502,
              error?.message || "Cloudinary image upload failed.",
              "CLOUDINARY_UPLOAD_FAILED"
            )
          );
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
        });
      }
    );

    uploadStream.end(buffer);
  });
}

async function getMediaStatus(_req, res, next) {
  try {
    return sendSuccess(res, { cloudinaryConfigured: isCloudinaryConfigured() });
  } catch (error) {
    next(error);
  }
}

async function uploadSingleImage(req, res, next) {
  try {
    if (!req.file) {
      throw new ApiError(
        400,
        'Please attach an image file under the "image" field.',
        "FILE_REQUIRED"
      );
    }
    const subfolder = req.body?.folder ? String(req.body.folder) : "catalogue";
    const result = await uploadBufferToCloudinary(req.file.buffer, subfolder);
    return sendSuccess(res, result, 201, "Image uploaded successfully");
  } catch (error) {
    next(error);
  }
}

async function uploadMultipleImages(req, res, next) {
  try {
    const files = req.files;
    if (!files || files.length === 0) {
      throw new ApiError(400, "Please attach one or more image files.", "FILES_REQUIRED");
    }
    const subfolder = req.body?.folder ? String(req.body.folder) : "products";
    const results = await Promise.all(
      files.map((file) => uploadBufferToCloudinary(file.buffer, subfolder))
    );
    return sendSuccess(res, results, 201, "Images uploaded successfully");
  } catch (error) {
    next(error);
  }
}

async function deleteImage(req, res, next) {
  try {
    const publicId = req.body?.publicId ? String(req.body.publicId) : "";
    if (!publicId) {
      throw new ApiError(400, "publicId is required", "PUBLIC_ID_REQUIRED");
    }
    if (isCloudinaryConfigured()) {
      await cloudinary.uploader.destroy(publicId);
    }
    return sendSuccess(res, { deleted: true }, 200, "Image deleted");
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getMediaStatus,
  uploadSingleImage,
  uploadMultipleImages,
  deleteImage,
};
