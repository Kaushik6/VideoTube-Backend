import mongoose from "mongoose"
import {Comment} from "../models/comment.models.js"
import {Video} from "../models/video.models.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const getVideoComments = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    const { page = 1, limit = 10 } = req.query

    const parsedPage = parseInt(page, 10);
    const parsedLimit = parseInt(limit, 10);

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID")
    }

    const video = await Video.findById(videoId);
    if (!video) {
        throw new ApiError(404, "Video not found");
    }

    const aggregationPipeline = Comment.aggregate([
        {
            $match: {
                video: new mongoose.Types.ObjectId(videoId)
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
                foreignField: "comment",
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
                content: 1,
                createdAt: 1,
                owner: 1,
                likeCount: 1,
                isLikedByCurrentUser: 1
            }
        }
    ]);

    const options = {
        page: parsedPage,
        limit: parsedLimit,
        customLabels: {
            docs: 'comments',
            totalDocs: 'totalComments'
        }
    };

    try {
        const paginatedResults = await Comment.aggregatePaginate(aggregationPipeline, options);

        return res.status(200).json(new ApiResponse(200, paginatedResults, "Comments fetched successfully"));
    } catch (error) {
        throw new ApiError(500, "Error fetching comments");
    }
})

const addComment = asyncHandler(async (req, res) => {
    const {videoId} = req.params
    const {content} = req.body

    if(!content || content.trim() === ""){
        throw new ApiError(400, "Comment content is required")
    }

    if(!mongoose.isValidObjectId(videoId)){
        throw new ApiError(400, "Invalid video id")
    } 

    const video = await Video.findById(videoId)

    if(!video){
        throw new ApiError(404, "Video not found")
    }

    const newComment = await Comment.create({
        content: content,
        video: videoId,
        owner: req.user._id
    })

    return res.status(201).json(new ApiResponse(201, newComment, "Comment added successfully"))

})

const updateComment = asyncHandler(async (req, res) => {
    const {commentId} = req.params
    const {content} = req.body

    if(!content || content.trim() === ""){
        throw new ApiError(400, "Comment content is required")
    }

    if(!mongoose.isValidObjectId(commentId)){
        throw new ApiError(400, "Invalid comment id")
    }

    const comment = await Comment.findById(commentId)

    if(!comment){
        throw new ApiError(404, "Comment not found")
    }

    if(comment.owner.toString() !== req.user._id.toString()){
        throw new ApiError(403, "You are not authorized to update this comment")
    }

    comment.content = content

    const updatedComment = await comment.save({validateBeforeSave: false})

    return res.status(200).json(new ApiResponse(200, updatedComment, "Comment updated successfully"))
})

const deleteComment = asyncHandler(async (req, res) => {
    const {commentId} = req.params
    
    if(!mongoose.isValidObjectId(commentId)){
        throw new ApiError(400, "Invalid comment id")
    }

    const comment = await Comment.findById(commentId)
    
    if(!comment){
        throw new ApiError(404, "Comment not found")
    }

    if(comment.owner.toString() !== req.user._id.toString()){
        throw new ApiError(403, "You are not authorized to delete this comment")
    }

    await Comment.findByIdAndDelete(commentId)

    return res.status(200).json(new ApiResponse(200, {}, "Comment deleted successfully"))
})

export {
    getVideoComments, 
    addComment, 
    updateComment,
    deleteComment
}