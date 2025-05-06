const express = require('express');
const router = express.Router();

let folders = require('./foldersData');

router.post('/', (req, res) => {
  const { folderName, priority } = req.body;
  if (!folderName || !priority) {
    return res.status(400).json({ message: 'Name and priority required' });
  }

  const newFolder = { id: folders.nextId++, name: folderName, priority, files: [] };
  folders.list.push(newFolder);
  res.status(201).json(newFolder);
});

module.exports = router;
