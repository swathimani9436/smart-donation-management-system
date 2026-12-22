const cloudinary = require('../config/cloudinary');
const path = require('path');

const cleanFileName = (name = '') => {
  const baseName = path.parse(name).name || 'document';

  return baseName
    .replace(/[^a-zA-Z0-9-_ ]/g, '')
    .replace(/\s+/g, '-')
    .toLowerCase();
};

const uploadBufferToCloudinary = (
  fileBuffer,
  folder,
  resourceType = 'auto',
  originalName = ''
) => {
  return new Promise((resolve, reject) => {
    const safeName = cleanFileName(originalName);
    const uniqueName = `${safeName}-${Date.now()}`;

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType || 'auto',
        public_id: uniqueName,
        use_filename: false,
        unique_filename: false,
        overwrite: false,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    uploadStream.end(fileBuffer);
  });
};

module.exports = uploadBufferToCloudinary;