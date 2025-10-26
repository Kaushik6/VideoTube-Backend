import mongoose, { isValidObjectId } from "mongoose"
import {Tweet} from "../models/tweet.models.js"
import {User} from "../models/user.models.js"
import {Like} from "../models/like.models.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const createTweet = asyncHandler(async (req, res) => {
    const {content} = req.body

    if(!content || content.trim() === ""){
        throw new ApiError(400, "Tweet content cannot be empty")
    }

    const newTweet = await Tweet.create({
        content: content,
        owner: req.user._id
    })

    if(!newTweet){
        throw new ApiError(500, "Error creating tweet")
    }

    return res.status(201).json(new ApiResponse(201, newTweet, "Tweet created successfully"))
})

const getUserTweets = asyncHandler(async (req, res) => {
    const {userId} = req.params
    const {page = 1, limit = 10} = req.query

    if(!isValidObjectId(userId)){
        throw new ApiError(400, "Invalid user id")
    }

    const UserExists = await User.findById(userId)

    if(!UserExists){
        throw new ApiError(404, "User not found")
    }

    const tweet = await Tweet.aggregate(
        [
            {
                $match: {
                    owner: new mongoose.Types.ObjectId(userId)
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
                                username: 1,
                                avatar: 1
                            }
                        }
                    ]
                }
            },
            {
                $lookup: {
                    from: "likes",
                    localField: "_id",
                    foreignField: "tweet",
                    as: "likes"
                }
            },
            {
                $addFields: {
                    owner: { $first: "$ownerDetails" },
                    likeCount: { $size: "$likes" },
                    isLikedByCurrentUser: {
                        $in: [req.user?._id, "$likes.likedBy"]
                    }
                }
            },
            {
                $sort: { createdAt: -1 }
            },
            {
                $project: {
                    owner: 1,
                    content: 1,
                    createdAt: 1,
                    likeCount: 1,
                    isLikedByCurrentUser: 1
                }
            }
        ]
    )

    const options = {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        customLabels: {
            docs: 'tweets',
            totalDocs: 'totalTweets',
        }
    };

    try {
        const paginatedResults = await Tweet.aggregatePaginate(tweet, options); 
        return res.status(200).json(new ApiResponse(200, paginatedResults, "Tweets fetched successfully"));
    } catch (error) {
        throw new ApiError(500, "Error fetching tweets")
    }
})

const updateTweet = asyncHandler(async (req, res) => {
    const {tweetId} = req.params
    const {content} = req.body

    if(!isValidObjectId(tweetId)){
        throw new ApiError(400, "Invalid tweet id")
    }

    const tweet = await Tweet.findById(tweetId)

    if(!tweet){
        throw new ApiError(404, "Tweet not found")
    }

    if(tweet.owner.toString() !== req.user._id.toString()){
        throw new ApiError(403, "You are not authorized to update this tweet")
    }

    if(content !== undefined) tweet.content = content

    const updatedTweet = await tweet.save({validateBeforeSave: false})

    if(!updatedTweet){
        throw new ApiError(500, "Error updating tweet")
    }

    return res.status(200).json(new ApiResponse(200, updatedTweet, "Tweet updated successfully"))
})

const deleteTweet = asyncHandler(async (req, res) => {
    const {tweetId} = req.params

    if(!isValidObjectId(tweetId)){
        throw new ApiError(400, "Invalid tweet id")
    }

    const tweet = await Tweet.findById(tweetId)

    if(!tweet){
        throw new ApiError(404, "Tweet not found")
    }

    if(tweet.owner.toString() !== req.user._id.toString()){
        throw new ApiError(403, "You are not authorized to delete this tweet")
    }

    await Tweet.findByIdAndDelete(tweetId)

    await Like.deleteMany({tweet: tweetId})

    return res.status(200).json(new ApiResponse(200, {}, "Tweet deleted successfully"))
})

export {
    createTweet,
    getUserTweets,
    updateTweet,
    deleteTweet
}