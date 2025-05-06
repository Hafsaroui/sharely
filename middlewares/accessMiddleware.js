const Folder = require('../models/folderModel');

module.exports = async function (req, res, next) {
  try {
    const folder = await Folder.findById(req.params.id);
    if (!folder) return res.status(404).json({ message: 'Folder not found' });

    const userId = req.user.id;
    const isOwner = folder.owner.toString() === userId;
    const isShared = folder.sharedWith.includes(userId);
    const isPublic = folder.priority === 'public';

    if (isOwner || isShared || isPublic) {
      req.folder = folder;
      return next();
    }

    return res.status(403).json({ message: 'Access denied' });
  } catch (err) {
    return res.status(500).json({ message: 'Server error' });
  }
};

