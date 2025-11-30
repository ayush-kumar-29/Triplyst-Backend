const sanitizeTravelPlanObject = (travelPlan) => {
  const { createdAt, updatedAt, __v, ...sanitizedTravelPlan } = travelPlan.toObject();
  return sanitizedTravelPlan;
};

module.exports = { sanitizeTravelPlanObject };
