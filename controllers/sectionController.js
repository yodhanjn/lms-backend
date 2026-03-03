import Section from '../models/Section.js';
import Course from '../models/Course.js';
import { catchAsync } from '../utils/catchAsync.js';

const canEditCourse = (user, instructorId) => {
  if (user.role === 'admin') return true;
  return user.role === 'instructor' && instructorId && instructorId.toString() === user._id.toString();
};

export const addSection = catchAsync(async (req, res) => {
  const { courseId } = req.params;
  const { title, order } = req.body;
  if (!title) {
    const err = new Error('Section title is required');
    err.statusCode = 400;
    throw err;
  }
  const course = await Course.findById(courseId);
  if (!course) {
    const err = new Error('Course not found');
    err.statusCode = 404;
    throw err;
  }
  const instructorId = course.instructor?._id || course.instructor;
  if (!canEditCourse(req.user, instructorId)) {
    const err = new Error('Access denied');
    err.statusCode = 403;
    throw err;
  }
  const section = await Section.create({
    course: courseId,
    title: title.trim(),
    order: order != null ? Number(order) : 0,
  });
  res.status(201).json({ success: true, section });
});
