import { useEffect, useState } from "react";
import {
  Activity,
  ArrowDownToLine,
  ArrowUpFromLine,
  BatteryCharging,
  Box,
  LayoutDashboard,
  Menu,
  Package,
  Search,
  Settings,
  Warehouse,
  X,
  Moon,
  Sun,
  LogOut,
  ChartNoAxesCombined,
} from "lucide-react";
import "./App.css";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

type Pallet = {
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  destination: string;
};

type Slot = {
  id: number;
  location: string;
  row: string;
  column: number;
  is_transfer_point: boolean;
  pallet: Pallet | null;
};

type Shuttle = {
  shuttle_id: string;
  status: string;
  battery_level: number;
};

type Operation = {
  id: number;
  action: "LOAD" | "UNLOAD";
  pallet_number: string;
  product_name: string;
  quantity: number;
  location: string;
  performed_by: string;
  timestamp: string;
};

type OccupancySnapshot = {
  snapshot_date: string;
  occupied_slots: number;
  available_slots: number;
  total_slots: number;
};

type LoadForm = {
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: string;
  destination: string;
  location: string;
};

const API = `${(import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000").replace(/\/$/, "")}/api`;

function App() {
  const [token, setToken] = useState<string>(
    () => localStorage.getItem("warehouse-token") || ""
  );

  const [username, setUsername] = useState<string>(
    () => localStorage.getItem("warehouse-username") || ""
  );

  const [userRole, setUserRole] = useState<string>(
    () => localStorage.getItem("warehouse-role") || ""
  );

  const [managedUsers, setManagedUsers] = useState<any[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState("");

  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState("Technician");
  const [createUserError, setCreateUserError] = useState("");
  const [createUserMessage, setCreateUserMessage] = useState("");
  const [createUserSubmitting, setCreateUserSubmitting] = useState(false);

  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  async function authFetch(url: string, options: RequestInit = {}) {
    const headers = new Headers(options.headers);

    headers.set("Authorization", `Token ${token}`);

    return fetch(url, {
      ...options,
      headers,
    });
  }

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoginSubmitting(true);
    setLoginError("");

    try {
      const response = await fetch(`${API}/login/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: loginUsername,
          password: loginPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login failed.");
      }

      localStorage.setItem("warehouse-token", data.token);
      localStorage.setItem("warehouse-username", data.username);
      localStorage.setItem("warehouse-role", data.role);

      setToken(data.token);
      setUsername(data.username);
      setUserRole(data.role);
      setLoginPassword("");
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : "Unable to log in."
      );
    } finally {
      setLoginSubmitting(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("warehouse-token");
    localStorage.removeItem("warehouse-username");
    localStorage.removeItem("warehouse-role");

    setToken("");
    setUsername("");
    setUserRole("");
    setLoginPassword("");
    setLoginError("");
  }

  async function fetchManagedUsers() {
    setUsersLoading(true);
    setUsersError("");

    try {
      const response = await authFetch(`${API}/users/`);

      if (!response.ok) {
        throw new Error("Unable to load users.");
      }

      const data = await response.json();
      setManagedUsers(data);
    } catch (error) {
      setUsersError("Failed to load users. Please try again.");
    } finally {
      setUsersLoading(false);
    }
  }

  async function handleCreateUser(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCreateUserError("");
    setCreateUserMessage("");
    setCreateUserSubmitting(true);

    try {
      const response = await authFetch(`${API}/users/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: newUsername,
          email: newEmail,
          password: newPassword,
          role: newRole,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to create user.");
      }

      setCreateUserMessage(`User ${data.username} created successfully.`);
      setNewUsername("");
      setNewEmail("");
      setNewPassword("");
      setNewRole("Technician");
      setCreateUserOpen(false);

      await fetchManagedUsers();
    } catch (err) {
      setCreateUserError(
        err instanceof Error ? err.message : "Unable to create user."
      );
    } finally {
      setCreateUserSubmitting(false);
    }
  }
  async function handleUpdateUser(
    userId: number,
    updates: { is_active?: boolean; role?: string }
  ) {
    try {
      const response = await authFetch(`${API}/users/`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: userId,
          ...updates,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to update user.");
      }

      await fetchManagedUsers();
    } catch (err) {
      setUsersError(
        err instanceof Error ? err.message : "Unable to update user."
      );
    }
  }

  const [theme, setTheme] = useState<"dark" | "light">(() => {
    const saved = localStorage.getItem("warehouse-theme");
    return saved === "light" ? "light" : "dark";
  });
  const [operations, setOperations] = useState<Operation[]>([]);
  const [occupancyHistory, setOccupancyHistory] =
    useState<OccupancySnapshot[]>([]);
  const [auditorLoading, setAuditorLoading] = useState(false);
  const [auditorError, setAuditorError] = useState("");
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historyFilter, setHistoryFilter] = useState("ALL");
  const [historySearch, setHistorySearch] = useState("");
  const [inventorySearch, setInventorySearch] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [shuttles, setShuttles] = useState<Shuttle[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activePage, setActivePage] = useState("Overview");
  useEffect(() => {
    const syncPageWithUrl = () => {
      const path = window.location.pathname.toLowerCase();

      const pageMap: Record<string, string> = {
        "/": "Overview",
        "/warehouse": "Warehouse",
        "/inventory": "Inventory",
        "/activity": "Activity",
        "/auditor": "Auditor",
        "/settings": "Settings",
      };

      setActivePage(pageMap[path] || "Overview");
    };

    syncPageWithUrl();
    window.addEventListener("popstate", syncPageWithUrl);

    return () => {
      window.removeEventListener("popstate", syncPageWithUrl);
    };
  }, []);
  const [loadModalOpen, setLoadModalOpen] = useState(false);
  const [loadForm, setLoadForm] = useState<LoadForm>({
    pallet_number: "",
    barcode: "",
    product_name: "",
    quantity: "1",
    destination: "",
    location: "",
  });
  const [loadSubmitting, setLoadSubmitting] = useState(false);
  const [loadMessage, setLoadMessage] = useState("");
  const [loadError, setLoadError] = useState("");

  const freeSlots = slots.filter(
    (slot) => !slot.is_transfer_point && !slot.pallet
  );

  const [unloadModalOpen, setUnloadModalOpen] = useState(false);
  const [unloadLocation, setUnloadLocation] = useState("");
  const [unloadSubmitting, setUnloadSubmitting] = useState(false);
  const [unloadError, setUnloadError] = useState("");
  const [unloadMessage, setUnloadMessage] = useState("");

  const occupiedSlots = slots.filter(
    (slot) => !slot.is_transfer_point && slot.pallet !== null
  );

  const selectedUnloadSlot = occupiedSlots.find(
    (slot) => slot.location === unloadLocation
  );

  async function handleLoadSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoadSubmitting(true);
    setLoadError("");
    setLoadMessage("");

    try {
      const response = await authFetch(`${API}/load/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...loadForm,
          quantity: Number(loadForm.quantity),
          performed_by: "Administrator",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load pallet.");
      }

      setLoadMessage(
        `Pallet loaded successfully into ${data.location}.`
      );
      await refreshData();

      setLoadForm({
        pallet_number: "",
        barcode: "",
        product_name: "",
        quantity: "1",
        destination: "",
        location: "",
      });

      setTimeout(() => {
        setLoadModalOpen(false);
        setLoadMessage("");
      }, 1200);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoadSubmitting(false);
    }
  }

  async function handleUnloadSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!unloadLocation) {
      setUnloadError("Please select an occupied location.");
      return;
    }

    setUnloadSubmitting(true);
    setUnloadError("");
    setUnloadMessage("");

    try {
      const response = await authFetch(`${API}/unload/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          location: unloadLocation,
          performed_by: "Administrator",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to unload pallet.");
      }

      setUnloadMessage(data.message || "Pallet unloaded successfully.");

      await refreshData();

      setTimeout(() => {
        setUnloadModalOpen(false);
        setUnloadLocation("");
        setUnloadMessage("");
      }, 1200);
    } catch (err) {
      setUnloadError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setUnloadSubmitting(false);
    }
  }

  async function refreshData() {
    try {
      const [mapRes, shuttleRes] = await Promise.all([
        authFetch(`${API}/map/`),
        authFetch(`${API}/shuttle/`),
      ]);

      if (!mapRes.ok || !shuttleRes.ok) {
        throw new Error("API request failed");
      }

      const mapData = await mapRes.json();
      const shuttleData = await shuttleRes.json();

      setSlots(mapData);
      setShuttles(shuttleData);
      setError("");
    } catch {
      setError("Unable to connect to warehouse API.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!token) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshData();

    const interval = setInterval(refreshData, 3000);
    return () => clearInterval(interval);
  }, [token]);

  useEffect(() => {
    if (token && userRole === "Admin" && activePage === "Settings") {
      fetchManagedUsers();
    }
  }, [token, userRole, activePage]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("warehouse-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!token) return;

    const fetchHistory = async () => {
      try {
        setHistoryLoading(true);

        const response = await authFetch(`${API}/history/`);

        if (!response.ok) {
          throw new Error("Failed to fetch operation history.");
        }

        const data: Operation[] = await response.json();

        setOperations(data);
        setHistoryError("");
      } catch {
        setHistoryError("Unable to load operation history.");
      } finally {
        setHistoryLoading(false);
      }
    };

    fetchHistory();

    const interval = setInterval(fetchHistory, 3000);

    return () => clearInterval(interval);
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const fetchOccupancyHistory = async () => {
      try {
        setAuditorLoading(true);

        const response = await authFetch(`${API}/occupancy-history/`);

        if (!response.ok) {
          throw new Error("Failed to fetch occupancy history.");
        }

        const data: OccupancySnapshot[] = await response.json();

        setOccupancyHistory(data);
        setAuditorError("");
      } catch {
        setAuditorError("Unable to load occupancy history.");
      } finally {
        setAuditorLoading(false);
      }
    };

    fetchOccupancyHistory();

    const interval = setInterval(fetchOccupancyHistory, 30000);

    return () => clearInterval(interval);
  }, [token]);

  const filteredOperations = operations.filter((operation) => {
    const matchesFilter =
      historyFilter === "ALL" || operation.action === historyFilter;

    const search = historySearch.toLowerCase();

    const matchesSearch =
      operation.pallet_number.toLowerCase().includes(search) ||
      operation.product_name.toLowerCase().includes(search) ||
      operation.location.toLowerCase().includes(search) ||
      operation.performed_by.toLowerCase().includes(search);

    return matchesFilter && matchesSearch;
  });

  const capacity = slots.filter(
    (slot) => !slot.is_transfer_point
  ).length;

  const occupied = slots.filter(
    (slot) => !slot.is_transfer_point && slot.pallet
  ).length;

  const available = capacity - occupied;
  const occupancy = capacity > 0
    ? Math.round((occupied / capacity) * 100)
    : 0;

  const navigation = [
    { label: "Overview", icon: LayoutDashboard, roles: ["Admin", "Technician", "Auditor"] },
    { label: "Warehouse", icon: Warehouse, roles: ["Admin", "Technician", "Auditor"] },
    { label: "Inventory", icon: Package, roles: ["Admin", "Technician", "Auditor"] },
    { label: "Activity", icon: Activity, roles: ["Admin", "Technician", "Auditor"] },
    { label: "Auditor", icon: ChartNoAxesCombined, roles: ["Admin", "Auditor"] },
    { label: "Settings", icon: Settings, roles: ["Admin"] },
  ];

  const visibleNavigation = navigation.filter((item) =>
    item.roles.includes(userRole)
  );

  if (!token) {
    return (
      <div className="login-screen">
        <div className="login-card">
          <div className="login-brand">
            <div className="login-logo">W</div>
            <div>
              <h1>Warehouse</h1>
              <p>Management System</p>
            </div>
          </div>

          <div className="login-heading">
            <h2>Welcome back</h2>
            <p>Sign in to your warehouse workspace.</p>
          </div>

          <form onSubmit={handleLogin} className="login-form">
            <label htmlFor="login-username">Username</label>
            <input
              id="login-username"
              type="text"
              value={loginUsername}
              onChange={(e) => setLoginUsername(e.target.value)}
              placeholder="Enter your username"
              required
            />

            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />

            {loginError && (
              <div className="login-error">{loginError}</div>
            )}

            <button type="submit" disabled={loginSubmitting}>
              {loginSubmitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <div className="login-footer">
            Secure warehouse access
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div
          className="overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <Warehouse size={20} />
          </div>
          <div>
            <div className="brand-name">STACK</div>
            <div className="brand-caption">Warehouse OS</div>
          </div>
          <button
            className="close-sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <div className="nav-section-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          {visibleNavigation.map(({ label, icon: Icon }) => (
            <button
              className={`nav-link ${activePage === label ? "active" : ""}`}
              key={label}
              onClick={() => {
                const path = label === "Overview"
                  ? "/"
                  : `/${label.toLowerCase()}`;
                window.history.pushState({}, "", path);
                setActivePage(label);
                setSidebarOpen(false);
              }}
            >
              <Icon size={17} strokeWidth={1.8} />
              <span>{label}</span>
              {label === "Activity" && (
                <span className="nav-count">
                  {operations.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-spacer" />

        <div className="system-card">
          <div className="system-card-top">
            <span className="system-indicator" />
            <span>System operational</span>
          </div>
          <div className="system-card-caption">
            Connected to warehouse API
          </div>
        </div>

        <div className="user-profile">
          <div className="user-avatar">
            {username ? username.slice(0, 2).toUpperCase() : "AD"}
          </div>

          <div className="user-info">
            <div className="user-name">{username || "Administrator"}</div>
            <div className="user-role">{userRole || "Workspace admin"}</div>
          </div>

          <button
            onClick={handleLogout}
            className="profile-settings"
            title="Logout"
            aria-label="Logout"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button
            className="menu-button"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={20} />
          </button>

          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-separator">/</span>
            <span className="breadcrumb-current">Overview</span>
          </div>

          <div className="topbar-right">
            <div className="search">
              <Search size={15} />
              <input placeholder="Search anything..." />
              <kbd>⌘ K</kbd>
            </div>
            <button
              className="theme-toggle"
              onClick={() =>
                setTheme((current) => (current === "dark" ? "light" : "dark"))
              }
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
              <span>{theme === "dark" ? "Light" : "Dark"}</span>
            </button>
            <div className="topbar-avatar">
              {username ? username.slice(0, 2).toUpperCase() : "AD"}
            </div>
          </div>
        </header>
        <div className="dashboard">
          {activePage === "Settings" ? (
            <section className="activity-page">
              <div className="page-intro">
                <div>
                  <div className="page-eyebrow">ADMINISTRATION</div>
                  <h1>User management</h1>
                  <p>Manage warehouse accounts, roles and access.</p>
                </div>
              </div>

              <section className="surface activity-surface">
                <div className="surface-header">
                  <div>
                    <h2>Users</h2>
                    <p>Warehouse system accounts</p>
                  </div>

                  <button
                    className="primary-button"
                    onClick={() => {
                      setCreateUserError("");
                      setCreateUserMessage("");
                      setCreateUserOpen(true);
                    }}
                  >
                    + Create user
                  </button>
                </div>

                <div className="detail-empty">
                  {createUserOpen && (
                    <div className="create-user-panel">
                      <form onSubmit={handleCreateUser}>
                        <h3>Create warehouse user</h3>

                        {createUserError && (
                          <div className="error-message">{createUserError}</div>
                        )}

                        <div className="create-user-fields">
                          <label>
                            Username
                            <input
                              value={newUsername}
                              onChange={(e) => setNewUsername(e.target.value)}
                              placeholder="Enter username"
                              required
                            />
                          </label>

                          <label>
                            Email
                            <input
                              type="email"
                              value={newEmail}
                              onChange={(e) => setNewEmail(e.target.value)}
                              placeholder="Enter email (optional)"
                            />
                          </label>

                          <label>
                            Password
                            <input
                              type="password"
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              placeholder="Minimum 8 characters"
                              minLength={8}
                              required
                            />
                          </label>

                          <label>
                            Role
                            <select
                              value={newRole}
                              onChange={(e) => setNewRole(e.target.value)}
                            >
                              <option value="Admin">Admin</option>
                              <option value="Technician">Technician</option>
                              <option value="Auditor">Auditor</option>
                            </select>
                          </label>
                        </div>

                        <div className="create-user-actions">
                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() => setCreateUserOpen(false)}
                          >
                            Cancel
                          </button>

                          <button
                            type="submit"
                            className="primary-button"
                            disabled={createUserSubmitting}
                          >
                            {createUserSubmitting ? "Creating..." : "Create user"}
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                  {usersError && (
                    <div className="error-message">{usersError}</div>
                  )}
                  {createUserMessage && (
                    <div className="success-message">
                      {createUserMessage}
                    </div>
                  )}

                  {usersLoading ? (
                    <div className="detail-empty">Loading users...</div>
                  ) : (
                    <div className="activity-table-wrap">
                      <table className="activity-table">
                        <thead>
                          <tr>
                            <th>Username</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Actions</th>
                          </tr>
                        </thead>

                        <tbody>
                          {managedUsers.map((managedUser) => (
                            <tr key={managedUser.id}>
                              <td>
                                <strong>{managedUser.username}</strong>
                              </td>
                              <td>{managedUser.email || "—"}</td>
                              <td>
                                <span className="activity-location">
                                  {managedUser.role}
                                </span>
                              </td>
                              <td>
                                <span className="activity-badge load-badge">
                                  {managedUser.is_active ? "Active" : "Inactive"}
                                </span>
                              </td>
                              <td>
                                <div className="user-action-controls">
                                  <select
                                    value={managedUser.role}
                                    onChange={(e) =>
                                      handleUpdateUser(managedUser.id, { role: e.target.value })
                                    }
                                    aria-label={`Change role for ${managedUser.username}`}
                                  >
                                    <option value="Admin">Admin</option>
                                    <option value="Technician">Technician</option>
                                    <option value="Auditor">Auditor</option>
                                  </select>

                                  <button
                                    className="secondary-button"
                                    onClick={() =>
                                      handleUpdateUser(managedUser.id, {
                                        is_active: !managedUser.is_active,
                                      })
                                    }
                                    disabled={managedUser.username === username}
                                  >
                                    {managedUser.is_active ? "Deactivate" : "Activate"}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </section>
            </section>
          ) : activePage === "Auditor" ? (
            <section className="activity-page">
              <div className="page-intro">
                <div>
                  <div className="page-eyebrow">WAREHOUSE ANALYTICS</div>
                  <h1>Auditor dashboard</h1>
                  <p>Review storage utilization and daily warehouse capacity snapshots.</p>
                </div>
                <div className="live-status">
                  <span className="live-dot" />
                  Audit data
                </div>
              </div>

              {auditorError && (
                <div className="error-message">{auditorError}</div>
              )}

              <section className="metrics-grid">
                <div className="metric-card">
                  <div className="metric-top">
                    <span className="metric-label">TOTAL CAPACITY</span>
                    <div className="metric-icon purple-icon">
                      <Warehouse size={18} />
                    </div>
                  </div>
                  <div className="metric-value">{capacity}</div>
                  <div className="metric-foot">
                    <span className="metric-muted">Storage locations</span>
                  </div>
                </div>

                <div className="metric-card">
                  <div className="metric-top">
                    <span className="metric-label">OCCUPIED</span>
                    <div className="metric-icon red-icon">
                      <Box size={18} />
                    </div>
                  </div>
                  <div className="metric-value">{occupied}</div>
                  <div className="metric-foot">
                    <span className="metric-muted">{occupancy}% utilization</span>
                  </div>
                </div>

                <div className="metric-card">
                  <div className="metric-top">
                    <span className="metric-label">AVAILABLE</span>
                    <div className="metric-icon green-icon">
                      <Package size={18} />
                    </div>
                  </div>
                  <div className="metric-value">{available}</div>
                  <div className="metric-foot">
                    <span className="metric-muted">Free storage locations</span>
                  </div>
                </div>

                <div className="metric-card">
                  <div className="metric-top">
                    <span className="metric-label">UTILIZATION</span>
                    <div className="metric-icon blue-icon">
                      <Activity size={18} />
                    </div>
                  </div>
                  <div className="metric-value">{occupancy}%</div>
                  <div className="metric-foot">
                    <span className="metric-muted">Current occupancy</span>
                  </div>
                </div>
              </section>

              <section className="surface activity-surface">
                <div className="surface-header">
                  <div>
                    <h2>7-day occupancy history</h2>
                    <p>Daily warehouse capacity snapshots</p>
                  </div>
                </div>

                {auditorLoading && occupancyHistory.length === 0 ? (
                  <div className="detail-empty">Loading occupancy data...</div>
                ) : occupancyHistory.length === 0 ? (
                  <div className="detail-empty">
                    No occupancy snapshots have been recorded yet.
                  </div>
                ) : (
                  <div className="auditor-chart-container" style={{ width: "100%", height: 280, paddingTop: 20 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={occupancyHistory.slice(-7)}
                        margin={{ top: 10, right: 12, left: 0, bottom: 10 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                        <XAxis
                          dataKey="snapshot_date"
                          tick={{ fontSize: 12 }}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 12 }}
                        />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="occupied_slots"
                          name="Occupied"
                          stroke="#f87171"
                          fill="#f87171"
                          fillOpacity={0.15}
                        />
                        <Area
                          type="monotone"
                          dataKey="available_slots"
                          name="Available"
                          stroke="#34d399"
                          fill="#34d399"
                          fillOpacity={0.12}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>

              <section className="surface details-surface">
                <div className="surface-header">
                  <div>
                    <h2>Snapshot methodology</h2>
                    <p>How warehouse capacity is recorded</p>
                  </div>
                </div>

                <div className="detail-empty">
                  <p>
                    Occupancy snapshots represent the occupied and available storage
                    locations recorded for a calendar date.
                  </p>
                  <p>
                    Loading and unloading operations update warehouse occupancy.
                    Snapshots are maintained by the backend when warehouse data
                    is recorded or changed.
                  </p>
                  <p>
                    The chart displays the latest 7 available snapshot records.
                    Historical data depends on snapshots actually recorded in the database.
                  </p>
                </div>
              </section>

              <footer className="dashboard-footer">
                <span>STACK · Warehouse Audit</span>
                <span>Snapshot data from warehouse API</span>
              </footer>
            </section>
          ) : activePage === "Activity" ? (
            <section className="activity-page">
              <div className="page-intro">
                <div>
                  <div className="page-eyebrow">AUDIT & OPERATIONS</div>
                  <h1>Operation history</h1>
                  <p>Track every pallet movement in your warehouse.</p>
                </div>

                <div className="live-status">
                  <span className="live-dot" />
                  Live history
                </div>
              </div>

              <div className="surface activity-surface">
                <div className="surface-header">
                  <div>
                    <h2>Recorded operations</h2>
                    <p>{operations.length} total operations</p>
                  </div>
                </div>

                <div className="activity-controls">
                  <div className="search activity-search">
                    <Search size={15} />
                    <input
                      placeholder="Search pallet, product, location or user..."
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                    />
                  </div>

                  <select
                    className="activity-filter"
                    value={historyFilter}
                    onChange={(e) => setHistoryFilter(e.target.value)}
                  >
                    <option value="ALL">All operations</option>
                    <option value="LOAD">Loading</option>
                    <option value="UNLOAD">Unloading</option>
                  </select>
                </div>

                {historyError && (
                  <div className="error-message">{historyError}</div>
                )}

                {historyLoading && operations.length === 0 && (
                  <div className="detail-empty">Loading operation history...</div>
                )}

                {!historyLoading && filteredOperations.length === 0 && (
                  <div className="detail-empty">
                    No operations match your search.
                  </div>
                )}

                {filteredOperations.length > 0 && (
                  <div className="activity-table-wrap">
                    <table className="activity-table">
                      <thead>
                        <tr>
                          <th>Action</th>
                          <th>Pallet</th>
                          <th>Product</th>
                          <th>Quantity</th>
                          <th>Location</th>
                          <th>Performed by</th>
                          <th>Date & time</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredOperations.map((operation) => (
                          <tr key={operation.id}>
                            <td>
                              <span
                                className={`activity-badge ${operation.action === "LOAD"
                                  ? "load-badge"
                                  : "unload-badge"
                                  }`}
                              >
                                {operation.action}
                              </span>
                            </td>

                            <td>
                              <strong>{operation.pallet_number}</strong>
                            </td>

                            <td>{operation.product_name}</td>

                            <td>{operation.quantity}</td>

                            <td>
                              <span className="activity-location">
                                {operation.location}
                              </span>
                            </td>

                            <td>{operation.performed_by || "—"}</td>

                            <td>
                              {new Date(operation.timestamp).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          ) : activePage === "Inventory" ? (
            <section className="activity-page">
              <div className="page-intro">
                <div>
                  <div className="page-eyebrow">WAREHOUSE STOCK</div>
                  <h1>Inventory</h1>
                  <p>Browse pallets currently stored in warehouse locations.</p>
                </div>
                <div className="live-status">
                  <span className="live-dot" />
                  Live inventory
                </div>
              </div>

              <section className="metrics-grid">
                <div className="metric-card">
                  <div className="metric-top">
                    <span className="metric-label">PALLETS IN STORAGE</span>
                    <div className="metric-icon purple-icon">
                      <Package size={18} />
                    </div>
                  </div>
                  <div className="metric-value">{occupiedSlots.length}</div>
                  <div className="metric-foot">
                    <span className="metric-muted">Occupied locations</span>
                  </div>
                </div>

                <div className="metric-card">
                  <div className="metric-top">
                    <span className="metric-label">TOTAL UNITS</span>
                    <div className="metric-icon green-icon">
                      <Box size={18} />
                    </div>
                  </div>
                  <div className="metric-value">
                    {occupiedSlots.reduce(
                      (sum, slot) => sum + (Number(slot.pallet?.quantity) || 0),
                      0
                    )}
                  </div>
                  <div className="metric-foot">
                    <span className="metric-muted">Units stored</span>
                  </div>
                </div>
              </section>

              <section className="surface activity-surface">
                <div className="surface-header">
                  <div>
                    <h2>Stored pallets</h2>
                    <p>Search by pallet, product, barcode or location.</p>
                  </div>
                </div>

                <div className="search activity-search">
                  <Search size={15} />
                  <input
                    placeholder="Search inventory..."
                    value={inventorySearch}
                    onChange={(e) => setInventorySearch(e.target.value)}
                  />
                </div>

                <div className="activity-table-wrap">
                  <table className="activity-table">
                    <thead>
                      <tr>
                        <th>Location</th>
                        <th>Pallet</th>
                        <th>Barcode</th>
                        <th>Product</th>
                        <th>Quantity</th>
                        <th>Destination</th>
                      </tr>
                    </thead>
                    <tbody>
                      {occupiedSlots
                        .filter((slot) => {
                          const pallet = slot.pallet;
                          const query = inventorySearch.toLowerCase().trim();

                          return (
                            !query ||
                            slot.location.toLowerCase().includes(query) ||
                            (pallet?.pallet_number || "").toLowerCase().includes(query) ||
                            (pallet?.barcode || "").toLowerCase().includes(query) ||
                            (pallet?.product_name || "").toLowerCase().includes(query) ||
                            (pallet?.destination || "").toLowerCase().includes(query)
                          );
                        })
                        .map((slot) => (
                          <tr key={slot.location}>
                            <td>
                              <span className="activity-location">
                                {slot.location}
                              </span>
                            </td>
                            <td>
                              <strong>{slot.pallet?.pallet_number || "—"}</strong>
                            </td>
                            <td>{slot.pallet?.barcode || "—"}</td>
                            <td>{slot.pallet?.product_name || "—"}</td>
                            <td>{slot.pallet?.quantity ?? "—"}</td>
                            <td>{slot.pallet?.destination || "—"}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>

                {occupiedSlots.filter((slot) => {
                  const pallet = slot.pallet;
                  const query = inventorySearch.toLowerCase().trim();

                  return (
                    !query ||
                    slot.location.toLowerCase().includes(query) ||
                    (pallet?.pallet_number || "").toLowerCase().includes(query) ||
                    (pallet?.barcode || "").toLowerCase().includes(query) ||
                    (pallet?.product_name || "").toLowerCase().includes(query) ||
                    (pallet?.destination || "").toLowerCase().includes(query)
                  );
                }).length === 0 && (
                    <div className="detail-empty">
                      No stored pallets match your search.
                    </div>
                  )}
              </section>
            </section>
          ) : activePage === "Overview" ? (
            <section className="activity-page">
              <div className="page-intro">
                <div>
                  <div className="page-eyebrow">COMMAND CENTER</div>
                  <h1>Overview</h1>
                  <p>Monitor warehouse performance and operational status.</p>
                </div>
                <div className="live-status">
                  <span className="live-dot" />
                  System operational
                </div>
              </div>

              <section className="metrics-grid">
                <div className="metric-card">
                  <div className="metric-top">
                    <span className="metric-label">TOTAL CAPACITY</span>
                    <div className="metric-icon purple-icon">
                      <Warehouse size={18} />
                    </div>
                  </div>
                  <div className="metric-value">24</div>
                  <div className="metric-foot">
                    <span className="metric-muted">Storage locations</span>
                  </div>
                </div>

                <div className="metric-card">
                  <div className="metric-top">
                    <span className="metric-label">PALLETS STORED</span>
                    <div className="metric-icon green-icon">
                      <Package size={18} />
                    </div>
                  </div>
                  <div className="metric-value">{occupiedSlots.length}</div>
                  <div className="metric-foot">
                    <span className="metric-muted">Currently occupied</span>
                  </div>
                </div>

                <div className="metric-card">
                  <div className="metric-top">
                    <span className="metric-label">AVAILABLE LOCATIONS</span>
                    <div className="metric-icon green-icon">
                      <Box size={18} />
                    </div>
                  </div>
                  <div className="metric-value">{24 - occupiedSlots.length}</div>
                  <div className="metric-foot">
                    <span className="metric-muted">Ready for storage</span>
                  </div>
                </div>

                <div className="metric-card">
                  <div className="metric-top">
                    <span className="metric-label">SHUTTLE STATUS</span>
                    <div className="metric-icon blue-icon">
                      <BatteryCharging size={18} />
                    </div>
                  </div>
                  <div className="metric-value metric-status">
                    {shuttles[0]?.status ?? "Unknown"}
                  </div>
                  <div className="metric-foot">
                    <span className="metric-muted">
                      {shuttles[0]
                        ? `${shuttles[0].battery_level}% battery`
                        : "No shuttle"}
                    </span>
                  </div>
                </div>
              </section>

              <section className="surface activity-surface">
                <div className="surface-header">
                  <div>
                    <h2>Warehouse utilization</h2>
                    <p>Current storage capacity and recent operations.</p>
                  </div>
                </div>

                <div style={{ padding: "8px 0 24px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: "12px",
                      fontSize: "13px",
                    }}
                  >
                    <span className="metric-muted">Storage utilization</span>
                    <strong>{occupiedSlots.length} / 24 locations</strong>
                  </div>

                  <div
                    style={{
                      height: "10px",
                      background: "var(--surface-hover, #242424)",
                      borderRadius: "999px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.min((occupiedSlots.length / 24) * 100, 100)}%`,
                        height: "100%",
                        background: "linear-gradient(90deg, #8b5cf6, #6366f1)",
                        borderRadius: "999px",
                        transition: "width 0.4s ease",
                      }}
                    />
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginTop: "10px",
                      fontSize: "12px",
                    }}
                  >
                    <span className="metric-muted">
                      {24 - occupiedSlots.length} locations available
                    </span>
                    <span className="metric-muted">
                      {Math.round((occupiedSlots.length / 24) * 100)}% occupied
                    </span>
                  </div>
                </div>

                <div className="surface-header">
                  <div>
                    <h2>Recent operations</h2>
                    <p>Latest warehouse activity.</p>
                  </div>
                </div>

                <div className="activity-table-wrap">
                  <table className="activity-table">
                    <thead>
                      <tr>
                        <th>Action</th>
                        <th>Location</th>
                        <th>Pallet</th>
                        <th>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(Array.isArray(history) ? history : []).slice(0, 3).map((item: any, index: number) => (
                        <tr key={item.id ?? index}>
                          <td>
                            <span
                              className={`status-badge ${item.action?.toLowerCase() === "load"
                                ? "status-occupied"
                                : "status-available"
                                }`}
                            >
                              {item.action}
                            </span>
                          </td>
                          <td>{item.location}</td>
                          <td>{item.pallet_number || "—"}</td>
                          <td>
                            {item.timestamp
                              ? new Date(item.timestamp).toLocaleString()
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {(!Array.isArray(history) || history.length === 0) && (
                  <div className="detail-empty">
                    No warehouse operations recorded yet.
                  </div>
                )}
              </section>
            </section>
          ) : (
            <>
              <section className="page-intro">
                <div>
                  <div className="page-eyebrow">OPERATIONS</div>
                  <h1>Warehouse overview</h1>
                  <p>
                    Your warehouse, at a glance. Monitor inventory and
                    storage in real time.
                  </p>
                </div>

                <div className="live-status">
                  <span className="live-dot" />
                  Live monitoring
                </div>
              </section>

              {error && <div className="error-message">{error}</div>}

              {loading && (
                <div className="loading-message">
                  Connecting to warehouse...
                </div>
              )}

              <section className="metrics-grid">
                <div className="metric-card">
                  <div className="metric-top">
                    <span className="metric-label">TOTAL CAPACITY</span>
                    <div className="metric-icon purple-icon">
                      <Warehouse size={18} />
                    </div>
                  </div>
                  <div className="metric-value">{capacity}</div>
                  <div className="metric-foot">
                    <span className="metric-muted">Storage locations</span>
                  </div>
                </div>

                <div className="metric-card">
                  <div className="metric-top">
                    <span className="metric-label">OCCUPIED</span>
                    <div className="metric-icon red-icon">
                      <Box size={18} />
                    </div>
                  </div>
                  <div className="metric-value">{occupied}</div>
                  <div className="metric-foot">
                    <span className="metric-muted">
                      {occupancy}% utilization
                    </span>
                  </div>
                </div>

                <div className="metric-card">
                  <div className="metric-top">
                    <span className="metric-label">AVAILABLE</span>
                    <div className="metric-icon green-icon">
                      <Package size={18} />
                    </div>
                  </div>
                  <div className="metric-value">{available}</div>
                  <div className="metric-foot">
                    <span className="metric-muted">Ready for storage</span>
                  </div>
                </div>

                <div className="metric-card">
                  <div className="metric-top">
                    <span className="metric-label">SHUTTLE STATUS</span>
                    <div className="metric-icon blue-icon">
                      <BatteryCharging size={18} />
                    </div>
                  </div>
                  <div className="metric-value metric-status">
                    {shuttles[0]?.status ?? "Unknown"}
                  </div>
                  <div className="metric-foot">
                    <span className="metric-muted">
                      {shuttles[0]
                        ? `${shuttles[0].battery_level}% battery`
                        : "No shuttle"}
                    </span>
                  </div>
                </div>
              </section>

              <section className="main-grid">
                <div className="surface warehouse-surface">
                  <div className="surface-header">
                    <div>
                      <h2>Warehouse map</h2>
                      <p>Storage overview · 5 × 5 layout</p>
                    </div>
                    <div className="surface-header-right">
                      <span className="live-tag">
                        <span className="live-dot" />
                        LIVE
                      </span>
                    </div>
                  </div>

                  <div className="legend">
                    <div className="legend-item">
                      <span className="legend-dot free-dot" />
                      Available
                    </div>
                    <div className="legend-item">
                      <span className="legend-dot occupied-dot" />
                      Occupied
                    </div>
                    <div className="legend-item">
                      <span className="legend-dot transfer-dot" />
                      Transfer
                    </div>
                  </div>

                  <div className="warehouse-map">
                    {["A", "B", "C", "D", "E"].map((row) => (
                      <div className="map-row" key={row}>
                        <div className="row-marker">{row}</div>

                        {Array.from({ length: 5 }, (_, index) => {
                          const location = `${row}${index + 1}`;
                          const slot = slots.find(
                            (item) => item.location === location
                          );

                          const transfer = location === "A1";
                          const isOccupied = Boolean(slot?.pallet);

                          return (
                            <button
                              key={location}
                              className={`warehouse-slot ${transfer
                                ? "transfer-slot"
                                : isOccupied
                                  ? "occupied-slot"
                                  : "free-slot"
                                }`}
                              onClick={() =>
                                setSelectedSlot(slot ?? null)
                              }
                              aria-label={`${location}, ${transfer
                                ? "transfer point"
                                : isOccupied
                                  ? "occupied"
                                  : "available"
                                }`}
                            >
                              <span className="slot-name">{location}</span>
                              <span className="slot-status">
                                {transfer
                                  ? "TRANSFER"
                                  : isOccupied
                                    ? "OCCUPIED"
                                    : "AVAILABLE"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>

                  <div className="occupancy-section">
                    <div className="occupancy-heading">
                      <span>Storage utilization</span>
                      <span>{occupancy}%</span>
                    </div>

                    <div className="utilization-track">
                      <div
                        className="utilization-fill"
                        style={{ width: `${occupancy}%` }}
                      />
                    </div>

                    <div className="utilization-footer">
                      <span>{occupied} occupied</span>
                      <span>{available} available</span>
                    </div>
                  </div>
                </div>

                <div className="right-stack">
                  {userRole !== "Auditor" && (
                    <div className="surface actions-surface">
                      <div className="surface-header">
                        <div>
                          <h2>Quick actions</h2>
                          <p>Common operations</p>
                        </div>
                      </div>

                      <button
                        className="quick-action load-action"
                        onClick={() => {
                          setLoadError("");
                          setLoadMessage("");
                          setLoadModalOpen(true);
                        }}
                      >
                        <div className="quick-action-icon">
                          <ArrowDownToLine size={18} />
                        </div>
                        <div className="quick-action-content">
                          <strong>Load pallet</strong>
                          <span>Add inventory to storage</span>
                        </div>
                        <span className="action-arrow">↗</span>
                      </button>

                      <button
                        className="quick-action unload-action"
                        onClick={() => {
                          setUnloadError("");
                          setUnloadMessage("");
                          setUnloadLocation("");
                          setUnloadModalOpen(true);
                        }}
                      >
                        <div className="quick-action-icon">
                          <ArrowUpFromLine size={18} />
                        </div>
                        <div className="quick-action-content">
                          <strong>Unload pallet</strong>
                          <span>Remove inventory from storage</span>
                        </div>
                        <span className="action-arrow">↗</span>
                      </button>
                    </div>
                  )}

                  <div className="surface shuttle-surface">
                    <div className="surface-header">
                      <div>
                        <h2>Shuttle</h2>
                        <p>Equipment monitoring</p>
                      </div>
                      <span className="shuttle-indicator" />
                    </div>

                    {shuttles.length ? (
                      shuttles.map((shuttle) => (
                        <div
                          className="shuttle-card"
                          key={shuttle.shuttle_id}
                        >
                          <div className="shuttle-top">
                            <div className="shuttle-avatar">
                              <Activity size={19} />
                            </div>
                            <div className="shuttle-info">
                              <strong>{shuttle.shuttle_id}</strong>
                              <span>{shuttle.status}</span>
                            </div>
                          </div>

                          <div className="battery-heading">
                            <span>Battery level</span>
                            <strong>{shuttle.battery_level}%</strong>
                          </div>

                          <div className="battery-track">
                            <div
                              className="battery-fill"
                              style={{
                                width: `${shuttle.battery_level}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="empty-state">
                        Shuttle data unavailable
                      </div>
                    )}
                  </div>
                </div>
              </section>

              <section className="surface details-surface">
                <div className="surface-header">
                  <div>
                    <h2>Location details</h2>
                    <p>
                      Select a warehouse slot to inspect its contents.
                    </p>
                  </div>
                </div>

                {selectedSlot ? (
                  <div className="location-detail-content">
                    <div className="detail-location">
                      <div className="detail-location-icon">
                        <Warehouse size={20} />
                      </div>
                      <div>
                        <strong>{selectedSlot.location}</strong>
                        <span>
                          {selectedSlot.is_transfer_point
                            ? "Transfer point"
                            : selectedSlot.pallet
                              ? "Occupied location"
                              : "Available location"}
                        </span>
                      </div>
                    </div>

                    {selectedSlot.pallet ? (
                      <div className="pallet-detail-grid">
                        <div>
                          <span>Pallet ID</span>
                          <strong>
                            {selectedSlot.pallet.pallet_number}
                          </strong>
                        </div>
                        <div>
                          <span>Product</span>
                          <strong>
                            {selectedSlot.pallet.product_name}
                          </strong>
                        </div>
                        <div>
                          <span>Barcode</span>
                          <strong>{selectedSlot.pallet.barcode}</strong>
                        </div>
                        <div>
                          <span>Quantity</span>
                          <strong>{selectedSlot.pallet.quantity}</strong>
                        </div>
                        <div>
                          <span>Destination</span>
                          <strong>
                            {selectedSlot.pallet.destination}
                          </strong>
                        </div>
                      </div>
                    ) : (
                      <div className="detail-empty">
                        {selectedSlot.is_transfer_point
                          ? "This is the designated transfer point."
                          : "This slot is currently empty."}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="detail-empty">
                    Click any slot on the warehouse map to view its details.
                  </div>
                )}
              </section>
              <footer className="dashboard-footer">
                <span>STACK · Warehouse Management</span>
                <span>Data refreshes every 3 seconds</span>
              </footer>
            </>
          )}
        </div>
      </main>
      {loadModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!loadSubmitting) setLoadModalOpen(false);
          }}
        >
          <div
            className="glass-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="load-modal-title"
          >
            <div className="modal-header">
              <div>
                <div className="modal-eyebrow">INVENTORY OPERATION</div>
                <h2 id="load-modal-title">Load pallet</h2>
                <p>Add a pallet to a warehouse storage location.</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setLoadModalOpen(false)}
                disabled={loadSubmitting}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleLoadSubmit}>
              <div className="load-form-grid">
                <label className="form-field">
                  <span>Pallet number</span>
                  <input
                    required
                    maxLength={100}
                    placeholder="e.g. PLT-1001"
                    value={loadForm.pallet_number}
                    onChange={(e) =>
                      setLoadForm({
                        ...loadForm,
                        pallet_number: e.target.value,
                      })
                    }
                  />
                </label>

                <label className="form-field">
                  <span>Barcode</span>
                  <input
                    required
                    maxLength={100}
                    placeholder="Scan or enter barcode"
                    value={loadForm.barcode}
                    onChange={(e) =>
                      setLoadForm({
                        ...loadForm,
                        barcode: e.target.value,
                      })
                    }
                  />
                </label>

                <label className="form-field full-field">
                  <span>Product name</span>
                  <input
                    required
                    maxLength={200}
                    placeholder="Product or item name"
                    value={loadForm.product_name}
                    onChange={(e) =>
                      setLoadForm({
                        ...loadForm,
                        product_name: e.target.value,
                      })
                    }
                  />
                </label>

                <label className="form-field">
                  <span>Quantity</span>
                  <input
                    required
                    type="number"
                    min="1"
                    step="1"
                    placeholder="1"
                    value={loadForm.quantity}
                    onChange={(e) =>
                      setLoadForm({
                        ...loadForm,
                        quantity: e.target.value,
                      })
                    }
                  />
                </label>

                <label className="form-field">
                  <span>Destination</span>
                  <input
                    required
                    maxLength={200}
                    placeholder="Destination"
                    value={loadForm.destination}
                    onChange={(e) =>
                      setLoadForm({
                        ...loadForm,
                        destination: e.target.value,
                      })
                    }
                  />
                </label>

                <label className="form-field full-field">
                  <span>Storage location</span>
                  <select
                    required
                    value={loadForm.location}
                    onChange={(e) =>
                      setLoadForm({
                        ...loadForm,
                        location: e.target.value,
                      })
                    }
                  >
                    <option value="">Select an available slot</option>
                    {freeSlots.map((slot) => (
                      <option key={slot.id} value={slot.location}>
                        {slot.location}
                      </option>
                    ))}
                  </select>
                  <small>
                    {freeSlots.length} storage locations available
                  </small>
                </label>
              </div>

              {loadError && (
                <div className="form-alert form-alert-error">
                  {loadError}
                </div>
              )}

              {loadMessage && (
                <div className="form-alert form-alert-success">
                  {loadMessage}
                </div>
              )}

              <div className="modal-footer">
                <button
                  type="button"
                  className="modal-secondary"
                  onClick={() => setLoadModalOpen(false)}
                  disabled={loadSubmitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="modal-primary"
                  disabled={loadSubmitting || freeSlots.length === 0}
                >
                  {loadSubmitting ? "Loading pallet..." : "Confirm loading"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {unloadModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!unloadSubmitting) setUnloadModalOpen(false);
          }}
        >
          <div
            className="glass-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="unload-modal-title"
          >
            <div className="modal-header">
              <div>
                <div className="modal-eyebrow">INVENTORY OPERATION</div>
                <h2 id="unload-modal-title">Unload pallet</h2>
                <p>Remove a pallet from its warehouse location.</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setUnloadModalOpen(false)}
                disabled={unloadSubmitting}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUnloadSubmit}>
              <label className="form-field full-field">
                <span>Occupied storage location</span>

                <select
                  required
                  value={unloadLocation}
                  onChange={(e) => {
                    setUnloadLocation(e.target.value);
                    setUnloadError("");
                  }}
                >
                  <option value="">Select an occupied slot</option>

                  {occupiedSlots.map((slot) => (
                    <option key={slot.id} value={slot.location}>
                      {slot.location} — {slot.pallet?.pallet_number}
                    </option>
                  ))}
                </select>

                <small>
                  {occupiedSlots.length} occupied storage locations
                </small>
              </label>

              {selectedUnloadSlot?.pallet && (
                <div className="unload-pallet-preview">
                  <div className="unload-preview-heading">
                    <Package size={18} />
                    <span>Pallet information</span>
                  </div>

                  <div className="unload-preview-grid">
                    <div className="unload-preview-item">
                      <span>Location</span>
                      <strong>{selectedUnloadSlot.location}</strong>
                    </div>

                    <div className="unload-preview-item">
                      <span>Pallet number</span>
                      <strong>
                        {selectedUnloadSlot.pallet.pallet_number}
                      </strong>
                    </div>

                    <div className="unload-preview-item">
                      <span>Product</span>
                      <strong>
                        {selectedUnloadSlot.pallet.product_name}
                      </strong>
                    </div>

                    <div className="unload-preview-item">
                      <span>Barcode</span>
                      <strong>
                        {selectedUnloadSlot.pallet.barcode}
                      </strong>
                    </div>

                    <div className="unload-preview-item">
                      <span>Quantity</span>
                      <strong>
                        {selectedUnloadSlot.pallet.quantity}
                      </strong>
                    </div>

                    <div className="unload-preview-item">
                      <span>Destination</span>
                      <strong>
                        {selectedUnloadSlot.pallet.destination}
                      </strong>
                    </div>
                  </div>

                  <div className="unload-warning">
                    This pallet will be removed from the selected storage
                    location.
                  </div>
                </div>
              )}

              {occupiedSlots.length === 0 && (
                <div className="form-alert">
                  There are no occupied storage locations to unload.
                </div>
              )}

              {unloadError && (
                <div className="form-alert form-alert-error">
                  {unloadError}
                </div>
              )}

              {unloadMessage && (
                <div className="form-alert form-alert-success">
                  {unloadMessage}
                </div>
              )}

              <div className="modal-footer">
                <button
                  type="button"
                  className="modal-secondary"
                  onClick={() => setUnloadModalOpen(false)}
                  disabled={unloadSubmitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="modal-primary unload-primary"
                  disabled={
                    unloadSubmitting ||
                    !unloadLocation ||
                    occupiedSlots.length === 0
                  }
                >
                  {unloadSubmitting
                    ? "Unloading pallet..."
                    : "Confirm unloading"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;