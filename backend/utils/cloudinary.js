const crypto = require('crypto');
const https = require('https');
const path = require('path');

/**
 * Minimal Cloudinary REST API client using Node's built-in modules.
 * This avoids adding a runtime package just for image storage.
 */
function getCloudinaryConfig() {
  const config = {
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
  };

  const configuredCount = Object.values(config).filter(Boolean).length;
  if (configuredCount === 0) return null;
  if (configuredCount !== 3) {
    throw new Error(
      'Cloudinary configuration is incomplete. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET together.'
    );
  }

  return config;
}

function isCloudinaryConfigured() {
  return Boolean(getCloudinaryConfig());
}

function createSignature(params, apiSecret) {
  const serialized = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');

  return crypto.createHash('sha1').update(`${serialized}${apiSecret}`).digest('hex');
}

function buildMultipartBody(fields, file) {
  const boundary = `----ForeverHome${crypto.randomBytes(16).toString('hex')}`;
  const chunks = [];

  for (const [name, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${String(value)}\r\n`
      )
    );
  }

  if (file) {
    const safeFilename = path.basename(file.filename || 'pet-image').replace(/["\r\n]/g, '_');
    const safeMimeType = String(file.mimeType || 'application/octet-stream').replace(/[\r\n]/g, '');
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${safeFilename}"\r\nContent-Type: ${safeMimeType}\r\n\r\n`
      )
    );
    chunks.push(file.buffer);
    chunks.push(Buffer.from('\r\n'));
  }

  chunks.push(Buffer.from(`--${boundary}--\r\n`));
  return {
    boundary,
    body: Buffer.concat(chunks),
  };
}

function postMultipart(endpoint, signedParams, file = null) {
  const config = getCloudinaryConfig();
  if (!config) {
    return Promise.reject(new Error('Cloudinary is not configured.'));
  }

  const signature = createSignature(signedParams, config.apiSecret);
  const fields = {
    ...signedParams,
    api_key: config.apiKey,
    signature,
  };
  const { boundary, body } = buildMultipartBody(fields, file);
  const requestPath = `/v1_1/${encodeURIComponent(config.cloudName)}/${endpoint}`;

  return new Promise((resolve, reject) => {
    const request = https.request(
      {
        hostname: 'api.cloudinary.com',
        path: requestPath,
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
          'Content-Length': body.length,
        },
      },
      (response) => {
        const responseChunks = [];
        response.on('data', (chunk) => responseChunks.push(chunk));
        response.on('end', () => {
          const responseText = Buffer.concat(responseChunks).toString('utf8');
          let data;
          try {
            data = responseText ? JSON.parse(responseText) : {};
          } catch (_error) {
            return reject(new Error('Cloudinary returned an unreadable response.'));
          }

          if (response.statusCode < 200 || response.statusCode >= 300) {
            const message = data.error?.message || `Cloudinary request failed (${response.statusCode}).`;
            return reject(new Error(message));
          }
          resolve(data);
        });
      }
    );

    request.setTimeout(30000, () => request.destroy(new Error('Cloudinary request timed out.')));
    request.on('error', reject);
    request.end(body);
  });
}

async function uploadImageBuffer(buffer, options = {}) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error('The uploaded image is empty or invalid.');
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = options.folder || 'forever-home/pets';
  const publicId = options.publicId || `pet-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
  const result = await postMultipart(
    'image/upload',
    {
      timestamp,
      folder,
      public_id: publicId,
      overwrite: 'true',
    },
    {
      buffer,
      filename: options.filename || 'pet-image',
      mimeType: options.mimeType || 'application/octet-stream',
    }
  );

  if (!result.secure_url || !result.public_id) {
    throw new Error('Cloudinary upload did not return an image URL and public ID.');
  }

  return {
    secureUrl: result.secure_url,
    publicId: result.public_id,
  };
}

async function deleteCloudinaryImage(publicId) {
  if (!publicId) return false;

  const timestamp = Math.floor(Date.now() / 1000);
  const result = await postMultipart('image/destroy', {
    timestamp,
    public_id: publicId,
  });

  return result.result === 'ok' || result.result === 'not found';
}

module.exports = {
  isCloudinaryConfigured,
  uploadImageBuffer,
  deleteCloudinaryImage,
};