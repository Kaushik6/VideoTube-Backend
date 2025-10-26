import { Router } from "express";
import {
    getVideoComments, 
    addComment, 
    updateComment,
    deleteComment
} from "../controllers/comment.controllers.js";
import { verifyJWT } from "../middlewares/auth.middlewares.js";

const router = Router()

router.route("/getVC/:videoId").get(getVideoComments)

router.route("/addComment/:videoId").post(verifyJWT, addComment)

router.route("/updateComment/:commentId").patch(verifyJWT, updateComment)

router.route("/deleteComment/:commentId").delete(verifyJWT, deleteComment)

export default router

