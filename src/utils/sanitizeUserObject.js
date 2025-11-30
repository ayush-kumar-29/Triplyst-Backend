const sanitizeUserObject = (user) => {
  if(Array.isArray(user)){
    const { password, friendList, __v, createdAt, updatedAt, emailId, tokenVersion, ...sanitizedUser } = user[0].toObject();
    return sanitizedUser;  
  } else {
    const { password, friendList, __v, createdAt, updatedAt, emailId, tokenVersion, ...sanitizedUser } = user.toObject();
    return sanitizedUser;
  }
};

module.exports = sanitizeUserObject;