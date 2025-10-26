import mongoose, {isValidObjectId} from "mongoose"
import {User} from "../models/user.models.js"
import { Subscription } from "../models/subscription.models.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"


const toggleSubscription = asyncHandler(async (req, res) => {
    const {channelId} = req.params
    const subscriberId = req.user._id

    if(!isValidObjectId(channelId)){
        throw new ApiError(400, "Invalid channel id")
    }

    if(channelId.toString() === subscriberId.toString()){
        throw new ApiError(400, "You cannot subscribe to your own channel")
    }

    const existingSubscription = await Subscription.findOne({
        channel: channelId,
        subscriber: subscriberId
    })

    let isSubscribed

    if(existingSubscription){
        // Unsubscribe
        await Subscription.findByIdAndDelete(existingSubscription._id)
        isSubscribed = false
    } else {
        // Subscribe
        const newSubscription = new Subscription({
            channel: channelId,
            subscriber: subscriberId
        })
        await newSubscription.save({validateBeforeSave: false})
        isSubscribed = true
    }

    return res.status(200).json(new ApiResponse(200, {isSubscribed}, isSubscribed ? "Subscribed to channel successfully" : "Unsubscribed from channel successfully"))
})

// controller to return subscriber list of a channel
const getUserChannelSubscribers = asyncHandler(async (req, res) => {
    const {channelId} = req.params
    const {page = 1, limit = 10} = req.query

    if(!isValidObjectId(channelId)){
        throw new ApiError(400, "Invalid channel id")
    }

    const subscriptions = await Subscription.aggregate([
        {
            $match: {
                channel: new mongoose.Types.ObjectId(channelId)
            }
        },
        {
            $lookup: {
                from: "users",
                localField: "subscriber",
                foreignField: "_id",
                as: "subscriberDetails",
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
            $unwind: "$subscriberDetails"
        },
        {
            $replaceRoot: { newRoot: "$subscriberDetails" }
        },
        {
            $sort: { createdAt: -1 }
        }
    ])

    const options = {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        customLabels: {
            totalDocs: "totalSubscribers",
            docs: "subscribers",
        }
    };

    try {
        const paginatedResults = await Subscription.aggregatePaginate(subscriptions, options);

        return res.status(200).json(new ApiResponse(200, paginatedResults, "Subscribers fetched successfully"));
    } catch (error) {
        throw new ApiError(500, "Error fetching subscribers");
    }
})

// controller to return channel list to which user has subscribed
const getSubscribedChannels = asyncHandler(async (req, res) => {
    const { subscriberId } = req.params
    const { page = 1, limit = 10 } = req.query

    if (!isValidObjectId(subscriberId)) {
        throw new ApiError(400, "Invalid subscriber id")
    }

    const subscriptions = await Subscription.aggregate([
        {
            $match: {
                subscriber: new mongoose.Types.ObjectId(subscriberId)
            }
        },
        {
            $lookup: {
                from: "users",
                localField: "channel",
                foreignField: "_id",
                as: "channelDetails",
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
            $unwind: "$channelDetails"
        },
        {
            $replaceRoot: { newRoot: "$channelDetails" }
        }
    ])

    const options = {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        customLabels: {
            totalDocs: "totalChannels",
            docs: "channels",
        }
    };

    try {
        const paginatedResults = await Subscription.aggregatePaginate(subscriptions, options);
        return res.status(200).json(new ApiResponse(200, paginatedResults, "Subscribed channels fetched successfully"));
    } catch (error) {
        throw new ApiError(500, "Error fetching subscribed channels");
    }
})

export {
    toggleSubscription,
    getUserChannelSubscribers,
    getSubscribedChannels
}