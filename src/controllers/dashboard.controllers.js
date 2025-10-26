import mongoose from "mongoose"
import {Video} from "../models/video.models.js"
import {Subscription} from "../models/subscription.models.js"
import {Like} from "../models/like.models.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const getChannelStats = asyncHandler(async (req, res) => {
    const {userId} = req.user._id

    const totalSubscribers = await Subscription.countDocuments({
        channel: userId
    })

    const videoStats = await Video.aggregate([
        {
            $match: {
                owner: new mongoose.Types.ObjectId(userId)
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
            $group: {
                _id: null,
                totalVideos: { $sum: 1 },
                totalViews: { $sum: "$views" },
                totalLikes: { $sum: { $size: "$likes" } }
            }
        },
        {
            $project: {
                _id: 0,
                totalVideos: 1,
                totalViews: 1,
                totalLikes: 1
            }
        }
    ])

    const stats = {
        totalSubscribers: totalSubscribers,
        totalVideos: videoStats[0]?.totalVideos || 0,
        totalViews: videoStats[0]?.totalViews || 0,
        totalLikes: videoStats[0]?.totalLikes || 0
    }

    return res.status(200).json(new ApiResponse(200, stats, "Channel stats fetched successfully"))

})

const getChannelVideos = asyncHandler(async (req, res) => {
    const {userId} = req.user._id
    const {page = 1, limit = 10} = req.query

    const parsedPage = parseInt(page, 10);
    const parsedLimit = parseInt(limit, 10);

    const channelVideos = await Video.aggregate([
        {
            $match: {
                owner: new mongoose.Types.ObjectId(userId)
            }
        },
        {
            $sort: { createdAt: -1 }
        }
    ])

    const options = {
        page: parsedPage,
        limit: parsedLimit,
        customLabels: {
            totalDocs: "totalVideos",
            docs: "videos",
        }
    }

    try {
        const paginatedResults = await Video.aggregatePaginate(channelVideos, options);
        return res.status(200).json(new ApiResponse(200, paginatedResults, "Channel videos fetched successfully"));
    } catch (error) {
        throw new ApiError(500, "Error fetching channel videos");
    }
})

export {
    getChannelStats, 
    getChannelVideos
    }