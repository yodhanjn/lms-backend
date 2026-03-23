import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import routes from './routes/index.js';

const app = express();
const PORT = process.env.PORT || 5000;

connectDB();

// Allow frontend origin(s) in production (set FRONTEND_URL on Render; comma-separated for multiple)
const raw = process.env.FRONTEND_URL;
const corsOrigin = raw
  ? raw.split(',').map((s) => s.trim()).filter(Boolean)
  : true;
app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(express.json());

app.use('/api', routes);

app.use((err, req, res, next) => {
  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Internal server error',
  });
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
