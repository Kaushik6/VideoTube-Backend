import { Router } from "express";
import {
    getChannelStats, 
    getChannelVideos
} from "../controllers/dashboard.controllers.js";
import { verifyJWT } from "../middlewares/auth.middlewares.js";

const router = Router()

router.route("/channel-stats").get(verifyJWT, getChannelStats)

router.route("/channel-videos").get(verifyJWT, getChannelVideos)

export default router