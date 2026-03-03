import express from 'express';
import {
  markComplete,
  getCourseProgress,
  updateLastWatched,
} from '../controllers/progressController.js';
import { protect } from '../middleware/auth.js';
import { catchAsync } from '../utils/catchAsync.js';

const router = express.Router();

router.post('/complete', protect, catchAsync(markComplete));
router.get('/course/:courseId', protect, catchAsync(getCourseProgress));
router.patch('/last-watched', protect, catchAsync(updateLastWatched));

export default router;
