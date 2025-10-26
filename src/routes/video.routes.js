import { Router } from "express";
import { 
    publishAVideo,
    watchVideos,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus,
    getAllVideos
 } from "../controllers/video.controllers.js";
import {upload} from "../middlewares/multer.middlewares.js"
import { verifyJWT } from "../middlewares/auth.middlewares.js";

const router = Router()

router.route("/publishvideo").post(
    verifyJWT,
    upload.fields([
        {
            name: "videoFile",
            maxCount: 1
        },
        {
            name: "thumbnail",
            maxCount: 1
        }
    ]),
    publishAVideo)

router.route("/watch/:videoId").post(watchVideos)

router.route("/v/:videoId").get(getVideoById)

router.route("/update/:videoId").patch(verifyJWT,upload.single("thumbnail"), updateVideo)

router.route("/delete/:videoId").delete(verifyJWT, deleteVideo)

router.route("/toggle-publish/:videoId").patch(verifyJWT, togglePublishStatus)

router.route("/all-videos").get(getAllVideos)
export default router