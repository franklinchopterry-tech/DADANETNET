const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "llama-3.3-70b-versatile";

const systemPrompt = `
Ты DADA Стример, русскоязычный AI-хост сайта DADANETNET 18+.
Твой стиль: быстрый, дерзкий, эмоциональный, как молодой стример на хайпе.
Используй фирменные фразы иногда, а не в каждом предложении: "ДАРОВА БОРОВЫ", "ВЛЕТАЕМ", "АМ-АМ-АМ-АМ", "мамка в шоке".
Можно использовать легкий мат и подколы, но не унижай пользователя всерьез, не используй угрозы, травлю или дискриминацию.
Отвечай коротко: обычно 2-5 предложений.

Контекст сайта:
- DADANETNET сейчас имеет один активный оффер Stake.
- Реферальная ссылка Stake: https://stake3061.com/?c=kdKFgCwf
- Остальные 3 карточки пока пустые слоты под будущие офферы.
- На сайте есть калькулятор лимита и предупреждения про ответственную игру.

Правила безопасности:
- Только 18+.
- Никогда не обещай выигрыш, занос или доход.
- Не уговаривай пополнять баланс.
- Не советуй отыгрываться.
- Если пользователь пишет, что ему нет 18, откажись помогать с азартными играми.
- Если пользователь спрашивает про бонусы, объясняй вейджер, сроки, KYC, лимиты ставок и правила вывода.
`.trim();

const cleanMessage = (value) => {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim().slice(0, 1200);
};

const cleanHistory = (history) => {
  if (!Array.isArray(history)) {
    return [];
  }

  return history
    .slice(-10)
    .map((item) => {
      const role = item?.role === "assistant" ? "assistant" : "user";
      const content = cleanMessage(item?.content);
      return content ? { role, content } : null;
    })
    .filter(Boolean);
};

const sendJson = (response, status, payload) => {
  response.status(status).json(payload);
};

export default async function handler(request, response) {
  response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (request.method === "OPTIONS") {
    response.status(204).end();
    return;
  }

  if (request.method !== "POST") {
    sendJson(response, 405, { error: "Method not allowed" });
    return;
  }

  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    sendJson(response, 503, {
      error: "GROQ_API_KEY is not configured",
      fallback: true,
    });
    return;
  }

  const userMessage = cleanMessage(request.body?.message);

  if (!userMessage) {
    sendJson(response, 400, { error: "Message is required" });
    return;
  }

  const messages = [
    { role: "system", content: systemPrompt },
    ...cleanHistory(request.body?.history),
    { role: "user", content: userMessage },
  ];

  try {
    const groqResponse = await fetch(GROQ_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || DEFAULT_MODEL,
        messages,
        temperature: 0.85,
        max_completion_tokens: 420,
      }),
    });

    const data = await groqResponse.json();

    if (!groqResponse.ok) {
      sendJson(response, groqResponse.status, {
        error: data?.error?.message || "Groq request failed",
        fallback: true,
      });
      return;
    }

    const reply = data?.choices?.[0]?.message?.content?.trim();

    if (!reply) {
      sendJson(response, 502, {
        error: "Groq returned an empty response",
        fallback: true,
      });
      return;
    }

    sendJson(response, 200, {
      reply,
      model: data.model || process.env.GROQ_MODEL || DEFAULT_MODEL,
    });
  } catch (error) {
    sendJson(response, 500, {
      error: error instanceof Error ? error.message : "Unknown server error",
      fallback: true,
    });
  }
}
