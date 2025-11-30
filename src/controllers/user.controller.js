const logger = require("../utils/logger");
const User = require("../models/user.model");
const FriendRequest = require("../models/friend-request.model");
const TravelPlanInvite = require("../models/travel-plan-invite.model.js");
const TravelPlan = require("../models/travel-plan.model.js");
const sanitizeUserObject = require("../utils/sanitizeUserObject");
const { getHashedPassword } = require("../utils/authenticationUtils.js");
const { createResponse } = require("./../utils/createResponse.js");
const { generateAccessToken, generateRefreshToken } = require("../utils/authenticationUtils.js");

const userQueryResponseFilter = { password: 0, friendList: 0, __v: 0, createdAt: 0, updatedAt: 0 };

const getUserDetails = async (req, res) => {
  const userId = req.params?.userId;
  const userIdToSearch = userId === "me" ? req.loggedInUser.userId : userId;
  logger.info("Finding user details with user id: " + userIdToSearch);
  try {
    const users = await User.findById(userIdToSearch, userQueryResponseFilter);
    if (!users) {
      logger.info("User details not found.");
      createResponse(res, 404, false, "User details not found.");
    } else {
      logger.info("User details found.");
      createResponse(res, 200, true, "User details fetched successfully.", users);
    }
  } catch (err) {
    logger.error("User not found: " + err.message);
    createResponse(res, 500, false, "User not found.");
  }
};

const addNewUser = async (req, res) => {
  const payload = req.body;
  try {
    logger.info("Checking if the user already exists.");
    const user = await User.find({
      $or: [{ userName: { $eq: payload?.userName } }, { emailId: { $eq: payload?.emailId } }],
    });
    if (user.length > 0) {
      logger.info("User already exists.");
      createResponse(res, 409, false, "User already exists.");
      return;
    }
    logger.info("Creating a new user: " + JSON.stringify(payload));
    const hashedPassword = await getHashedPassword(payload.password);
    const newUser = new User({
      firstName: payload.firstName,
      lastName: payload.lastName,
      emailId: payload?.emailId,
      userName: payload?.userName,
      password: hashedPassword,
    });
    await newUser.save();
    const accessToken = generateAccessToken(newUser.userName, newUser._id);
    const refreshToken = generateRefreshToken(newUser._id, newUser.tokenVersion);

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      path: "/",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    logger.info("User created successfully.");
    createResponse(res, 201, true, "User created successfully.", {
      ...sanitizeUserObject(newUser),
      accessToken,
    });
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Cannot create new user.");
  }
};

const updateUserDetails = async (req, res) => {
  try {
    logger.info("Updating fields: " + JSON.stringify(req.body));
    const currentUserId = req.loggedInUser.userId;
    const currentUser = await User.findById(currentUserId);
    Object.keys(req.body).forEach((key) => (currentUser[key] = req.body[key]));
    const newDetails = await currentUser.save();
    logger.info("New user details: " + JSON.stringify(newDetails));
    createResponse(res, 200, true, "User details updated.", sanitizeUserObject(newDetails));
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Cannot update user details.");
  }
};

const searchUsers = async (req, res) => {
  const searchString = req.query?.searchString;
  try {
    logger.info("Searching users with search string: " + searchString);
    const users = await User.find(
      {
        $or: [
          { firstName: { $regex: `^${searchString}`, $options: "i" } },
          { lastName: { $regex: `^${searchString}`, $options: "i" } },
          { userName: { $regex: `^${searchString}`, $options: "i" } },
        ],
      },
      userQueryResponseFilter
    );

    if (!users || users.length === 0) {
      logger.info("User details not found.");
      createResponse(res, 404, false, "User details not found.");
    } else {
      logger.info("User details found.");
      createResponse(res, 200, true, "User details fetched successfully.", users);
    }
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Error searching users.");
  }
};

const sendFriendRequest = async (req, res) => {
  const friendUserId = req.params?.friendId;
  const currentUserId = req.loggedInUser.userId;
  logger.info("Sending friend request to user with user id: " + friendUserId);
  try {
    const user = await User.findById(friendUserId);
    if (user) {
      logger.info("Found a user with user id: " + friendUserId);

      const existingRequest = await FriendRequest.find({
        $and: [
          { sender: { $eq: currentUserId } },
          { receiver: { $eq: friendUserId } },
          { status: { $eq: "pending" } },
        ],
      });

      if (existingRequest.length > 0) {
        logger.info("Existing friend request found");
        createResponse(res, 400, false, "Request already sent.");
      } else {
        const friendRequest = new FriendRequest({
          sender: currentUserId,
          receiver: friendUserId,
        });
        await friendRequest.save();
        logger.info("Request sent successfully.");
        createResponse(res, 201, true, "Request sent.");
      }
    } else {
      logger.info("User details not found.");
      createResponse(res, 404, false, "User details not found.");
    }
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Cannot send friend request.");
  }
};

const getAllFriends = async (req, res) => {
  const userId = req.loggedInUser.userId;
  logger.info("Fetching friends of user with user id: " + userId);
  try {
    const friendList = await User.findById(userId, {
      friendList: 1,
      _id: 0,
    }).populate("friendList", "_id firstName lastName userName");

    logger.info("Friend list fetched.");
    createResponse(res, 200, true, "Friend list fetched successfully.", friendList);
  } catch (err) {
    logger.info("Friend list not found.");
    logger.error("Friend list not found: " + err.message);
    createResponse(res, 500, false, "Friend list not found.");
  }
};

const removeFriend = async (req, res) => {
  const userId = req.loggedInUser.userId;
  const friendId = req.params?.friendId;

  try {
    logger.info("Searching for user : " + friendId);

    const userFriendRelation = await User.find({
      $and: [{ _id: { $eq: userId } }, { friendList: friendId }],
    });
    if (userFriendRelation.length > 0) {
      await User.updateOne({ _id: userId }, { $pull: { friendList: friendId } });

      await User.updateOne({ _id: friendId }, { $pull: { friendList: userId } });

      createResponse(res, 200, true, "Friend removed.");
    } else {
      logger.info("Friend not found.");
      createResponse(res, 404, false, "Friend not found.");
    }
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Cannot find remove friend.");
  }
};

const getFriendRequests = async (req, res) => {
  const currentUserId = req.loggedInUser.userId;
  logger.info("Searching for friend requests received by the user: " + currentUserId);
  try {
    const friendRequests = await FriendRequest.find(
      {
        $and: [{ receiver: { $eq: currentUserId } }, { status: { $eq: "pending" } }],
      },
      { sender: 1, status: 1 }
    ).populate("sender", "_id firstName lastName userName");

    logger.info("Friend requests fetched.");

    createResponse(res, 200, true, "Friend requests fetched.", friendRequests);
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Cannot find friend requests");
  }
};

const acceptFriendRequest = async (req, res) => {
  const friendRequestId = req.params?.requestId;
  const receiverId = req.loggedInUser.userId;

  try {
    logger.info("Searching for friend requests : " + friendRequestId);
    const friendRequest = await FriendRequest.findById(friendRequestId);
    if (friendRequest) {
      await FriendRequest.updateOne({ _id: friendRequestId }, { $set: { status: "accepted" } });

      const senderId = friendRequest.sender;

      await User.updateOne({ _id: receiverId }, { $addToSet: { friendList: senderId } });

      await User.updateOne({ _id: senderId }, { $addToSet: { friendList: receiverId } });

      createResponse(res, 200, true, "Friend request accepted.");
    } else {
      logger.info("Friend request not found.");
      createResponse(res, 404, false, "Friend request not found.");
    }
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Cannot find friend request");
  }
};

const declineFriendRequest = async (req, res) => {
  const friendRequestId = req.params?.requestId;

  try {
    logger.info("Searching for friend requests : " + friendRequestId);
    const friendRequest = await FriendRequest.findById(friendRequestId);
    if (friendRequest) {
      await FriendRequest.updateOne({ _id: friendRequestId }, { $set: { status: "rejected" } });
      createResponse(res, 200, true, "Friend request declined.");
    } else {
      logger.info("Friend request not found.");
      createResponse(res, 404, false, "Friend request not found.");
    }
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Cannot find friend request");
  }
};

const getTravelPlanInvites = async (req, res) => {
  const currentUserId = req.loggedInUser.userId;
  logger.info("Searching for travel plan invites received by the user: " + currentUserId);
  try {
    const travelPlanInvites = await TravelPlanInvite.find(
      {
        $and: [{ receiver: { $eq: currentUserId } }, { status: { $eq: "pending" } }],
      },
      { sender: 1, status: 1, travelPlan: 1 }
    )
      .populate("sender", "_id firstName lastName userName")
      .populate("travelPlan", "_id planName");

    logger.info("Travel plan invites fetched.");

    createResponse(res, 200, true, "Travel plan invites fetched.", travelPlanInvites);
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Cannot find travel plan invites.");
  }
};

const acceptTravelPlanInvite = async (req, res) => {
  const travelPlanInviteId = req.params?.inviteId;
  const receiverId = req.loggedInUser.userId;

  try {
    logger.info("Searching for travel plan invite : " + travelPlanInviteId);
    const travelPlanInvite = await TravelPlanInvite.findById(travelPlanInviteId);
    if (travelPlanInvite) {
      await TravelPlanInvite.updateOne(
        { _id: travelPlanInviteId },
        { $set: { status: "accepted" } }
      );

      const travelPlanId = travelPlanInvite.travelPlan;

      await TravelPlan.updateOne(
        { _id: travelPlanId },
        { $addToSet: { travellers: { userId: receiverId, role: "traveller" } } }
      );

      const io = req.app.get("io");
      io.to(`plan:${travelPlanId}`).emit("planUpdated", {
        travelPlanId,
        updatedAt: Date.now(),
      });

      createResponse(res, 200, true, "Travel plan invite accepted.");
    } else {
      logger.info("Travel plan invite not found.");
      createResponse(res, 404, false, "Travel plan invite not found.");
    }
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Cannot find travel plan invite.");
  }
};

const declineTravelPlanInvite = async (req, res) => {
  const travelPlanInviteId = req.params?.inviteId;

  try {
    logger.info("Searching for travel plan invite : " + travelPlanInviteId);
    const travelPlanInvite = await TravelPlanInvite.findById(travelPlanInviteId);
    if (travelPlanInvite) {
      await TravelPlanInvite.updateOne(
        { _id: travelPlanInviteId },
        { $set: { status: "rejected" } }
      );

      createResponse(res, 200, true, "Travel plan invite rejected.");
    } else {
      logger.info("Travel plan invite not found.");
      createResponse(res, 404, false, "Travel plan invite not found.");
    }
  } catch (err) {
    logger.error(err.message);
    createResponse(res, 500, false, "Cannot find travel plan invite.");
  }
};

module.exports = {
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
};
