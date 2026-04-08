#!/usr/bin/env node
// MACRO INTELLIGENCE — Local Proxy Server
// Forwards browser requests to Anthropic API (bypasses CORS)
// Usage: node server.js YOUR_API_KEY
// Then open: http://localhost:3000

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const API_KEY = process.argv[2] || '';

if (!API_KEY || !API_KEY.startsWith('sk-ant-')) {
  console.log('\n❌ ERROR: Provide your Anthropic API key as argument.');
  console.log('Usage: node server.js sk-ant-api03-...\n');
  process.exit(1);
}

console.log('\n✅ MACRO INTELLIGENCE SERVER STARTING...');
console.log(`📡 API Key: ${API_KEY.slice(0, 20)}...`);

const MIME = {
  '.html': 'text/html', '.js': 'application/javascript',
  '.css': 'text/css', '.json': 'application/json',
};

const server = http.createServer((req, res) => {
  // CORS headers for all responses
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key, anthropic-version');

  if (req.method === 'OPTIONS') {
    res.writeHead(204); res.end(); return;
  }

  // Proxy Anthropic API calls
  if (req.method === 'POST' && req.url === '/api/claude') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      const options = {
        hostname: 'api.anthropic.com',
        path: '/v1/messages',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': API_KEY,
          'anthropic-version': '2023-06-01',
          'Content-Length': Buffer.byteLength(body),
        }
      };
      const proxyReq = https.request(options, proxyRes => {
        res.writeHead(proxyRes.statusCode, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        proxyRes.pipe(res);
      });
      proxyReq.on('error', err => {
        res.writeHead(500); res.end(JSON.stringify({ error: { message: err.message } }));
      });
      proxyReq.write(body);
      proxyReq.end();
    });
    return;
  }

  // Serve static files
  let filePath = req.url === '/' ? '/index.html' : req.url;
  filePath = path.join(__dirname, filePath);
  const ext = path.extname(filePath);

  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'text/plain' });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`\n🚀 SERVER RUNNING → http://localhost:${PORT}`);
  console.log('📋 Open that URL in your browser');
  console.log('🔴 Press Ctrl+C to stop\n');
});
