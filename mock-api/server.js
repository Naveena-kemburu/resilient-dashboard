const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

// State management for each endpoint
const endpointStates = {
  realtime: { failing: false, crashed: false },
  sales: { failing: false, crashed: false },
  system: { failing: false, crashed: false }
};

// Helper to generate random values
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomFloat = (min, max) => Math.random() * (max - min) + min;

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy' });
});

// Data endpoints
app.get('/api/metrics/realtime', (req, res) => {
  const state = endpointStates.realtime;
  
  if (state.crashed) {
    return res.status(200).send('{"data":');
  }
  
  if (state.failing) {
    return res.status(500).json({ error: 'Internal Server Error' });
  }
  
  res.json({ users: randomInt(100, 1000) });
});

app.get('/api/metrics/sales', (req, res) => {
  const state = endpointStates.sales;
  
  if (state.crashed) {
    return res.status(200).send('{"data":');
  }
  
  if (state.failing) {
    return res.status(500).json({ error: 'Internal Server Error' });
  }
  
  res.json({
    totalSales: randomInt(10000, 100000),
    transactions: randomInt(50, 500)
  });
});

app.get('/api/metrics/system', (req, res) => {
  const state = endpointStates.system;
  
  if (state.crashed) {
    return res.status(200).send('{"data":');
  }
  
  if (state.failing) {
    return res.status(500).json({ error: 'Internal Server Error' });
  }
  
  res.json({
    cpuUsage: parseFloat(randomFloat(0, 1).toFixed(2)),
    memoryUsage: parseFloat(randomFloat(0, 1).toFixed(2))
  });
});

// Control endpoints
app.post('/api/control/fail/:source', (req, res) => {
  const { source } = req.params;
  
  if (endpointStates[source]) {
    endpointStates[source].failing = true;
    endpointStates[source].crashed = false;
    res.json({ message: `${source} endpoint set to fail` });
  } else {
    res.status(400).json({ error: 'Invalid source' });
  }
});

app.post('/api/control/recover/:source', (req, res) => {
  const { source } = req.params;
  
  if (endpointStates[source]) {
    endpointStates[source].failing = false;
    endpointStates[source].crashed = false;
    res.json({ message: `${source} endpoint recovered` });
  } else {
    res.status(400).json({ error: 'Invalid source' });
  }
});

app.post('/api/control/crash/:source', (req, res) => {
  const { source } = req.params;
  
  if (endpointStates[source]) {
    endpointStates[source].crashed = true;
    endpointStates[source].failing = false;
    res.json({ message: `${source} endpoint set to crash` });
  } else {
    res.status(400).json({ error: 'Invalid source' });
  }
});

app.listen(PORT, () => {
  console.log(`Mock API server running on port ${PORT}`);
});
