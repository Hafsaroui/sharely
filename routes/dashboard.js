const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/authMiddleware');
const accessMiddleware = require('../middlewares/accessMiddleware');

// Lire un dossier avec vérification d'accès
router.get('/folder/:id', authMiddleware, accessMiddleware, (req, res) => {
  res.json(req.folder);
});

