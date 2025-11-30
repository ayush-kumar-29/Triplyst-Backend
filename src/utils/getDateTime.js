const getCurrentDateTime = () => {
  return new Date().toISOString().slice(0, 19).replace(':', '-').replace(':', '-');
};
const getCurrentDate = () => {
  return new Date().toISOString().split('T')[0];
};

module.exports = {getCurrentDateTime, getCurrentDate};
