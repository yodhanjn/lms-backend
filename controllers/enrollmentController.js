import Enrollment from '../models/Enrollment.js';
import Course from '../models/Course.js';
import { catchAsync } from '../utils/catchAsync.js';
import crypto from 'crypto';
import Razorpay from 'razorpay';

function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    const err = new Error(
      'Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on server.'
    );
    err.statusCode = 500;
    throw err;
  }
  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

export const enroll = catchAsync(async (req, res) => {
  const { courseId } = req.params;
  const userId = req.user._id;

  const course = await Course.findById(courseId);
  if (!course) {
    const err = new Error('Course not found');
    err.statusCode = 404;
    throw err;
  }

  const existing = await Enrollment.findOne({ user: userId, course: courseId });
  if (existing) {
    return res.status(200).json({
      success: true,
      message: 'Already enrolled',
      enrollment: existing,
    });
  }

  const enrollmentFee = Number(process.env.ENROLLMENT_FEE) || 999;

  const enrollment = await Enrollment.create({
    user: userId,
    course: courseId,
    amountPaid: enrollmentFee,
    currency: 'INR',
  });

  res.status(201).json({
    success: true,
    message: 'Enrolled successfully',
    enrollment,
  });
});

export const getMyEnrollments = catchAsync(async (req, res) => {
  const list = await Enrollment.find({ user: req.user._id })
    .select('course')
    .lean();
  const courseIds = list.map((e) => e.course.toString());
  res.json({ success: true, courseIds });
});

export const getMyEnrollmentsWithDetails = catchAsync(async (req, res) => {
  const userId = req.user._id;
  const list = await Enrollment.find({ user: userId })
    .populate({
      path: 'course',
      populate: { path: 'instructor', select: 'name email' },
    })
    .populate('lastWatchedLesson', 'title order youtubeVideoId duration')
    .sort({ enrolledAt: -1 })
    .lean();
  const enrollments = list.filter((e) => e.course != null && typeof e.course === 'object');
  res.json({ success: true, enrollments });
});

export const getMyEnrollment = catchAsync(async (req, res) => {
  const { courseId } = req.params;
  const enrollment = await Enrollment.findOne({
    user: req.user._id,
    course: courseId,
  })
    .populate('lastWatchedLesson')
    .lean();
  if (!enrollment) {
    const err = new Error('Not enrolled in this course');
    err.statusCode = 404;
    throw err;
  }
  res.json({ success: true, enrollment });
});

export const createEnrollmentOrder = catchAsync(async (req, res) => {
  const { courseId } = req.params;
  const userId = req.user._id;

  const course = await Course.findById(courseId).lean();
  if (!course) {
    const err = new Error('Course not found');
    err.statusCode = 404;
    throw err;
  }

  const existing = await Enrollment.findOne({ user: userId, course: courseId }).lean();
  if (existing) {
    return res.status(200).json({
      success: true,
      alreadyEnrolled: true,
      message: 'Already enrolled',
    });
  }

  const enrollmentFee = Number(process.env.ENROLLMENT_FEE) || 999;
  const amount = Math.max(1, Math.round(enrollmentFee * 100));
  const razorpay = getRazorpayClient();
  const order = await razorpay.orders.create({
    amount,
    currency: 'INR',
    receipt: `course_${courseId}_${Date.now()}`.slice(0, 40),
    notes: {
      courseId: String(courseId),
      userId: String(userId),
    },
  });

  res.json({
    success: true,
    alreadyEnrolled: false,
    key: process.env.RAZORPAY_KEY_ID,
    order,
    amount: order.amount,
    currency: order.currency,
    course: { _id: course._id, title: course.title },
  });
});

export const verifyEnrollmentPayment = catchAsync(async (req, res) => {
  const { courseId } = req.params;
  const userId = req.user._id;
  const {
    razorpay_order_id: razorpayOrderId,
    razorpay_payment_id: razorpayPaymentId,
    razorpay_signature: razorpaySignature,
  } = req.body || {};

  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    const err = new Error('Missing payment verification fields');
    err.statusCode = 400;
    throw err;
  }

  const course = await Course.findById(courseId).lean();
  if (!course) {
    const err = new Error('Course not found');
    err.statusCode = 404;
    throw err;
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    const err = new Error('Razorpay key secret is not configured on server');
    err.statusCode = 500;
    throw err;
  }

  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  if (expectedSignature !== razorpaySignature) {
    const err = new Error('Payment signature verification failed');
    err.statusCode = 400;
    throw err;
  }

  const existing = await Enrollment.findOne({ user: userId, course: courseId });
  if (existing) {
    return res.status(200).json({
      success: true,
      message: 'Already enrolled',
      enrollment: existing,
    });
  }

  const enrollmentFee = Number(process.env.ENROLLMENT_FEE) || 999;
  const enrollment = await Enrollment.create({
    user: userId,
    course: courseId,
    amountPaid: enrollmentFee,
    currency: 'INR',
    paymentProvider: 'razorpay',
    paymentOrderId: razorpayOrderId,
    paymentId: razorpayPaymentId,
  });

  res.status(201).json({
    success: true,
    message: 'Payment verified and enrollment successful',
    enrollment,
  });
});
