import { Router } from "express";
import {
    toggleSubscription,
    getUserChannelSubscribers,
    getSubscribedChannels
} from "../controllers/subscription.controllers.js";
import { verifyJWT } from "../middlewares/auth.middlewares.js";

const router = Router()

router.route("/toggle-subscription/:channelId").post(verifyJWT, toggleSubscription)

router.route("/channel-subscribers/:channelId").get(getUserChannelSubscribers)

router.route("/subscribed-channels/:subscriberId").get(verifyJWT, getSubscribedChannels)

export default router