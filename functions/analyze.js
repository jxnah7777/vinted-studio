export async function onRequestPost({ request, env }) {
  try {
    const { prompt, images } = await request.json();
    if (!prompt || !Array.isArray(images) || images.length < 1 || images.length > 14) {
      return new Response("bad request", { status: 400 });
    }
    const model = env.GEMINI_MODEL || "gemini-2.5-flash";
    const parts = images.map((data) => ({ inline_data: { mime_type: "image/jpeg", data } }));
    parts.push({ text: String(prompt).slice(0, 4000) });
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseMimeType: "application/json" },
        }),
      }
    );
    const j = await r.json();
    if (!r.ok) return new Response(JSON.stringify(j), { status: 502 });
    const text = ((j.candidates || [])[0]?.content?.parts || [])
      .map((p) => p.text || "").join("").replace(/```json|```/g, "").trim();
    return new Response(text, { headers: { "content-type": "application/json" } });
  } catch (e) {
    return new Response(String(e), { status: 500 });
  }
}
