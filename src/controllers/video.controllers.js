import mongoose, {isValidObjectId} from "mongoose"
import {Video} from "../models/video.models.js"
import {User} from "../models/user.models.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"
import {uploadOnCloudinary} from "../utils/cloudinary.js"


const getAllVideos = asyncHandler(async (req, res) => {
    const {page=1,limit=10,query="",sortBy="createdAt",sortOrder="desc",userId} = req.query;
    
    const filter={}
    
    if(query){
        filter.title = { $regex: query, $options: "i" };
    }
    
    if(userId && isValidObjectId(userId)){
        filter.owner = new mongoose.Types.ObjectId(userId);
    }

    const videos=await Video.find(filter)
        .sort({ [sortBy]: sortOrder === "asc" ? 1 : -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit));

    const total=await Video.countDocuments(filter)

    return res
    .status(200)
    .json(
        new ApiResponse(200,{videos,total,page,limit},"Videos fetched successfully")
    )
})

const publishAVideo = asyncHandler(async (req, res) => {
    const {title, description, duration} = req.body

    if([title, description, duration].some(field => field?.trim() === "")){
        throw new ApiError(400, "All fields are required to publish a video")
    }

    const videoFileLoacalPath = req.files?.videoFile?.[0]?.path
    const thumbnailLocalPath = req.files?.thumbnail?.[0]?.path

    if(!videoFileLoacalPath || !thumbnailLocalPath){
        throw new ApiError(400, "Video file and thumbnail are required")
    }

    let videoFile;
    try {
        videoFile = await uploadOnCloudinary(videoFileLoacalPath)
        console.log("Video uploaded successfully", videoFile)
    } catch (error) {
        console.log("Error uploading video file", error)
        throw new ApiError(500, "Error uploading video file")
    }

    let thumbnail;
    try {
        thumbnail = await uploadOnCloudinary(thumbnailLocalPath)
        console.log("Thumbnail uploaded successfully", thumbnail)
    } catch (error) {
        console.log("Error uploading thumbnail", error)
        throw new ApiError(500, "Error uploading thumbnail")
    }

    const newVideo = await Video.create({
        videoFile: videoFile.url,
        thumbnail: thumbnail.url,
        title,
        description,
        duration,
        owner: new mongoose.Types.ObjectId(req.user._id)
    })

    if(!newVideo){
        throw new ApiError(500, "Error publishing video. Please try again")
    }

    // const newVideoPopulated = await Video.findById(newVideo._id)
    //     .populate("owner", "fullname email avatar")

    const newVideoPopulated = await Video.aggregate(
        [
            {
                $match: {
                    _id: new mongoose.Types.ObjectId(newVideo._id)
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "owner",
                    foreignField: "_id",
                    as: "owner",
                    pipeline: [
                        {
                            $project: {
                                fullname: 1,
                                email: 1,
                                avatar: 1
                            }
                        }
                    ]
                }
            },
            {
                $project: {
                    _id: 1,
                    title: 1,
                    description: 1,
                    videoFile: 1,
                    thumbnail: 1,
                    duration: 1,
                    isPublished: 1,
                    views: 1,
                    createdAt: 1,
                    updatedAt: 1,
                    owner: {
                        $first: "$owner"
                    }
                }
            }
        ]
    )

    return res
    .status(201)
    .json(new ApiResponse(201, newVideoPopulated, "Video published successfully"))
})

const watchVideos = asyncHandler(async(req, res) => {
    const {videoId} = req.params

    if(!isValidObjectId(videoId)){
        throw new ApiError(400, "Invalid video id")
    }

    const video = await Video.findByIdAndUpdate(
        videoId,
        {
            $inc: {
                views: 1
            }
        },
        {
            new: true
        }
    )

    if(!video){
        throw new ApiError(404, "Video not found")
    }

    return res
    .status(200)
    .json(new ApiResponse(200, video, "Video watched successfully"))
})

const getVideoById = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    const {userId} = req.user?._id
    
    if(!isValidObjectId(videoId)){
        throw new ApiError(400, "Invalid video id")
    }

    const video = await Video.findById(videoId)

    const videoFind = await Video.aggregate(
        [
            {
                $match: {
                    _id: new mongoose.Types.ObjectId(video._id)
                }
            },
            {
                $lookup: {
                    from: "likes",
                    localField: "_id",
                    foreignField: "video",
                    as: "likes"
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "owner",
                    foreignField: "_id",
                    as: "ownerDetails",
                    pipeline: [
                        {
                            $project: {
                                fullname: 1,
                                email: 1,
                                avatar: 1,
                                username: 1
                            }
                        }
                    ]
                }
            },
            {
                $addFields: {
                    owner: { $first: "$ownerDetails" },
                    likeCount: { $size: "$likes" },
                    isLikedByCurrentUser: {
                        $in: [userId, "$likes.likedBy"]
                    }
                }
            },
            {
                $project: {
                    ownerDetails: 0,
                    likes: 0
                }
            }
        ]
    )

    return res
    .status(200)
    .json(new ApiResponse(200, videoFind, "Video fetched successfully"))
})

const updateVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    const { title, description } = req.body

    if(!isValidObjectId(videoId)){
        throw new ApiError(400, "Invalid video id")
    }

    if([title, description].some(field => field?.trim() === "")){
        throw new ApiError(400, "All fields are required to update a video")
    }

    const thumbnailLocalPath = req.file?.path

    if(!thumbnailLocalPath){
        throw new ApiError(400, "Thumbnail is required")
    }

    let thumbnail;
    try {
        thumbnail = await uploadOnCloudinary(thumbnailLocalPath)
        console.log("Thumbnail uploaded successfully", thumbnail)
    } catch (error) {
        console.log("Error uploading thumbnail", error)
        throw new ApiError(500, "Error uploading thumbnail")
    }

    const userChecker = await Video.findById(videoId)

    if(video.owner.toString() !== req.user._id.toString()){ 
        throw new ApiError(403, "You are not authorized to update this video")
    }

    const video = await Video.findByIdAndUpdate(
        videoId,
        {
            $set: {
                title,
                description,
                thumbnail: thumbnail.url
            }
        },
        { new: true }
    )

    return res
    .status(200)
    .json(new ApiResponse(200, video, "Video updated successfully"))
})

const deleteVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    
    if(!isValidObjectId(videoId)){
        throw new ApiError(400, "Invalid video id")
    }

    const video = await Video.findById(videoId)

    if(!video){
        throw new ApiError(404, "Video not found")
    }

    if(video.owner.toString() !== req.user._id.toString()){
        throw new ApiError(403, "You are not authorized to delete this video")
    }

    await Video.findByIdAndDelete(videoId)

    return res
    .status(200)
    .json(new ApiResponse(200, {}, "Video deleted successfully"))



})

const togglePublishStatus = asyncHandler(async (req, res) => {
    const { videoId } = req.params

    if(!isValidObjectId(videoId)){
        throw new ApiError(400, "Invalid video id")
    }

    const video = await Video.findById(videoId)

    if(!video){
        throw new ApiError(404, "Video not found")
    }

    if(video.owner.toString() !== req.user._id.toString()){
        throw new ApiError(403, "You are not authorized to update this video")
    }

    video.isPublished = !video.isPublished

    const updatedVideo = await video.save({ validateBeforeSave: false })

    return res
    .status(200)
    .json(new ApiResponse(200, updatedVideo, "Video publish status updated successfully"))
})

export {
    publishAVideo,
    watchVideos,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus,
    getAllVideos
}