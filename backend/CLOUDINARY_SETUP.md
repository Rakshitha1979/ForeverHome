# Forever Home – Cloudinary Image Storage

This backend uses Cloudinary for permanent animal image storage when all three environment variables are configured:

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

The Cloudinary integration uses Node.js built-in `https` and `crypto` modules, so no additional npm package is required.

## Behaviour

1. New animal images are uploaded to Cloudinary.
2. The MongoDB `image` field stores the returned HTTPS `secure_url`.
3. The `imagePublicId` field stores the Cloudinary asset ID so that the correct image can be replaced or deleted.
4. Existing `/uploads/...` image paths continue to be served by the backend for backward compatibility.
5. If Cloudinary is not configured locally, the backend retains its existing local-disk image storage.
6. Existing image validation is unchanged:
   - JPEG
   - JPG
   - PNG
   - WEBP
   - GIF
   - Maximum file size: 5 MB.

## Existing Demo Animal Images

The six bundled demo animal photos have already been uploaded to Cloudinary.

The existing animal records in MongoDB Atlas were updated with permanent Cloudinary image URLs.

The following animals were successfully migrated and verified:

- Bruno
- Simba
- Tara
- Mishti
- Coco
- Rocky

The seed process updated the existing records instead of creating duplicate animal records.

## Deployment Order

1. The three Cloudinary environment variables have already been added to the Render dashboard.
2. Deploy the updated backend code to Render.
3. The six existing demo animal images have already been migrated to Cloudinary and verified in MongoDB Atlas.
4. Do not run `npm run seed` again for this completed image migration.
5. Do not run `npm run seed:reset`, as that command intentionally deletes demo records.

## Security Notes

- Never commit the actual `.env` file to GitHub.
- Keep Cloudinary credentials in environment variables.
- Never paste Cloudinary API secrets into chat or source files.
- Do not expose Cloudinary API secrets in frontend environment variables.

## Verification

The Cloudinary integration was tested locally.

- Cloudinary upload: SUCCESS
- Test image deletion: SUCCESS
- Backend module loading: SUCCESS
- Existing six demo animal image migrations: SUCCESS
- MongoDB Atlas image URL verification: SUCCESS