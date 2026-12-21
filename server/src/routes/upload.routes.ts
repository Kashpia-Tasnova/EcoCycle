import { Router } from "express";
import multer from "multer";

import {
  uploadProfileImage,
  uploadWasteImage,
  uploadCategoryImage,
} from "../middleware/upload.middleware.js";

import {
  uploadProfileImageToCloudinary,
  uploadWasteImageToCloudinary,
  uploadCategoryImageToCloudinary,
} from "../services/cloudinary.service.js";

import { createAuthMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

const { requireAuth, requireRole } = createAuthMiddleware();

// Upload profile image during registration or profile updates.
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

// Upload waste image for an authenticated customer pickup request.
router.post("/waste-image", requireAuth, (req, res) => {
  uploadWasteImage(req, res, async (error) => {
    if (error) {
      if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({
            success: false,
            message: "Waste image must not exceed 5 MB.",
          });
        }

        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }

      return res.status(400).json({
        success: false,
        message: error.message || "Invalid waste image.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a waste image.",
      });
    }

    try {
      const uploadedImage = await uploadWasteImageToCloudinary(
        req.file.buffer
      );

      return res.status(200).json({
        success: true,
        message: "Waste image uploaded successfully.",
        data: {
          imageUrl: uploadedImage.url,
          publicId: uploadedImage.publicId,
        },
      });
    } catch (uploadError) {
      console.error("Waste image upload failed:", uploadError);

      return res.status(500).json({
        success: false,
        message: "Failed to upload waste image. Please try again.",
      });
    }
  });
});

// Upload category image for Admin category management.
router.post(
  "/category-image",
  requireAuth,
  requireRole("admin"),
  (req, res) => {
    uploadCategoryImage(req, res, async (error) => {
      if (error) {
        if (error instanceof multer.MulterError) {
          if (error.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({
              success: false,
              message: "Category image must not exceed 5 MB.",
            });
          }

          return res.status(400).json({
            success: false,
            message: error.message,
          });
        }

        return res.status(400).json({
          success: false,
          message: error.message || "Invalid category image.",
        });
      }

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a category image.",
        });
      }

      try {
        const uploadedImage = await uploadCategoryImageToCloudinary(
          req.file.buffer
        );

        return res.status(200).json({
          success: true,
          message: "Category image uploaded successfully.",
          data: {
            imageUrl: uploadedImage.url,
            publicId: uploadedImage.publicId,
          },
        });
      } catch (uploadError) {
        console.error("Category image upload failed:", uploadError);

        return res.status(500).json({
          success: false,
          message: "Failed to upload category image. Please try again.",
        });
      }
    });
  }
);

export default router;