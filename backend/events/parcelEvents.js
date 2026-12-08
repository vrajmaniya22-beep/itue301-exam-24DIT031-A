const EventEmitter = require('events');

class ParcelEvents extends EventEmitter {}

// Export a single shared instance across the backend process
module.exports = new ParcelEvents();
