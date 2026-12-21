import { Readable } from "node:stream";
import type { UploadApiResponse } from "cloudinary";
import cloudinary from "../config/cloudinary.js";

interface CloudinaryUploadResult {
  url: string;
  publicId: string;
}

const uploadImageToCloudinary = (
  fileBuffer: Buffer,
  folder: string
): Promise<CloudinaryUploadResult> => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
      },
      (error, result?: UploadApiResponse) => {
        if (error) {
          return reject(error);
        }

        if (!result) {
          return reject(
            new Error("Cloudinary did not return an upload result.")
          );
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    Readable.from(fileBuffer).pipe(uploadStream);
  });
};

export const uploadProfileImageToCloudinary = (
  fileBuffer: Buffer
): Promise<CloudinaryUploadResult> => {
  return uploadImageToCloudinary(
    fileBuffer,
    "ecocycle/profile-images"
  );
};

export const uploadWasteImageToCloudinary = (
  fileBuffer: Buffer
): Promise<CloudinaryUploadResult> => {
  return uploadImageToCloudinary(
    fileBuffer,
    "ecocycle/waste-images"
  );
};

export const uploadCategoryImageToCloudinary = (
  fileBuffer: Buffer
): Promise<CloudinaryUploadResult> => {
  return uploadImageToCloudinary(
    fileBuffer,
    "ecocycle/category-images"
  );
};