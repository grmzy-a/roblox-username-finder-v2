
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
    return reply(400, { error: "Solicitação inválida." });
  }

  const username =
    typeof body.username === "string" ? body.username.trim() : "";

  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
    return reply(400, { error: "Nome de usuário inválido." });
  }

  const url = "https://auth.roblox.com/v1/usernames/validate";

  const requestBody = JSON.stringify({
    username,
    birthday: "2000-01-01T00:00:00.000Z",
    context: "Signup"
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const requestHeaders = {
      "Content-Type": "application/json",
      "Accept": "application/json",
      "User-Agent": "Mozilla/5.0"
    };

    // Primeira tentativa: obter o token CSRF, se necessário.
    let upstream = await fetch(url, {
      method: "POST",
      headers: requestHeaders,
      body: requestBody,
      signal: controller.signal
    });

    // O Roblox pode responder 403 enviando o token no cabeçalho.
    if (upstream.status === 403) {
      const csrfToken = upstream.headers.get("x-csrf-token");

      if (!csrfToken) {
        return reply(502, {
          error: "Roblox bloqueou a consulta e não forneceu o token de segurança."
        });
      }

      // Segunda tentativa com o token recebido.
      upstream = await fetch(url, {
        method: "POST",
        headers: {
          ...requestHeaders,
          "x-csrf-token": csrfToken
        },
        body: requestBody,
        signal: controller.signal
      });
    }

    if (upstream.status === 429) {
      return reply(429, {
        error: "Roblox limitou as consultas. Aguarde um pouco."
      });
    }

    if (!upstream.ok) {
      return reply(502, {
        error: `Roblox respondeu com status ${upstream.status}.`
      });
    }

    const data = await upstream.json();

    if (typeof data.code !== "number") {
      return reply(502, {
        error: "Resposta inesperada do Roblox."
      });
    }

    return reply(200, {
      username,
      code: data.code,
      message: data.message || "",
      available: data.code === 0
    });

  } catch (error) {
    return reply(502, {
      error: error.name === "AbortError"
        ? "A consulta demorou demais."
        : "Não foi possível alcançar o serviço do Roblox."
    });
  } finally {
    clearTimeout(timeout);
  }
};
