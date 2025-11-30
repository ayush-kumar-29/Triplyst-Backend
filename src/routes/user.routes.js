const express = require("express");
const router = express.Router();
const {
  getUserDetails,
  addNewUser,
  updateUserDetails,
  searchUsers,
  sendFriendRequest,
  getAllFriends,
  removeFriend,
  getFriendRequests,
  acceptFriendRequest,
  declineFriendRequest,
  getTravelPlanInvites,
  acceptTravelPlanInvite,
  declineTravelPlanInvite,
} = require("../controllers/user.controller");
const authenticateRequest = require("./../middlewares/auth");

router.get("/search", authenticateRequest, searchUsers);

router.get("/friend-requests", authenticateRequest, getFriendRequests);

router.get("/travel-plan-invites", authenticateRequest, getTravelPlanInvites);

router.get("/friends", authenticateRequest, getAllFriends);

router.get("/:userId", authenticateRequest, getUserDetails);

router.post("/signup", addNewUser);

router.patch("/", authenticateRequest, updateUserDetails);

router.post("/friends/:friendId", authenticateRequest, sendFriendRequest);

router.patch("/friends/:friendId/remove", authenticateRequest, removeFriend);

router.patch("/friend-requests/:requestId/accept", authenticateRequest, acceptFriendRequest);

router.patch("/friend-requests/:requestId/decline", authenticateRequest, declineFriendRequest);

router.patch("/travel-plan-invites/:inviteId/accept", authenticateRequest, acceptTravelPlanInvite);

router.patch("/travel-plan-invites/:inviteId/decline", authenticateRequest, declineTravelPlanInvite);

module.exports = router;
