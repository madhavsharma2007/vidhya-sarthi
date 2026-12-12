const { getFirebaseConfig, sendJson } = require('../server');

module.exports = function handler(request, response) {
  if (request.method !== 'GET') {
    sendJson(response, 405, { error: 'Method not allowed.' });
    return;
  }
  sendJson(response, 200, getFirebaseConfig());
};
