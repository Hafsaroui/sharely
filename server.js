

// server.js
const express = require('express');
const cors = require('cors');
const app = express();
const port = 4000;

// Middleware to handle CORS and JSON parsing
app.use(cors());
app.use(express.json());

// In-memory storage for folders (In a real app, use a database)
let folders = [];

// POST: Create a new folder
app.post('/dashboard/folder', (req, res) => {
  const { folderName, priority } = req.body;
  if (!folderName || !priority) {
    return res.status(400).json({ message: 'Folder name and priority are required.' });
  }

  // Create the new folder
  const newFolder = { id: Date.now(), name: folderName, priority };
  folders.push(newFolder);

  // Send response with the newly created folder
  res.status(201).json(newFolder);
});

// GET: Fetch all folders
app.get('/dashboard', (req, res) => {
  res.status(200).json(folders);
});

// Start the server
app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
