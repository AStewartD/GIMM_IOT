const db = require('../db');

exports.insert = async ({ time_of_day, distance_cm, light_level, temp, humidity, is_detected }) => {
  const [result] = await db.query(
    'INSERT INTO reading (time_of_day, distance_cm, light_level, temp, humidity, is_detected, recorded_at) VALUES (?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())',
    [time_of_day, distance_cm, light_level, temp, humidity, is_detected]
  );
  return result.insertId;
};

exports.summary = async () => {
  const [by_time] = await db.query(
    `SELECT time_of_day, COUNT(*) AS readings, SUM(is_detected) AS detections
     FROM reading GROUP BY time_of_day
     ORDER BY FIELD(time_of_day, 'morning', 'afternoon', 'evening', 'night')`
  );
  const [[last]] = await db.query('SELECT MAX(recorded_at) AS last_detection_at FROM reading WHERE is_detected = 1');
  return { by_time, last_detection_at: last.last_detection_at };
};

exports.recent = async (timeOfDay, limit) => {
  const [rows] = await db.query(
    'SELECT recorded_at, distance_cm, light_level, temp, humidity, is_detected FROM reading WHERE time_of_day = ? ORDER BY id DESC LIMIT ?',
    [timeOfDay, limit]
  );
  return rows.reverse();
};