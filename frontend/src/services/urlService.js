import { api } from "./api";

// Every function returns plain data (not the Axios response).
// The backend identifies URLs by `shortCode`, never by database id.

export const createUrl = async ({ url, shortCode }) => {
  // Backend rejects shortCode: "" (min length 3), so only send it when present.
  const body = shortCode ? { url, shortCode } : { url };
  const { data } = await api.post("/shorten", body);
  return data;
};

export const getUrls = async ({ page = 1, limit = 10, search = "" } = {}) => {
  const { data } = await api.get("/shorten", {
    params: { page, limit, ...(search ? { search } : {}) },
  });
  return data; // { urls, pagination: { total, page, limit, totalPages } }
};

export const getUrl = async (shortCode) => {
  const { data } = await api.get(`/shorten/${encodeURIComponent(shortCode)}`);
  return data;
};

export const getUrlStats = async (shortCode) => {
  const { data } = await api.get(
    `/shorten/${encodeURIComponent(shortCode)}/stats`
  );
  return data;
};

export const updateUrl = async (shortCode, url) => {
  const { data } = await api.put(`/shorten/${encodeURIComponent(shortCode)}`, {
    url,
  });
  return data; // note: PUT response has no `shortUrl`
};

export const deleteUrl = async (shortCode) => {
  await api.delete(`/shorten/${encodeURIComponent(shortCode)}`); // 204, no body
};
