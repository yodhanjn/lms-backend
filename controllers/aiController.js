import { catchAsync } from '../utils/catchAsync.js';

const HF_API_URL = 'https://router.huggingface.co/v1/chat/completions';
const DEFAULT_MODEL = process.env.HF_MODEL || 'Qwen/Qwen3.5-9B:together';
const MAX_USER_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_ITEMS = 10;

function normalizeContent(content) {
  if (!content) return '';
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part.text === 'string') return part.text;
        if (part && typeof part.content === 'string') return part.content;
        if (part && typeof part.reasoning === 'string') return part.reasoning;
        if (part && typeof part.reasoning_content === 'string') return part.reasoning_content;
        if (part && typeof part.output_text === 'string') return part.output_text;
        if (part && typeof part === 'object') {
          const fallback = Object.values(part).find((value) => typeof value === 'string');
          if (typeof fallback === 'string') return fallback;
        }
        return '';
      })
      .join('\n')
      .trim();
  }
  if (typeof content === 'object') {
    if (typeof content.text === 'string') return content.text.trim();
    if (typeof content.content === 'string') return content.content.trim();
    if (typeof content.reasoning_content === 'string') return content.reasoning_content.trim();
  }
  return '';
}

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
    ...safeHistory.map((m) => ({
      role: m.role,
      content: [{ type: 'text', text: m.content }],
    })),
    { role: 'user', content: [{ type: 'text', text: trimmedMessage }] },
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
        max_tokens: 700,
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

    const answer =
      normalizeContent(data?.choices?.[0]?.message?.content) ||
      normalizeContent(data?.choices?.[0]?.text) ||
      normalizeContent(data?.choices?.[0]?.delta?.content) ||
      normalizeContent(data?.choices?.[0]?.message?.reasoning_content) ||
      normalizeContent(data?.message?.content) ||
      normalizeContent(data?.output_text);
    if (!answer) {
      const diagnostic =
        data?.choices?.[0]?.finish_reason ||
        data?.id ||
        'empty provider payload';
      const err = new Error(`AI returned an empty response (${diagnostic})`);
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
