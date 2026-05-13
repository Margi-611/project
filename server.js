const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;
const dataDir = path.join(__dirname, 'data');
const imageDir = path.join(dataDir, 'images');
const dataFile = path.join(dataDir, 'faces.json');

if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(imageDir)) fs.mkdirSync(imageDir, { recursive: true });

let faces = [];
if (fs.existsSync(dataFile)) {
  try {
    faces = JSON.parse(fs.readFileSync(dataFile, 'utf8')) || [];
  } catch (error) {
    console.error('Failed to load saved faces:', error);
    faces = [];
  }
}

app.use(express.json({ limit: '20mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/data/images', express.static(imageDir));

app.get('/api/faces', (req, res) => {
  res.json(faces.map(({ id, name, descriptor, imagePath }) => ({ id, name, descriptor, imagePath })));
});

app.post('/api/register', (req, res) => {
  const { name, descriptor, imageData } = req.body;
  if (!name || !descriptor || !Array.isArray(descriptor) || descriptor.length === 0) {
    return res.status(400).json({ error: 'Name and face descriptor are required' });
  }

  const id = `${Date.now()}-${name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}`;
  let imagePath = null;

  if (imageData && typeof imageData === 'string') {
    const matches = imageData.match(/^data:image\/(png|jpeg);base64,(.+)$/);
    if (matches) {
      const extension = matches[1] === 'jpeg' ? 'jpg' : matches[1];
      const base64Data = matches[2];
      const filename = `${id}.${extension}`;
      const filePath = path.join(imageDir, filename);
      fs.writeFileSync(filePath, Buffer.from(base64Data, 'base64'));
      imagePath = `/data/images/${filename}`;
    }
  }

  const newFace = { id, name, descriptor, imagePath };
  faces.push(newFace);
  fs.writeFileSync(dataFile, JSON.stringify(faces, null, 2), 'utf8');

  res.json({ success: true, face: newFace });
});

const server = app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    const fallbackPort = port === 3000 ? 3001 : port + 1;
    console.warn(`Port ${port} is already in use. Trying fallback port ${fallbackPort}...`);
    app.listen(fallbackPort, () => {
      console.log(`Server listening on http://localhost:${fallbackPort}`);
    });
  } else {
    console.error('Server error:', error);
    process.exit(1);
  }
});
