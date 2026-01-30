const express = require('express');
const path = require('path');
const app = express();

const PORT = process.env.PORT || 8080;
const STATIC_DIR = path.join(__dirname, 'enterprise.airtel.africa');

// Rewrite API endpoints to JSON files
app.use('/portal-bff/v1/central/configurations/register', (req, res) => {
  res.sendFile(path.join(STATIC_DIR, 'portal-bff/v1/central/configurations/register.json'));
});

// Serve static files
app.use(express.static(STATIC_DIR));

// SPA fallback - serve index.html for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(STATIC_DIR, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
