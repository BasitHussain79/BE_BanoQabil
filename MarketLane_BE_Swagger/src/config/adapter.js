import nodemailer from "nodemailer";
import { v2 as cloudinary } from "cloudinary";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileTypeFromBuffer } from "file-type";

export function adapters(env = process.env) {
  const production = env.NODE_ENV === "production";
  const local = (env.IMAGE_DRIVER || "local") === "local";
  const uploadDir = path.resolve(env.UPLOAD_DIR || "uploads");
  const origin = (env.PUBLIC_API_ORIGIN || "http://localhost:4000").replace(/\/$/, "");
  if (production && (!env.SMTP_HOST || local)) throw new Error("Production requires SMTP and Cloudinary");
  if (!local) {
    for (const key of ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"])
      if (!env[key]) throw new Error("Missing " + key);
    cloudinary.config({ cloud_name: env.CLOUDINARY_CLOUD_NAME, api_key: env.CLOUDINARY_API_KEY, api_secret: env.CLOUDINARY_API_SECRET, secure: true });
  }
  const smtp = env.SMTP_HOST && nodemailer.createTransport({
    host: env.SMTP_HOST, port: Number(env.SMTP_PORT || 587), secure: env.SMTP_PORT === "465",
    ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } } : {}),
  });
  return {
    uploadDir: local ? uploadDir : undefined,
    email: { async send(to, code, purpose = "verification") {
      if (!smtp) { console.info("[development OTP]", to, code); return; }
      await smtp.sendMail({ from: env.MAIL_FROM, to, subject: purpose === "reset" ? "Reset your marketplace password" : "Verify your marketplace account", text: "Your code is " + code + ". It expires in ten minutes." });
    }},
    images: local ? {
      async upload(buffer) {
        const type = await fileTypeFromBuffer(buffer);
        const publicId = randomUUID() + "." + type.ext;
        await mkdir(uploadDir, { recursive: true });
        await writeFile(path.join(uploadDir, publicId), buffer, { flag: "wx" });
        return { publicId, url: origin + "/uploads/" + publicId };
      },
      async destroy(publicId) {
        if (!/^[a-f0-9-]+\.(jpg|png|webp)$/.test(publicId)) throw new Error("Invalid local image ID");
        await unlink(path.join(uploadDir, publicId)).catch(e => { if (e.code !== "ENOENT") throw e; });
      }
    } : {
      upload(buffer) {
        return new Promise((resolve, reject) => {
          cloudinary.uploader.upload_stream({ folder: "classifieds", resource_type: "image", allowed_formats: ["jpg", "jpeg", "png", "webp"] }, (error, result) => {
            if (error) return reject(error);
            resolve({ publicId: result.public_id, url: result.secure_url });
          }).end(buffer);
        });
      },
      async destroy(publicId) {
        const result = await cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true });
        if (!["ok", "not found"].includes(result.result)) throw new Error("Image deletion failed");
      }
    }
  };
}
