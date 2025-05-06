const mongoose = require('mongoose');
const { encrypt, decrypt } = require('../utils/encryption');

const folderSchema = new mongoose.Schema({
  name: {
    type: String,
    set: encrypt,  // Chiffre à l'enregistrement
    get: decrypt   // Déchiffre à la lecture
  },
  priority: { type: String },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, {
  toJSON: { getters: true },
  toObject: { getters: true }
});

module.exports = mongoose.model('Folder', folderSchema);
