const createResponse = (responseObject, httpStatus, successFlag, message, responseData) => {
  let response = {};
  if(successFlag){
    response.success = successFlag;
  }
  if(message){
    response.message = message;
  }
  if(responseData){
    response.data = responseData;
  }
  responseObject.status(httpStatus).json(response);
};

module.exports = {createResponse};