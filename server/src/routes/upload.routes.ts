
import { Router } from "express";
import multer from "multer";

import { uploadProfileImage } from "../middleware/upload.middleware.js";
import { uploadProfileImageToCloudinary } from "../services/cloudinary.service.js";

const router = Router();

router.post("/profile-image", (req, res) => {
  uploadProfileImage(req, res, async (error) => {
    if (error) {
      if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({
            success: false,
            message: "Profile image must not exceed 5 MB.",
          });
        }

        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }

      return res.status(400).json({
        success: false,
        message: error.message || "Invalid profile image.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a profile image.",
      });
    }

    try {
      const uploadedImage = await uploadProfileImageToCloudinary(
        req.file.buffer
      );

      return res.status(200).json({
        success: true,
        message: "Profile image uploaded successfully.",
        data: {
          imageUrl: uploadedImage.url,
          publicId: uploadedImage.publicId,
        },
      });
    } catch (uploadError) {
      console.error("Profile image upload failed:", uploadError);

      return res.status(500).json({
        success: false,
        message: "Failed to upload profile image. Please try again.",
      });
    }
  });
});

export default router;
