import { v2 as cloudinary } from 'cloudinary';
import fs from "fs"
import dotenv from "dotenv"

dotenv.config()


// configure cloudinary
cloudinary.config({ 
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
    api_key: process.env.CLOUDINARY_API_KEY, 
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const uploadOnCloudinary = async (localfilePath) => {
    try {
        if(!localfilePath) return null
        const response = await cloudinary.uploader.upload(
            localfilePath, {
                resource_type: "auto"
            }
        )
        console.log("File uploaded on cloudinary. File src: " + response.url)
        // once the file is uploaded, we would like to delete it from our server
        fs.unlinkSync(localfilePath)
        return response
    } catch (error) {
        fs.unlinkSync(localfilePath)
        return null
    }
}

const deleteFromCloudinary = async (publicId) => {
    try {
        const result = await cloudinary.uploader.destroy(publicId)
        console.log("Deleted from cloudinary. Public id")
    } catch (error) {
        console.log("Error deleting from cloudinary", error)
        return null
    }
}

// public id can be found in the url of the uploaded file

const publicIdFromUrl = (url) => {
    const parts = url.split("/")
    const filename = parts[parts.length - 1]
    const publicId = filename.split(".")[0]
    return publicId
}

export {uploadOnCloudinary, deleteFromCloudinary, publicIdFromUrl}