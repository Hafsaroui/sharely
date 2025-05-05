const express = require('express');
const router = express.Router();

let folders = require('./foldersData');

router.get('/', (req, res) => {
  res.json(folders.list);
});

module.exports = router;
