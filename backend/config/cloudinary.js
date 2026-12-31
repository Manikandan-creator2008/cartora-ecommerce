import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

if (env.hasCloudinaryConfig) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

export function uploadImageBuffer(buffer, folder = env.cloudinary.folder) {
  if (!env.hasCloudinaryConfig) {
    const err = new Error('Image storage is not configured on this server.');
    err.statusCode = 503;
    err.code = 'CLOUDINARY_NOT_CONFIGURED';
    throw err;
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) {
          const wrapped = new Error('Image could not be uploaded. Please try again.');
          wrapped.statusCode = 502;
          wrapped.code = 'UPLOAD_FAILED';
          return reject(wrapped);
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );
    stream.end(buffer);
  });
}

export async function deleteAssetSafely(publicId) {
  if (!env.hasCloudinaryConfig || !publicId) return false;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    return true;
  } catch {
    return false;
  }
}
