const db = require('../db');

exports.insert = async ({ scenario_id, distance_cm, light_level, is_detected }) => {
  const [result] = await db.query(
    'INSERT INTO reading (scenario_id, distance_cm, light_level, is_detected) VALUES (?, ?, ?, ?)',
    [scenario_id, distance_cm, light_level, is_detected]
  );
  return result.insertId;
};

exports.summary = async () => {
  const [by_scenario] = await db.query(
    `SELECT s.id, s.name, COUNT(r.id) AS readings, COALESCE(SUM(r.is_detected), 0) AS detections
     FROM scenario s LEFT JOIN reading r ON r.scenario_id = s.id
     GROUP BY s.id, s.name ORDER BY s.id`
  );
  const [[last]] = await db.query('SELECT MAX(created_at) AS last_detection_at FROM reading WHERE is_detected = 1');
  return { by_scenario, last_detection_at: last.last_detection_at };
};

exports.recent = async (scenarioId, limit) => {
  const [rows] = await db.query(
    'SELECT created_at, distance_cm, light_level, is_detected FROM reading WHERE scenario_id = ? ORDER BY id DESC LIMIT ?',
    [scenarioId, limit]
  );
  return rows.reverse();
};
