exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  };

  const reply = (statusCode, payload) => ({
    statusCode,
    headers,
    body: JSON.stringify(payload)
  });

  if (event.httpMethod !== "POST") {
    return reply(405, { error: "Use POST para consultar." });
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return reply(400, { error: "Corpo da solicitação inválido." });
  }

  const username = typeof body.username === "string" ? body.username.trim() : "";
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
    return reply(400, { error: "Username inválido. Use 3 a 20 letras, números ou sublinhado." });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const upstream = await fetch("https://auth.roblox.com/v1/usernames/validate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": "RobloxUsernameFinder/1.0"
      },
      body: JSON.stringify({
        username,
        birthday: "2000-01-01T00:00:00.000Z",
        context: "Signup"
      }),
      signal: controller.signal
    });

    const raw = await upstream.text();
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return reply(502, { error: "O serviço do Roblox retornou uma resposta que não é JSON." });
    }

    if (upstream.status === 429) {
      return reply(429, { error: "O Roblox limitou temporariamente as consultas. Aguarde antes de tentar novamente." });
    }

    if (!upstream.ok) {
      return reply(502, { error: `O Roblox respondeu com status ${upstream.status}. Tente novamente mais tarde.` });
    }

    if (!data || typeof data.code !== "number") {
      return reply(502, { error: "Resposta do Roblox sem código de validação reconhecido." });
    }

    return reply(200, {
      code: data.code,
      message: typeof data.message === "string" ? data.message : "",
      available: data.code === 0,
      username
    });
  } catch (error) {
    const timedOut = error && error.name === "AbortError";
    return reply(502, {
      error: timedOut ? "A consulta ao Roblox excedeu o tempo limite." : "Não foi possível alcançar o serviço do Roblox."
    });
  } finally {
    clearTimeout(timeout);
  }
};
