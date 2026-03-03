import Enrollment from '../models/Enrollment.js';
import Course from '../models/Course.js';
import { catchAsync } from '../utils/catchAsync.js';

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
