const CommunityPost = require('../models/CommunityPost');

exports.createPost = async (req, res) => {
  try {
    const { content, tags, location, isEmergency = false } = req.body;

    const post = new CommunityPost({
      userId: req.user._id,
      content,
      tags,
      location,
      isEmergency,
    });

    await post.save();

    // Log activity
    try {
      const ActivityLog = require('../models/ActivityLog');
      await ActivityLog.create({
        user: req.user._id,
        action: 'User created a community post',
        details: { postId: post._id, isEmergency }
      });
    } catch (logErr) {
      console.warn('Failed to create activity log:', logErr.message);
    }

    res.status(201).json({
      message: 'Post created successfully',
      post,
    });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getPosts = async (req, res) => {
  try {
    const { tag, limit = 20 } = req.query;

    const filter = {};
    if (tag) {
      filter.tags = tag;
    }

      const posts = await CommunityPost.find(filter)
      .populate('userId', 'name userId avatar')
      .populate('likes', 'name')
            .populate('comments.userId', 'name avatar')
              .populate('comments.replies.userId', 'name avatar')
        .sort({ createdAt: -1 })
        .limit(parseInt(limit));

    res.json(posts);
  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.likePost = async (req, res) => {
  try {
    const { postId } = req.params;

    const post = await CommunityPost.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const hasLiked = post.likes.includes(req.user._id);
    if (hasLiked) {
      post.likes = post.likes.filter(
        id => id.toString() !== req.user._id.toString()
      );
    } else {
      post.likes.push(req.user._id);
    }

    await post.save();

    res.json({
      message: hasLiked ? 'Post unliked' : 'Post liked',
      likesCount: post.likes.length,
    });
  } catch (error) {
    console.error('Like post error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.addComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const { content } = req.body;

    const post = await CommunityPost.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    post.comments.push({
      userId: req.user._id,
      content,
    });

    await post.save();

    const added = post.comments[post.comments.length - 1];

    // populate user info for response
    await added.populate('userId', 'name');

    res.status(201).json({
      message: 'Comment added successfully',
      comment: added,
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.addReply = async (req, res) => {
  try {
    const { postId, commentId } = req.params;
    const { content } = req.body;

    const post = await CommunityPost.findById(postId);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const comment = post.comments.id(commentId);
    if (!comment) return res.status(404).json({ message: 'Comment not found' });

    comment.replies.push({ userId: req.user._id, content });

    await post.save();

    const addedReply = comment.replies[comment.replies.length - 1];
    // populate reply user
    await addedReply.populate('userId', 'name');

    res.status(201).json({ message: 'Reply added', reply: addedReply });
  } catch (error) {
    console.error('Add reply error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};