import mongoose, {isValidObjectId} from "mongoose"
import {Like} from "../models/like.models.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const toggleVideoLike = asyncHandler(async (req, res) => {
    const {videoId} = req.params
    const userId = req.user._id

    if(!isValidObjectId(videoId)){
        throw new ApiError(400, "Invalid video id")
    }

    if(videoId.toString() === userId.toString()){
        throw new ApiError(400, "You cannot like your own video")
    }

    const existingLike = await Like.findOne({
        video: videoId,
        user: userId
    })

    let isLiked

    if(existingLike){
        // Unlike
        await Like.findByIdAndDelete(existingLike._id)
        isLiked = false
    } else {
        // Like
        const newLike = new Like({
            video: videoId,
            user: userId
        })
        await newLike.save({validateBeforeSave: false})
        isLiked = true
    }

    return res.status(200).json(new ApiResponse(200, {isLiked}, isLiked ? "Video liked successfully" : "Video unliked successfully"))
})

const toggleCommentLike = asyncHandler(async (req, res) => {
    const {commentId} = req.params
    const userId = req.user._id

    if(!isValidObjectId(commentId)){
        throw new ApiError(400, "Invalid comment id")
    }

    if(commentId.toString() === userId.toString()){
        throw new ApiError(400, "You cannot like your own comment")
    }

    const existingLike = await Like.findOne({
        comment: commentId,
        user: userId
    })

    let isLiked

    if(existingLike){
        // Unlike
        await Like.findByIdAndDelete(existingLike._id)
        isLiked = false
    } else {
        // Like
        const newLike = new Like({
            comment: commentId,
            user: userId
        })
        await newLike.save({validateBeforeSave: false})
        isLiked = true
    }

    return res.status(200).json(new ApiResponse(200, {isLiked}, isLiked ? "Comment liked successfully" : "Comment unliked successfully"))

})

const toggleTweetLike = asyncHandler(async (req, res) => {
    const {tweetId} = req.params
    const userId = req.user._id

    if(!isValidObjectId(tweetId)){
        throw new ApiError(400, "Invalid tweet id")
    }

    if(tweetId.toString() === userId.toString()){
        throw new ApiError(400, "You cannot like your own tweet")
    }   

    const existingLike = await Like.findOne({
        tweet: tweetId,
        user: userId
    })

    let isLiked
    if(existingLike){
        // Unlike
        await Like.findByIdAndDelete(existingLike._id)
        isLiked = false
    }
    else {
        // Like
        const newLike = new Like({
            tweet: tweetId,
            user: userId
        })
        await newLike.save({validateBeforeSave: false})
        isLiked = true
    }

    return res.status(200).json(new ApiResponse(200, {isLiked}, isLiked ? "Tweet liked successfully" : "Tweet unliked successfully"))
}
)

const getLikedVideos = asyncHandler(async (req, res) => {
    const {userId} = req.params
    const {page = 1, limit = 10} = req.query

    if(!isValidObjectId(userId)){
        throw new ApiError(400, "Invalid user id")
    }

    const getLikedVideos = await Like.aggregate([
        {
            $match: {
                likedBy: new mongoose.Types.ObjectId(userId),
                video: { $exists: true }
            }
        },
        {
            $lookup: {
                from: "videos",
                localField: "video",
                foreignField: "_id",
                as: "videoDetails",
                pipeline: [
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
                                        avatar: 1
                                    }
                                }
                            ]
                        }
                    },
                    {
                        $addFields: {
                            owner: { $first: "$ownerDetails" }
                        }
                    },
                    {
                        $project: {
                            ownerDetails: 0
                        }
                    }
                ]
            }
        },
        {
            $unwind: "$videoDetails"
        },
        {
            $replaceRoot: { newRoot: "$videoDetails" }
        },
        {
            $sort: { createdAt: -1 }
        }
    ])

    const options = {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        customLabels: {
            docs: 'videos',
            totalDocs: 'totalVideos',
        }
    };

    try {
        const paginatedResults = await Like.aggregatePaginate(getLikedVideos, options);
        return res.status(200).json(new ApiResponse(200, paginatedResults, "Liked videos fetched successfully"));
    } catch (error) {
        throw new ApiError(500, "Error fetching liked videos");
    }
})

export {
    toggleCommentLike,
    toggleTweetLike,
    toggleVideoLike,
    getLikedVideos
}