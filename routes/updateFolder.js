const express = require('express');
const router = express.Router();

let folders = require('./foldersData');

router.put('/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const { name, priority } = req.body;
  const folder = folders.list.find(f => f.id === id);
  if (!folder) return res.status(404).json({ message: 'Folder not found' });

  folder.name = name;
  folder.priority = priority;
  res.json(folder);
});

module.exports = router;
