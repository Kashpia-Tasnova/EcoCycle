import multer from "multer";

const allowedMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
  },

  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      return callback(
        new Error("Only JPG, PNG, WebP, and AVIF images are allowed.")
      );
    }

    callback(null, true);
  },
});

export const uploadProfileImage = upload.single("profileImage");

export const uploadWasteImage = upload.single("wasteImage");

export const uploadCategoryImage = upload.single("categoryImage");