const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { uploadDir } = require('../config/env');
const HttpError = require('../utils/httpError');

const MB = 1024 * 1024;
const MAX_IMAGE_BYTES = 5 * MB;
const MAX_VIDEO_BYTES = 50 * MB;

/**
 * Allowed types. The saved extension comes from this table, never from the
 * uploaded filename, so a file can only ever be served back as one of these
 * types. SVG is deliberately excluded: it can carry scripts.
 */
const IMAGE_TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/gif': '.gif', 'image/webp': '.webp' };
const VIDEO_TYPES = { 'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov' };

const UPLOAD_DIR = uploadDir();
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const isImage = (mimetype) => Boolean(IMAGE_TYPES[mimetype]);

function createUploader({ types, maxBytes, typeMessage }) {
  return multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
      filename: (_req, file, cb) => cb(null, `${crypto.randomBytes(16).toString('hex')}${types[file.mimetype]}`),
    }),
    fileFilter: (_req, file, cb) => (types[file.mimetype] ? cb(null, true) : cb(new HttpError(400, typeMessage))),
    limits: { fileSize: maxBytes, files: 1 },
  });
}

const imageUploader = createUploader({
  types: IMAGE_TYPES,
  maxBytes: MAX_IMAGE_BYTES,
  typeMessage: 'Unsupported file type. Upload a JPG, PNG, GIF or WebP image.',
});

const mediaUploader = createUploader({
  types: { ...IMAGE_TYPES, ...VIDEO_TYPES },
  maxBytes: MAX_VIDEO_BYTES,
  typeMessage: 'Unsupported file type. Upload a JPG, PNG, GIF or WebP image, or an MP4, WebM or MOV video.',
});

/** Does the start of the file match the type the client claimed? */
function matchesSignature(header, mimetype) {
  const ascii = (start, end) => header.toString('latin1', start, end);
  switch (mimetype) {
    case 'image/jpeg':
      return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    case 'image/png':
      return header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case 'image/gif':
      return ['GIF87a', 'GIF89a'].includes(ascii(0, 6));
    case 'image/webp':
      return ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP';
    case 'video/mp4':
    case 'video/quicktime':
      return ascii(4, 8) === 'ftyp';
    case 'video/webm':
      return header.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
    default:
      return false;
  }
}

async function removeFile(filePath) {
  if (!filePath) return;
  await fs.promises.unlink(filePath).catch(() => {});
}

/** Delete a stored upload given its public path (e.g. "/uploads/abc.png"). */
async function removeUpload(publicPath) {
  if (typeof publicPath !== 'string' || !publicPath.startsWith('/uploads/')) return;
  await removeFile(path.join(UPLOAD_DIR, path.basename(publicPath)));
}

/**
 * After multer has saved the file: check its real content and apply the
 * image size cap (multer's single limit is the larger video cap).
 */
async function verifyUpload(req) {
  if (!req.file) return;
  const { path: filePath, mimetype, size } = req.file;

  const handle = await fs.promises.open(filePath, 'r');
  const header = Buffer.alloc(16);
  try {
    await handle.read(header, 0, 16, 0);
  } finally {
    await handle.close();
  }

  if (!matchesSignature(header, mimetype)) {
    throw new HttpError(400, 'That file does not look like a valid image or video. Please choose a different file.');
  }
  if (isImage(mimetype) && size > MAX_IMAGE_BYTES) {
    throw new HttpError(413, `Images must be ${MAX_IMAGE_BYTES / MB} MB or smaller.`);
  }
}

/** Express middleware: accept one optional file in `field`, then verify it. */
function single(uploader, field, maxBytes) {
  const parse = uploader.single(field);
  return (req, res, next) => {
    parse(req, res, async (error) => {
      try {
        if (error instanceof multer.MulterError) {
          if (error.code === 'LIMIT_FILE_SIZE') {
            throw new HttpError(413, `That file is too large. The limit is ${maxBytes / MB} MB.`);
          }
          throw new HttpError(400, 'Upload failed. Please attach a single file and try again.');
        }
        if (error) throw error;
        await verifyUpload(req);
        next();
      } catch (uploadError) {
        // The error handler removes req.file from disk.
        next(uploadError);
      }
    });
  };
}

module.exports = {
  /** One image (avatar, tool logo), up to 5 MB. */
  image: (field) => single(imageUploader, field, MAX_IMAGE_BYTES),
  /** One image (5 MB) or video (50 MB) for a story. */
  media: (field) => single(mediaUploader, field, MAX_VIDEO_BYTES),
  removeFile,
  removeUpload,
  isImage,
  UPLOAD_DIR,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
};
