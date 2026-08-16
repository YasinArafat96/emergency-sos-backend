const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  createPost,
  getPosts,
  likePost,
  addComment,
  addReply,
} = require('../controllers/communityController');

router.post('/', protect, createPost);
router.get('/', protect, getPosts);
router.post('/:postId/like', protect, likePost);
router.post('/:postId/comments', protect, addComment);
router.post('/:postId/comments/:commentId/replies', protect, addReply);

module.exports = router;