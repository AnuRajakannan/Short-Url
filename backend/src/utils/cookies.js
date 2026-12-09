// Minimal Cookie-header parser (avoids a dependency for one cookie).
export const parseCookies = (header = "") =>
  Object.fromEntries(
    header
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const i = part.indexOf("=");
        if (i < 0) return [part, ""];
        try {
          return [part.slice(0, i), decodeURIComponent(part.slice(i + 1))];
        } catch {
          return [part.slice(0, i), ""];
        }
      })
  );
