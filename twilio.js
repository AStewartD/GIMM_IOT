const twilio = require('twilio');

const client = process.env.TWILIO_ACCOUNT_SID
  ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null;
const COOLDOWN_MS = 10 * 60 * 1000;   // at most one text every 10 minutes
let lastSent = 0;

exports.notifyDetection = async (reading) => {
  if (!client || Date.now() - lastSent < COOLDOWN_MS) return;
  lastSent = Date.now();
  await client.messages.create({
    from: process.env.TWILIO_FROM,
    to: process.env.TWILIO_TO,
    body: `Trail watch: something is on the trail, ${reading.distance_cm} cm from the sensor.`,
  });
};
