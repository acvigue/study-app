// Vercel serverless function that proxies requests to the Anthropic API.
// The API key is held server-side in the ANTHROPIC_API_KEY environment variable
// (set in Vercel dashboard) and never exposed to the browser.

export default async function handler(req, res) {
  // CORS for safety (same-origin only on Vercel by default, but allow explicit)
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error:
        "Server is not configured. ANTHROPIC_API_KEY is missing. Set it in your Vercel project settings under Environment Variables.",
    });
  }

  try {
    const body = req.body;
    if (!body || !body.messages) {
      return res.status(400).json({ error: "Invalid request body. Expected { model, max_tokens, messages }." });
    }

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: body.model || "claude-sonnet-4-5",
        max_tokens: body.max_tokens || 1000,
        messages: body.messages,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Anthropic API error:", data);
      return res.status(response.status).json({
        error: data.error?.message || "Upstream API error",
        details: data,
      });
    }

    return res.status(200).json(data);
  } catch (e) {
    console.error("Proxy error:", e);
    return res.status(500).json({ error: e.message || "Unknown error" });
  }
}
