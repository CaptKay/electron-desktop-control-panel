import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

interface Todo {
  id: number;
  title: string;
  completed: boolean;
}

function App() {
  const [status, setStatus] = useState("Waiting...");
  const [pingCount, setPingCount] = useState(0);

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const [apiStatus, setApiStatus] = useState("No data loaded yet");
  const [lastApiTitle, setLastApiTitle] = useState<string | null>(null);
  const [isApiLoading, setIsApiLoading] = useState(false);
  const [todos, setTodos] = useState<Todo[]>([]);

  const isDark = theme === "dark";

  // Persist settings via IPC (theme + lastApiTitle)
  const persistSettings = async (overrides: Partial<AppSettings> = {}) => {
    const settings: AppSettings = {
      theme,
      lastApiTitle: lastApiTitle ?? undefined,
      ...overrides
    };

    try {
      await window.electronAPI.saveSettings(settings);
    } catch (error) {
      console.error("Failed to save settings", error);
    }
  };

  // Load settings once on startup
  useEffect(() => {
    (async () => {
      try {
        const settings = await window.electronAPI.getSettings();
        if (settings) {
          if (settings.theme) {
            setTheme(settings.theme);
          }
          if (settings.lastApiTitle) {
            setLastApiTitle(settings.lastApiTitle);
            setApiStatus(`Last API title: ${settings.lastApiTitle}`);
          }
        }
      } catch (error) {
        console.error("Failed to load settings", error);
      } finally {
        setSettingsLoaded(true);
      }
    })();
  }, []);

  const handlePing = async () => {
    setStatus("Sending ping...");
    try {
      const message = await window.electronAPI.ping();
      setStatus(message);
      setPingCount((prev) => prev + 1);
    } catch (error) {
      console.error("Ping failed", error);
      setStatus("Ping failed");
    }
  };

  const toggleTheme = async () => {
    const nextTheme: "light" | "dark" = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    await persistSettings({ theme: nextTheme });
  };

  const handleLoadApi = async () => {
    setIsApiLoading(true);
    setApiStatus("Loading 10 todos...");
    setTodos([]);
    try {
      const response = await fetch(
        "https://jsonplaceholder.typicode.com/todos?_limit=10"
      );

      if (!response.ok) {
        throw new Error("Request failed");
      }

      const data = (await response.json()) as Todo[];

      setTodos(data);
      setApiStatus(`Loaded ${data.length} todos`);

      const firstTitle = data[0]?.title ?? null;
      setLastApiTitle(firstTitle);

      await persistSettings({ lastApiTitle: firstTitle ?? undefined });
    } catch (error) {
      console.error("API load failed", error);
      setApiStatus("API load failed");
      await persistSettings();
    } finally {
      setIsApiLoading(false);
    }
  };

  // Layout + theming
  const appBackground = isDark ? "#020617" : "#f5f5f5";
  const cardBackground = isDark ? "#020617" : "#ffffff";
  const subtleBorder = isDark ? "#1f2937" : "#e5e7eb";
  const subtleText = isDark ? "#9ca3af" : "#4b5563";

  return (
    <div
      style={{
        // 🔹 Full Electron content area and scrollable
        height: "100%",
        width: "100%",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        backgroundColor: appBackground,
        color: isDark ? "#f9fafb" : "#111827",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        gap: 0,
        overflowY: "auto",
        overflowX: "hidden",
        padding: "0.5rem"
      }}
    >
      {/* 🔹 TOP: Main control panel card */}
      <div
        style={{
          paddingBottom: "0.4rem",
          boxSizing: "border-box",
          display: "flex"
        }}
      >
        <div
          style={{
            borderRadius: "16px",
            border: `1px solid ${subtleBorder}`,
            backgroundColor: cardBackground,
            boxShadow: isDark
              ? "0 18px 40px rgba(15,23,42,0.8)"
              : "0 18px 40px rgba(15,23,42,0.12)",
            padding: "1.25rem 1.5rem",
            boxSizing: "border-box",
            width: "100%",
            display: "flex",
            flexDirection: "column"
          }}
        >
          {/* Header row */}
          <header
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.75rem",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "1rem"
            }}
          >
            <div style={{ minWidth: 0 }}>
              <h1
                style={{
                  margin: 0,
                  fontSize: "1.3rem",
                  fontWeight: 600,
                  lineHeight: 1.2
                }}
              >
                Desktop Control Panel
              </h1>
              <p
                style={{
                  margin: "0.25rem 0 0",
                  fontSize: "0.85rem",
                  color: subtleText
                }}
              >
                Electron + React + TypeScript • IPC • Theme • Async Settings
              </p>
            </div>

            <button
              onClick={toggleTheme}
              style={{
                borderRadius: "999px",
                border: `1px solid ${subtleBorder}`,
                padding: "0.35rem 0.9rem",
                fontSize: "0.8rem",
                backgroundColor: isDark ? "#111827" : "#f3f4f6",
                color: isDark ? "#e5e7eb" : "#111827",
                cursor: "pointer",
                whiteSpace: "nowrap"
              }}
            >
              {theme === "light" ? "Switch to dark" : "Switch to light"}
            </button>
          </header>

          {/* Cards grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "1rem",
              alignItems: "flex-start"
            }}
          >
            {/* Ping card */}
            <section
              style={{
                borderRadius: "14px",
                border: `1px solid ${subtleBorder}`,
                padding: "0.9rem 1rem",
                backgroundColor: isDark ? "#020617" : "#f9fafb",
                boxSizing: "border-box"
              }}
            >
              <h2
                style={{
                  margin: 0,
                  marginBottom: "0.5rem",
                  fontSize: "0.95rem",
                  fontWeight: 600
                }}
              >
                Main Process Ping
              </h2>
              <p
                style={{
                  margin: 0,
                  marginBottom: "0.65rem",
                  fontSize: "0.8rem",
                  color: subtleText
                }}
              >
                Test the IPC bridge between renderer, preload and main.
              </p>

              <button
                onClick={handlePing}
                style={{
                  padding: "0.4rem 0.85rem",
                  fontSize: "0.85rem",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: "#2563eb",
                  color: "#f9fafb",
                  cursor: "pointer"
                }}
              >
                Ping main process
              </button>

              <div
                style={{
                  marginTop: "0.6rem",
                  padding: "0.5rem 0.7rem",
                  borderRadius: "10px",
                  border: `1px solid ${subtleBorder}`,
                  backgroundColor: isDark ? "#020617" : "#ffffff",
                  fontSize: "0.85rem"
                }}
              >
                <strong>Status:</strong> {status}
              </div>

              <p
                style={{
                  marginTop: "0.4rem",
                  fontSize: "0.8rem",
                  color: subtleText
                }}
              >
                Pings sent: {pingCount}
              </p>
            </section>

            {/* API card */}
            <section
              style={{
                borderRadius: "14px",
                border: `1px solid ${subtleBorder}`,
                padding: "0.9rem 1rem",
                backgroundColor: isDark ? "#020617" : "#f9fafb",
                boxSizing: "border-box"
              }}
            >
              <h2
                style={{
                  margin: 0,
                  marginBottom: "0.5rem",
                  fontSize: "0.95rem",
                  fontWeight: 600
                }}
              >
                API Demo (Todos)
              </h2>
              <p
                style={{
                  margin: 0,
                  marginBottom: "0.65rem",
                  fontSize: "0.8rem",
                  color: subtleText
                }}
              >
                Fetch 10 TODO items from a public API and show them in a table
                below.
              </p>

              <button
                onClick={handleLoadApi}
                disabled={isApiLoading}
                style={{
                  padding: "0.4rem 0.85rem",
                  fontSize: "0.85rem",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: isApiLoading ? "#6b7280" : "#16a34a",
                  color: "#f9fafb",
                  cursor: isApiLoading ? "default" : "pointer"
                }}
              >
                {isApiLoading ? "Loading…" : "Load 10 todos"}
              </button>

              <div
                style={{
                  marginTop: "0.6rem",
                  padding: "0.5rem 0.7rem",
                  borderRadius: "10px",
                  border: `1px solid ${subtleBorder}`,
                  backgroundColor: isDark ? "#020617" : "#ffffff",
                  fontSize: "0.85rem"
                }}
              >
                <strong>API status:</strong> {apiStatus}
              </div>

              {lastApiTitle && (
                <p
                  style={{
                    marginTop: "0.4rem",
                    fontSize: "0.8rem",
                    color: subtleText
                  }}
                >
                  First todo title saved: <em>{lastApiTitle}</em>
                </p>
              )}
            </section>

            {/* Settings card */}
            <section
              style={{
                borderRadius: "14px",
                border: `1px solid ${subtleBorder}`,
                padding: "0.9rem 1rem",
                backgroundColor: isDark ? "#020617" : "#f9fafb",
                boxSizing: "border-box"
              }}
            >
              <h2
                style={{
                  margin: 0,
                  marginBottom: "0.5rem",
                  fontSize: "0.95rem",
                  fontWeight: 600
                }}
              >
                App Settings
              </h2>
              <p
                style={{
                  margin: 0,
                  marginBottom: "0.65rem",
                  fontSize: "0.8rem",
                  color: subtleText
                }}
              >
                Settings are persisted to disk using Electron&apos;s{" "}
                <code style={{ fontSize: "0.8rem" }}>userData</code> path.
              </p>

              <ul
                style={{
                  margin: 0,
                  paddingLeft: "1.1rem",
                  fontSize: "0.8rem",
                  color: subtleText
                }}
              >
                <li>
                  Theme: <strong>{theme}</strong>
                </li>
                <li>
                  Settings loaded:{" "}
                  <strong>{settingsLoaded ? "yes" : "loading…"}</strong>
                </li>
                <li>
                  Last API title:{" "}
                  <strong>{lastApiTitle ?? "none saved yet"}</strong>
                </li>
                <li>
                  Todos in memory: <strong>{todos.length}</strong>
                </li>
              </ul>
            </section>
          </div>
        </div>
      </div>

      {/* 🔹 BOTTOM: Todos table card */}
      <div
        style={{
          paddingTop: "0.4rem",
          boxSizing: "border-box",
          display: "flex"
        }}
      >
        <div
          style={{
            borderRadius: "12px",
            border: `1px solid ${subtleBorder}`,
            backgroundColor: cardBackground,
            boxShadow: isDark
              ? "0 12px 30px rgba(15,23,42,0.7)"
              : "0 12px 30px rgba(15,23,42,0.1)",
            padding: "0.9rem 1.2rem",
            boxSizing: "border-box",
            width: "100%"
          }}
        >
          <h2
            style={{
              margin: 0,
              marginBottom: "0.4rem",
              fontSize: "0.95rem",
              fontWeight: 600
            }}
          >
            Todos Table
          </h2>
          <p
            style={{
              margin: 0,
              marginBottom: "0.6rem",
              fontSize: "0.8rem",
              color: subtleText
            }}
          >
            Loaded todos are displayed below in a compact table view.
          </p>

          {todos.length === 0 ? (
            <div
              style={{
                padding: "0.6rem 0.8rem",
                fontSize: "0.8rem",
                color: subtleText
              }}
            >
              No todos loaded yet. Click &quot;Load 10 todos&quot; above to fetch
              data.
            </div>
          ) : (
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "0.8rem"
              }}
            >
              <thead>
                <tr
                  style={{
                    backgroundColor: isDark ? "#111827" : "#f9fafb"
                  }}
                >
                  <th
                    style={{
                      textAlign: "left",
                      padding: "0.45rem 0.6rem",
                      borderBottom: `1px solid ${subtleBorder}`,
                      whiteSpace: "nowrap"
                    }}
                  >
                    ID
                  </th>
                  <th
                    style={{
                      textAlign: "left",
                      padding: "0.45rem 0.6rem",
                      borderBottom: `1px solid ${subtleBorder}`
                    }}
                  >
                    Title
                  </th>
                  <th
                    style={{
                      textAlign: "left",
                      padding: "0.45rem 0.6rem",
                      borderBottom: `1px solid ${subtleBorder}`,
                      whiteSpace: "nowrap"
                    }}
                  >
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {todos.map((todo) => (
                  <tr
                    key={todo.id}
                    style={{
                      backgroundColor: isDark ? "#020617" : "#ffffff"
                    }}
                  >
                    <td
                      style={{
                        padding: "0.4rem 0.6rem",
                        borderBottom: `1px solid ${subtleBorder}`,
                        whiteSpace: "nowrap"
                      }}
                    >
                      {todo.id}
                    </td>
                    <td
                      style={{
                        padding: "0.4rem 0.6rem",
                        borderBottom: `1px solid ${subtleBorder}`
                      }}
                    >
                      {todo.title}
                    </td>
                    <td
                      style={{
                        padding: "0.4rem 0.6rem",
                        borderBottom: `1px solid ${subtleBorder}`,
                        whiteSpace: "nowrap"
                      }}
                    >
                      {todo.completed ? "✅ Completed" : "⏳ Pending"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

const container = document.getElementById("root");

if (!container) {
  console.error("Root container #root not found");
} else {
  const root = createRoot(container);
  root.render(<App />);
}
