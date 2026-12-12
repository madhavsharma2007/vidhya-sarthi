const { handleAssistant, sendJson } = require('../server');

module.exports = async function handler(request, response) {
  if (request.method !== 'POST') {
    sendJson(response, 405, { error: 'Method not allowed.' });
    return;
  }
  await handleAssistant(request, response);
};
