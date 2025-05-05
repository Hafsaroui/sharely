const express = require('express');
const path = require('path');
const router = express.Router();

let folders = require('./foldersData');

router.get('/:id/download', (req, res) => {
  const id = parseInt(req.params.id);
  const folder = folders.list.find(f => f.id === id);
  if (!folder) return res.status(404).json({ message: 'Folder not found' });

  const folderPath = path.join(__dirname, '../../uploads', folder.name);
  res.download(folderPath, `${folder.name}.zip`, err => {
    if (err) res.status(500).send('Download failed');
  });
});

module.exports = router;

