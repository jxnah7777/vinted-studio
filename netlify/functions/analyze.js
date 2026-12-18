// Netlify Function: nimmt Fotos entgegen und fragt Claude. Der API-Key liegt nur hier (Umgebungsvariable), nie im Browser.
exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "POST only" };
  try {
    const { prompt, images } = JSON.parse(event.body || "{}");
    if (!prompt || !Array.isArray(images) || images.length < 1 || images.length > 14)
      return { statusCode: 400, body: "bad request" };
    const content = images.map((data) => ({
      type: "image",
      source: { type: "base64", media_type: "image/jpeg", data },
    }));
    content.push({ type: "text", text: String(prompt).slice(0, 4000) });
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-5-5",
        max_tokens: 2500,
        messages: [{ role: "user", content }],
      }),
    });
    const j = await r.json();
    if (!r.ok) return { statusCode: 502, body: JSON.stringify(j) };
    const text = (j.content || []).map((c) => c.text || "").join("").replace(/```json|```/g, "").trim();
    return { statusCode: 200, headers: { "content-type": "application/json" }, body: text };
  } catch (e) {
    return { statusCode: 500, body: String(e) };
  }
};
