import http from "node:http";

// Boots the real Express app on a random port against the test database.
export const startApp = async () => {
  const { default: app } = await import("../../src/app.js");
  const { default: prisma } = await import("../../src/config/prisma.js");

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  const reset = () =>
    prisma.$executeRaw`TRUNCATE TABLE "RefreshToken", "Url", "User" RESTART IDENTITY CASCADE`;

  const close = async () => {
    await new Promise((resolve) => {
      server.close(resolve);
      server.closeAllConnections?.();
    });
    await prisma.$disconnect();
  };

  return { base, prisma, reset, close };
};

// A tiny "browser + SPA": keeps the refresh cookie in a jar, and keeps the
// access token from the latest login/register/refresh response (like the
// frontend's in-memory token), sending it as `Authorization: Bearer`.
export const createClient = (base, { origin } = {}) => {
  let cookies = {};
  let accessToken;

  const request = async (method, path, { body, headers = {}, raw, auth = true } = {}) => {
    const res = await fetch(base + path, {
      method,
      redirect: "manual",
      headers: {
        ...(body !== undefined || raw !== undefined ? { "content-type": "application/json" } : {}),
        ...(origin ? { origin } : {}),
        ...(Object.keys(cookies).length
          ? { cookie: Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; ") }
          : {}),
        ...(auth && accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
        ...headers,
      },
      body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });

    const setCookies = res.headers.getSetCookie?.() ?? [];
    for (const line of setCookies) {
      const [pair, ...attrs] = line.split(";").map((p) => p.trim());
      const i = pair.indexOf("=");
      const name = pair.slice(0, i);
      const value = pair.slice(i + 1);
      const cleared = value === "" || attrs.some((a) => /^max-age=0$/i.test(a)) ||
        attrs.some((a) => /^expires=.*1970/i.test(a));
      if (cleared) delete cookies[name];
      else cookies[name] = value;
    }

    const text = await res.text();
    let json;
    try { json = text ? JSON.parse(text) : undefined; } catch { /* not JSON */ }

    if (json?.accessToken) accessToken = json.accessToken;

    return { status: res.status, headers: res.headers, setCookies, text, json };
  };

  return {
    get: (p, o) => request("GET", p, o),
    head: (p, o) => request("HEAD", p, o),
    post: (p, body, o) => request("POST", p, { body, ...o }),
    put: (p, body, o) => request("PUT", p, { body, ...o }),
    del: (p, o) => request("DELETE", p, o),
    request,
    cookies: () => ({ ...cookies }),
    setCookie: (name, value) => { cookies[name] = value; },
    clearCookies: () => { cookies = {}; },
    accessToken: () => accessToken,
    setAccessToken: (t) => { accessToken = t; },
  };
};

let counter = 0;
export const uniqueEmail = () => `user${Date.now()}${counter++}@example.com`;

export const registerUser = async (client, overrides = {}) => {
  const email = overrides.email ?? uniqueEmail();
  const password = overrides.password ?? "correct horse battery";
  const res = await client.post("/auth/register", { email, password });
  return { email, password, res };
};
