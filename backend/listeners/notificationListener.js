const parcelEvents = require('../events/parcelEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    console.log(
      `[NOTIFY] start | ${new Date().toISOString()} | Sending SMS/email alert for ${trackingId} -> ${destinationCity} (${email})`
    );
    await delay(2000);
    console.log(
      `[NOTIFY] done  | ${new Date().toISOString()} | Notification delivered for ${trackingId}`
    );
  } catch (err) {
    console.error(
      `[NOTIFY] error | ${new Date().toISOString()} | Failed notification for ${trackingId}:`,
      err.message
    );
  }
});
