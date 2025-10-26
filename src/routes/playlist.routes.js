import { Router } from "express";
import { createPlaylist, deletePlaylist, getPlaylistById, getUserPlaylists, removeVideoFromPlaylist, addVideoToPlaylist, updatePlaylist } from "../controllers/playlist.controllers.js";
import { verifyJWT } from "../middlewares/auth.middlewares.js";

const router = Router()

router.route("/create-playlist").post(verifyJWT, createPlaylist)

router.route("/user-playlists/:userId").get(verifyJWT, getUserPlaylists)

router.route("/playlistById/:playlistId").get(verifyJWT, getPlaylistById)

router.route("/add-video/:playlistId/:videoId").post(verifyJWT, addVideoToPlaylist)

router.route("/remove-video/:playlistId/:videoId").post(verifyJWT, removeVideoFromPlaylist)

router.route("/delete-playlist/:playlistId").delete(verifyJWT, deletePlaylist)

router.route("/:playlistId").patch(verifyJWT, updatePlaylist)

export default router