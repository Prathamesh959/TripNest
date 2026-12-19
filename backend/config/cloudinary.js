const cloudinary = require("cloudinary").v2;
const ExpressError = require("../utils/expressError");

cloudinary.config({
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.CLOUD_API_KEY,
    api_secret: process.env.CLOUD_API_SECRET,
});

function uploadImage(buffer) {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({
            folder: "tripnest_DEV",
            resource_type: "image",
            allowed_formats: ["jpg", "jpeg", "png"],
        }, (err, result) => {
            if (err) return reject(new ExpressError(502, "Photo upload failed. Please try again."));
            resolve({ url: result.secure_url, filename: result.public_id });
        });
        stream.end(buffer);
    });
}

module.exports = { cloudinary, uploadImage };
