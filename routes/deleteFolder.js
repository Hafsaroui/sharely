const express = require('express');
const router = express.Router();

let folders = require('./foldersData');

router.delete('/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const index = folders.list.findIndex(f => f.id === id);
  if (index === -1) return res.status(404).json({ message: 'Folder not found' });

  folders.list.splice(index, 1);
  res.status(204).send();
});

module.exports = router;
