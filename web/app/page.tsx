"use client";
import { useState, useEffect, FormEvent } from "react";
import { request } from "./client";
import { io } from "socket.io-client";
const name = "FleetTrack",
  subtitle = "Dispatch & live tracking",
  description =
    "Synthetic locations or consented driver location updates. No external map service needed.",
  views = ["vehicles", "drivers", "deliveries"],
  actions = [
    {
      label: "Create driver",
      path: "drivers",
      method: "POST",
      fields: ["email", "password"],
    },
    {
      label: "Assign vehicle",
      path: "vehicles",
      method: "POST",
      fields: ["label", "driverId"],
    },
    {
      label: "Assign delivery",
      path: "deliveries",
      method: "POST",
      fields: ["vehicleId", "description"],
    },
    {
      label: "Change delivery status",
      path: "deliveries/:id",
      method: "PATCH",
      fields: ["id", "status"],
    },
    {
      label: "Record location",
      path: "locations",
      method: "POST",
      fields: ["vehicleId", "lat", "lon", "eventId", "recordedAt"],
    },
    {
      label: "Find nearby vehicles",
      path: "nearby",
      method: "POST",
      fields: ["lat", "lon", "radius"],
    },
    {
      label: "Location history",
      path: "history/:id",
      method: "GET",
      fields: ["id"],
    },
  ];
const numeric = new Set(["amount", "lat", "lon", "radius"]);
const enums: Record<string, string[]> = {
  status: ["IN_TRANSIT", "DELIVERED"],
  role: ["MEMBER", "REVIEWER"],
  plan: ["FREE", "PRO"],
  decision: ["APPROVED", "REJECTED"],
};
function display(v: unknown) {
  return v === null
    ? "—"
    : typeof v === "object"
      ? JSON.stringify(v)
      : String(v);
}
function Results({ value }: { value: unknown }) {
  if (Array.isArray(value)) {
    if (!value.length) return <p className="muted">No records yet.</p>;
    if (value.every((v) => v && typeof v === "object" && !Array.isArray(v))) {
      const columns = [...new Set(value.flatMap((v) => Object.keys(v)))];
      return (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {columns.map((k) => (
                  <th key={k}>{k.replaceAll("_", " ")}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {value.map((row, i) => (
                <tr key={i}>
                  {columns.map((k) => (
                    <td key={k}>{display(row[k])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
  }
  if (value && typeof value === "object" && !Array.isArray(value))
    return (
      <dl>
        {Object.entries(value).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{display(v)}</dd>
          </div>
        ))}
      </dl>
    );
  return <p>{display(value)}</p>;
}
export default function Page() {
  const [token, setToken] = useState(""),
    [result, setResult] = useState<unknown>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [mode, setMode] = useState("login"),
    [selected, setSelected] = useState(0),
    [view, setView] = useState("Overview"),
    [live, setLive] = useState("");
  const action = actions[selected];
  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      setResult(await fn());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!token) return;
    let disposed = false;
    const socket = io(
      process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3501",
      { auth: { token }, transports: ["websocket"] },
    );
    socket.on("location", () => {
      if (!disposed) {
        setLive("Live location received — refreshing vehicles");
        void request("vehicles", token)
          .then((v) => {
            if (!disposed) {
              setResult(v);
              setView("vehicles");
            }
          })
          .catch(() => {});
      }
    });
    socket.on("connect", () => setLive("Live tracking connected"));
    socket.on("disconnect", () =>
      setLive("Live tracking disconnected; refresh manually"),
    );
    socket.on("connect_error", () =>
      setLive("Live tracking unavailable (dispatcher access required)"),
    );
    const timer = setInterval(() => {
      if (!socket.connected) socket.connect();
    }, 35000);
    return () => {
      disposed = true;
      clearInterval(timer);
      socket.disconnect();
    };
  }, [token]);
  function values(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    return Object.fromEntries(new FormData(e.currentTarget));
  }
  return (
    <main>
      <aside>
        <div className="brand">
          {name.slice(0, 1)}
          <span>.</span>
        </div>
        <h2>{name}</h2>
        <small>PORTFOLIO EDITION</small>
        {token && (
          <nav>
            {views.map((v) => (
              <button
                className={view === v ? "active" : ""}
                key={v}
                disabled={busy}
                onClick={() => {
                  setView(v);
                  void run(() => request(v, token));
                }}
              >
                {v.replaceAll("_", " ")}
              </button>
            ))}
          </nav>
        )}
        <footer>Local engineering sandbox</footer>
      </aside>
      <div className="workspace">
        <header>
          <div>
            <small>WORKSPACE / {name.toUpperCase()}</small>
            <h1>{subtitle}</h1>
            <p>{description}</p>
          </div>
          {token && (
            <button
              className="secondary"
              onClick={() => {
                setToken("");
                setResult(null);
                setError("");
                setView("Overview");
              }}
            >
              Sign out
            </button>
          )}
        </header>
        {!token ? (
          <section className="auth">
            <h2>{mode === "login" ? "Sign in" : "Create organization"}</h2>
            <form
              onSubmit={(e) => {
                const b = values(e);
                void run(async () => {
                  const r = await request(mode, "", b);
                  setToken(r.token);
                  return "Signed in. Choose a workspace view.";
                });
              }}
            >
              {mode === "register" && (
                <label>
                  Organization
                  <input name="organization" required />
                </label>
              )}
              <label>
                Email
                <input name="email" type="email" required />
              </label>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  minLength={10}
                  required
                />
              </label>
              <button disabled={busy}>Continue</button>
            </form>
            <button
              className="secondary"
              onClick={() => setMode(mode === "login" ? "register" : "login")}
            >
              {mode === "login" ? "Create workspace" : "Back to login"}
            </button>
          </section>
        ) : (
          <>
            <div className="cards">
              <div>
                <small>ACTIVE WORKSPACE</small>
                <strong>{name}</strong>
              </div>
              <div>
                <small>SELECTED VIEW</small>
                <strong>{view}</strong>
              </div>
              <div>
                <small>SESSION</small>
                <strong>Authenticated</strong>
              </div>
            </div>
            {live && (
              <p className="notice" role="status">
                {live}
              </p>
            )}
            <section>
              <h2>Operations</h2>
              <label>
                Choose action
                <select
                  value={selected}
                  onChange={(e) => setSelected(Number(e.target.value))}
                >
                  {actions.map((a, i) => (
                    <option key={a.label} value={i}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </label>
              <form
                className="action-form"
                key={selected}
                onSubmit={(e) => {
                  const raw = values(e);
                  const b: Record<string, unknown> = { ...raw };
                  let path = action.path;
                  if (path.includes(":id")) {
                    path = path.replace(
                      ":id",
                      encodeURIComponent(String(b.id)),
                    );
                    delete b.id;
                  }
                  for (const k of Object.keys(b)) {
                    if (numeric.has(k)) b[k] = Number(b[k]);
                    if (k === "recordedAt") {
                      const d = new Date(String(b[k]));
                      if (!Number.isFinite(d.getTime())) {
                        setError("Invalid recorded time");
                        return;
                      }
                      b[k] = d.toISOString();
                    }
                  }
                  setView(action.label);
                  void run(() =>
                    request(
                      path,
                      token,
                      action.method === "GET" ? undefined : b,
                      action.method,
                    ),
                  );
                }}
              >
                {action.fields.map((f) => (
                  <label key={f}>
                    {f.replace(/([A-Z])/g, " $1")}
                    {enums[f] ? (
                      <select name={f}>
                        {enums[f].map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    ) : [
                        "content",
                        "description",
                        "comment",
                        "expected",
                      ].includes(f) ? (
                      <textarea name={f} required />
                    ) : (
                      <input
                        name={f}
                        type={
                          f === "password"
                            ? "password"
                            : f === "email"
                              ? "email"
                              : f === "dueAt"
                                ? "date"
                                : f === "recordedAt"
                                  ? "datetime-local"
                                  : numeric.has(f)
                                    ? "number"
                                    : "text"
                        }
                        step={f === "lat" || f === "lon" ? "any" : undefined}
                        placeholder={
                          f === "key" || f === "eventId"
                            ? "Enter unique request ID"
                            : undefined
                        }
                        required
                      />
                    )}
                  </label>
                ))}
                <button disabled={busy}>{busy ? "Working…" : "Execute"}</button>
              </form>
            </section>
          </>
        )}
        {error && (
          <section className="error" role="alert">
            {error}
          </section>
        )}
        {result !== null && (
          <section>
            <div className="section-top">
              <h2>{view}</h2>
              <button
                className="secondary"
                onClick={() =>
                  void navigator.clipboard.writeText(
                    JSON.stringify(result, null, 2),
                  )
                }
              >
                Copy result
              </button>
            </div>
            <Results value={result} />
          </section>
        )}
      </div>
    </main>
  );
}
