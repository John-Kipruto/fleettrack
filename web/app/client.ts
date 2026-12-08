export async function request(
  path: string,
  token: string,
  body?: unknown,
  method?: string,
) {
  const res = await fetch("/api/" + path, {
    method: method || (body === undefined ? "GET" : "POST"),
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({
    message: `API returned ${res.status}; check backend availability`,
  }));
  if (!res.ok)
    throw Error(
      typeof data.message === "string"
        ? data.message
        : JSON.stringify(data.message || data),
    );
  return data;
}
