import express from 'express';
import {
  enroll,
  getMyEnrollment,
  getMyEnrollments,
  getMyEnrollmentsWithDetails,
  createEnrollmentOrder,
  verifyEnrollmentPayment,
} from '../controllers/enrollmentController.js';
import { protect } from '../middleware/auth.js';
import { catchAsync } from '../utils/catchAsync.js';

const router = express.Router();

router.get('/enrollments/my-enrollments', protect, catchAsync(getMyEnrollments));
router.get('/enrollments/my-learning', protect, catchAsync(getMyEnrollmentsWithDetails));
router.post('/courses/:courseId/enroll', protect, catchAsync(enroll));
router.post('/courses/:courseId/payment/order', protect, catchAsync(createEnrollmentOrder));
router.post('/courses/:courseId/payment/verify', protect, catchAsync(verifyEnrollmentPayment));
router.get('/courses/:courseId/enrollment', protect, catchAsync(getMyEnrollment));

export default router;
