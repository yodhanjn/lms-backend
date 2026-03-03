import express from 'express';
import { enroll, getMyEnrollment, getMyEnrollments, getMyEnrollmentsWithDetails } from '../controllers/enrollmentController.js';
import { protect } from '../middleware/auth.js';
import { catchAsync } from '../utils/catchAsync.js';

const router = express.Router();

router.get('/enrollments/my-enrollments', protect, catchAsync(getMyEnrollments));
router.get('/enrollments/my-learning', protect, catchAsync(getMyEnrollmentsWithDetails));
router.post('/courses/:courseId/enroll', protect, catchAsync(enroll));
router.get('/courses/:courseId/enrollment', protect, catchAsync(getMyEnrollment));

export default router;
