"use client";

import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { Bell, BriefcaseMedical, CheckCircle2, LogOut, ShieldCheck, TrendingUp, UserRound, Users } from "lucide-react";
import { API_URL, SOCKET_URL } from "./lib/api";

type Props = {
  role: "Provider" | "Admin";
  name: string;
  area: string;
  token: string;
  onLogout: () => void;
  onSwitchRole: () => void;
};

export default function RoleDashboards({ role, name, area, token, onLogout, onSwitchRole }: Props) {
  const [bookings, setBookings] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [providers, setProviders] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [socketStatus, setSocketStatus] = useState("Connecting...");
  const [activeView, setActiveView] = useState<"overview" | "providers" | "customers" | "notifications">("overview");
  const [customers, setCustomers] = useState<any[]>([]);

  useEffect(() => {
    const headers = { Authorization: `Bearer ${token}` };

    const load = async () => {
      const bookingResponse = await fetch(`${API_URL}/bookings`, { headers });
      if (bookingResponse.ok) setBookings((await bookingResponse.json()).bookings || []);

      const notificationResponse = await fetch(`${API_URL}/notifications`, { headers });
      if (notificationResponse.ok) setNotifications((await notificationResponse.json()).notifications || []);

      if (role === "Admin") {
        const [statsResponse, providerResponse, customerResponse] = await Promise.all([
          fetch(`${API_URL}/admin/stats`, { headers }),
          fetch(`${API_URL}/admin/providers`, { headers }),
          fetch(`${API_URL}/admin/customers`, { headers }),
        ]);
        if (statsResponse.ok) setStats(await statsResponse.json());
        if (providerResponse.ok) setProviders((await providerResponse.json()).providers || []);
        if (customerResponse.ok) setCustomers((await customerResponse.json()).customers || []);
      }
    };

    load();

    const socket: Socket = io(SOCKET_URL, { auth: { token } });
    socket.on("connect", () => setSocketStatus("Live"));
    socket.on("disconnect", () => setSocketStatus("Offline"));
    socket.on("booking:new", event => setBookings(current => [event.booking, ...current]));
    socket.on("booking:update", event => {
      setBookings(current => current.map(item => item._id === event.booking._id ? event.booking : item));
      if (role === "Admin") load();
    });
    socket.on("provider:update", () => {
      if (role === "Admin") load();
    });

    return () => { socket.disconnect(); };
  }, [role, token]);

  const updateStatus = async (bookingId: string, status: string) => {
    const response = await fetch(`${API_URL}/bookings/${bookingId}/status`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ status, note: `Updated to ${status}` }),
    });
    if (response.ok) {
      const data = await response.json();
      setBookings(current => current.map(item => item._id === bookingId ? data.booking : item));
    }
  };

  const verifyProvider = async (providerId: string, status: "Verified" | "Rejected") => {
    const response = await fetch(`${API_URL}/providers/${providerId}/verify`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (response.ok) {
      const data = await response.json();
      setProviders(current => current.map(item => item._id === providerId ? data.profile : item));
    }
  };

  const markRead = async () => {
    await fetch(`${API_URL}/notifications/read`, { method: "PATCH", headers: { Authorization: `Bearer ${token}` } });
    setNotifications(current => current.map(item => ({ ...item, read: true })));
  };

  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <div className="brand dashboard-brand"><span className="brand-mark">S</span><span>sahulat</span></div>
        <nav>
          <button className={activeView === "overview" ? "active" : ""} onClick={() => setActiveView("overview")}><TrendingUp size={18} />Overview</button>
          {role === "Provider" && <button className={activeView === "overview" ? "active" : ""} onClick={() => setActiveView("overview")}><BriefcaseMedical size={18} />My jobs</button>}
          {role === "Admin" && <><button className={activeView === "providers" ? "active" : ""} onClick={() => setActiveView("providers")}><Users size={18} />Providers</button><button className={activeView === "customers" ? "active" : ""} onClick={() => setActiveView("customers")}><UserRound size={18} />Customers</button></>}
          <button className={activeView === "notifications" ? "active" : ""} onClick={() => { setActiveView("notifications"); markRead(); }}><Bell size={18} />Notifications</button>
        </nav>
        <button className="dashboard-logout" onClick={onLogout}><LogOut size={17} />Sign out</button>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-header"><div><span>{area} · {role} · {name}</span><h1>{role === "Admin" ? "Marketplace control" : role === "Provider" && name.toLowerCase().includes("dr") ? "Doctor workspace" : "Provider workspace"}</h1></div><div className="dashboard-header-actions"><div className="socket-status"><i className={socketStatus === "Live" ? "live" : ""} />{socketStatus}</div><button className="switch-role-button dashboard-switch" onClick={onSwitchRole}>Switch role</button></div></header>

        {role === "Admin" && stats && (
          <div className="stat-grid"><div><span><BriefcaseMedical size={18} />Bookings</span><strong>{stats.totalBookings}</strong></div><div><span><Users size={18} />Customers</span><strong>{stats.customers}</strong></div><div><span><ShieldCheck size={18} />Providers</span><strong>{stats.providers}</strong></div><div><span><TrendingUp size={18} />Revenue</span><strong>PKR {stats.revenue.toLocaleString()}</strong></div></div>
        )}

        <div className="dashboard-columns">
          {activeView === "overview" && <>
            <section className="dashboard-panel"><div className="dashboard-panel-head"><div><span>{role === "Admin" ? "Marketplace" : "Live work"}</span><h2>{role === "Admin" ? "All bookings" : "Assigned bookings"}</h2></div></div><div className="booking-list">{bookings.length === 0 && <div className="dashboard-empty">No bookings yet.</div>}{bookings.map(booking => <article className="booking-row" key={booking._id}><div><strong>{booking.trackingNumber}</strong><p>{booking.serviceName || "Sahulat service"} · {booking.area}</p></div><span className={`status-pill status-${booking.status?.toLower?.().replaceAll(" ", "-")}`}>{booking.status}</span>{role === "Provider" && <div className="status-actions">{["Accepted","On the way","In Progress","Completed"].map(status => <button key={status} onClick={() => updateStatus(booking._id, status)}>{status}</button>)}</div>}</article>)}</div></section>
            {role === "Provider" ? <section className="dashboard-panel"><div className="dashboard-panel-head"><div><span>Updates</span><h2>Notifications</h2></div></div><div className="notification-list">{notifications.length ? notifications.map(item => <article className={item.read ? "" : "unread"} key={item._id}><strong>{item.title}</strong><p>{item.message}</p></article>) : <div className="dashboard-empty">No notifications.</div>}</div></section> : <section className="dashboard-panel"><div className="dashboard-panel-head"><div><span>Applications</span><h2>Provider verification</h2></div></div><div className="provider-list">{providers.map(provider => <article key={provider._id}><div className="provider-avatar mini"><BriefcaseMedical size={18} /></div><div><strong>{provider.providerName}</strong><p>{provider.category} · {provider.verificationStatus}</p></div>{provider.verificationStatus === "Pending" && <div className="verify-actions"><button onClick={() => verifyProvider(provider._id, "Verified")}><CheckCircle2 size={15} />Verify</button><button className="reject" onClick={() => verifyProvider(provider._id, "Rejected")}>Reject</button></div>}</article>)}</div></section>}</>
          }

          {role === "Admin" && activeView === "providers" && <section className="dashboard-panel full-view"><div className="dashboard-panel-head"><div><span>{area}</span><h2>Provider verification</h2></div></div><div className="provider-list">{providers.map(provider => <article key={provider._id}><div className="provider-avatar mini"><BriefcaseMedical size={18} /></div><div><strong>{provider.providerName}</strong><p>{provider.category} · {provider.areasServed?.join(", ")} · {provider.verificationStatus}</p></div>{provider.verificationStatus === "Pending" && <div className="verify-actions"><button onClick={() => verifyProvider(provider._id, "Verified")}><CheckCircle2 size={15} />Verify</button><button className="reject" onClick={() => verifyProvider(provider._id, "Rejected")}>Reject</button></div>}</article>)}</div></section>}

          {role === "Admin" && activeView === "customers" && <section className="dashboard-panel full-view"><div className="dashboard-panel-head"><div><span>{area}</span><h2>Customer accounts</h2></div></div><div className="provider-list">{customers.map(customer => <article key={customer._id}><div className="provider-avatar mini"><UserRound size={18} /></div><div><strong>{customer.name}</strong><p>{customer.email} · {customer.area}</p></div><strong>PKR {customer.walletBalance}</strong></article>)}</div></section>}

          {activeView === "notifications" && <section className="dashboard-panel full-view"><div className="dashboard-panel-head"><div><span>Updates</span><h2>Notifications</h2></div></div><div className="notification-list">{notifications.length ? notifications.map(item => <article className={item.read ? "" : "unread"} key={item._id}><strong>{item.title}</strong><p>{item.message}</p></article>) : <div className="dashboard-empty">No notifications.</div>}</div></section>}
        </div>
      </section>
    </main>
  );
}
