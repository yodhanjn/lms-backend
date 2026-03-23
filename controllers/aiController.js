import { catchAsync } from '../utils/catchAsync.js';

const HF_API_URL = 'https://router.huggingface.co/v1/chat/completions';
const DEFAULT_MODEL = process.env.HF_MODEL || 'Qwen/Qwen3.5-9B:together';
const MAX_USER_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_ITEMS = 10;

export const chatWithAI = catchAsync(async (req, res) => {
  const token =
    process.env.HF_TOKEN ||
    process.env.HF_API_KEY ||
    process.env.HUGGINGFACE_API_KEY;
  if (!token) {
    const err = new Error(
      'Hugging Face token missing. Set HF_TOKEN (or HF_API_KEY / HUGGINGFACE_API_KEY) on server.'
    );
    err.statusCode = 500;
    throw err;
  }
  if (token.includes('your_actual_token_here')) {
    const err = new Error('HF_TOKEN is a placeholder. Paste your real Hugging Face token.');
    err.statusCode = 500;
    throw err;
  }

  const { message, history = [] } = req.body || {};
  if (!message || typeof message !== 'string') {
    const err = new Error('message is required');
    err.statusCode = 400;
    throw err;
  }

  const trimmedMessage = message.trim();
  if (!trimmedMessage) {
    const err = new Error('message cannot be empty');
    err.statusCode = 400;
    throw err;
  }

  if (trimmedMessage.length > MAX_USER_MESSAGE_LENGTH) {
    const err = new Error(`message is too long (max ${MAX_USER_MESSAGE_LENGTH} characters)`);
    err.statusCode = 400;
    throw err;
  }

  const safeHistory = Array.isArray(history)
    ? history
        .slice(-MAX_HISTORY_ITEMS)
        .filter(
          (item) =>
            item &&
            (item.role === 'user' || item.role === 'assistant') &&
            typeof item.content === 'string' &&
            item.content.trim()
        )
        .map((item) => ({
          role: item.role,
          content: item.content.slice(0, MAX_USER_MESSAGE_LENGTH),
        }))
    : [];

  const messages = [
    {
      role: 'system',
      content:
        'You are a helpful LMS assistant. Keep responses concise, practical, and student-friendly.',
    },
    ...safeHistory,
    { role: 'user', content: trimmedMessage },
  ];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const hfResponse = await fetch(HF_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        messages,
        max_tokens: 350,
        temperature: 0.6,
      }),
      signal: controller.signal,
    });

    const raw = await hfResponse.text();
    let data = null;
    try {
      data = raw ? JSON.parse(raw) : null;
    } catch {
      data = null;
    }

    if (!hfResponse.ok) {
      const providerMessage =
        data?.error?.message ||
        data?.error ||
        data?.message ||
        raw ||
        `AI provider request failed (status ${hfResponse.status})`;
      const err = new Error(providerMessage);
      err.statusCode = hfResponse.status;
      throw err;
    }

    const answer = data?.choices?.[0]?.message?.content;
    if (!answer) {
      const err = new Error('AI returned an empty response');
      err.statusCode = 502;
      throw err;
    }

    res.json({ success: true, reply: answer });
  } catch (error) {
    if (error.name === 'AbortError') {
      const err = new Error('AI request timed out, please try again.');
      err.statusCode = 504;
      throw err;
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
});
