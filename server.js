require('dotenv').config();
const express = require('express');
const path = require('path');
const reading = require('./models/reading');
const { notifyDetection } = require('./twilio');

const app = express();
app.use(express.json());

// 1) Dashboard page
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.use(express.static(path.join(__dirname, 'public')));

// 2) Arduino -> database
app.post('/api/readings', async (req, res) => {
  if (req.get('x-api-key') !== process.env.DEVICE_API_KEY) return res.status(401).json({ error: 'bad api key' });
  const { scenario_id, distance_cm, light_level, is_detected } = req.body;
  const valid = [scenario_id, distance_cm, light_level].every(Number.isFinite) && [0, 1].includes(is_detected);
  if (!valid) return res.status(400).json({ error: 'invalid reading' });
  try {
    const id = await reading.insert({ scenario_id, distance_cm, light_level, is_detected });
    if (is_detected) notifyDetection({ distance_cm }).catch(console.error);
    res.status(201).json({ id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'database error' });
  }
});

// 3) Static charts: totals per time of day
app.get('/api/summary', async (req, res) => {
  try { res.json(await reading.summary()); }
  catch (err) { console.error(err); res.status(500).json({ error: 'database error' }); }
});

// 4) Dynamic chart: latest readings for the time of day the visitor picks
app.get('/api/readings', async (req, res) => {
  const scenarioId = parseInt(req.query.scenario_id, 10);
  const limit = Math.min(parseInt(req.query.limit, 10) || 100, 500);
  if (!scenarioId) return res.status(400).json({ error: 'scenario_id required' });
  try { res.json(await reading.recent(scenarioId, limit)); }
  catch (err) { console.error(err); res.status(500).json({ error: 'database error' }); }
});

app.listen(process.env.PORT || 3000, () => console.log('Trail watch is running'));
