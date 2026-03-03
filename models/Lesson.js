import mongoose from 'mongoose';

const lessonSchema = new mongoose.Schema(
  {
    section: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Section',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Lesson title is required'],
      trim: true,
    },
    order: {
      type: Number,
      required: true,
      default: 0,
    },
    youtubeVideoId: {
      type: String,
      required: [true, 'YouTube video ID is required'],
      trim: true,
    },
    duration: {
      type: Number,
      required: true,
      default: 0,
      comment: 'Duration in minutes',
    },
  },
  { timestamps: true }
);

export default mongoose.model('Lesson', lessonSchema);
