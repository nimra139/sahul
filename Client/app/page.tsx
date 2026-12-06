"use client";

import { useEffect, useState } from "react";
import RoleDashboards from "./RoleDashboards";
import { API_URL, SOCKET_URL } from "./lib/api";
import { io } from "socket.io-client";
import { Bell, ChevronDown, CircleUserRound, Clock3, HeartPulse, GraduationCap, Home as HomeIcon, MapPin, Menu, Search, ShieldCheck, Sparkles, Star, WalletCards, Wrench, Zap, X, ReceiptText, UserRoundCheck, Landmark } from "lucide-react";

const categories = [
  { name: "Home", icon: Wrench, color: "peach" },
  { name: "Health", icon: HeartPulse, color: "mint" },
  { name: "Bills", icon: Landmark, color: "sky" },
  { name: "Education", icon: GraduationCap, color: "yellow" },
];

const services = [
  { name: "AC Repair", category: "Home", price: "2,500", time: "45-60 min", tone: "coral", icon: Zap },
  { name: "Deep Cleaning", category: "Home", price: "3,000", time: "2-4 hours", tone: "teal", icon: Sparkles },
  { name: "GP Consultation", category: "Health", price: "1,000", time: "30 min", tone: "blue", icon: HeartPulse },
  { name: "Home Tutor", category: "Education", price: "3,000", time: "1 hour", tone: "gold", icon: GraduationCap },
];

const providers = [
  { name: "Mahnoor Javed", service: "Deep Cleaning", area: "PECHS, Clifton", rating: "4.9", experience: "7 yrs", initials: "MJ", tone: "rose" },
  { name: "Owais Sheikh", service: "Pest Control", area: "North Nazimabad", rating: "4.8", experience: "18 yrs", initials: "OS", tone: "navy" },
  { name: "Asad Khan", service: "Dental Check-up", area: "DHA, Clifton", rating: "4.7", experience: "5 yrs", initials: "AK", tone: "green" },
];

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState("Home");
  const [search, setSearch] = useState("");
  const [selectedProvider, setSelectedProvider] = useState<any | null>(null);
  const [notice, setNotice] = useState(false);
  const [activePanel, setActivePanel] = useState<"location" | "notifications" | "profile" | "bookings" | "wallet" | "menu" | null>(null);
  const [location, setLocation] = useState("Gulshan-e-Iqbal");
  const [apiProviders, setApiProviders] = useState<Array<{ _id: string; providerName: string; category: string; areasServed: string[]; ratingAvg: number; yearsExperience: number }>>([]);
  const [apiServices, setApiServices] = useState<Array<{ id: string; category: string; name: string; min: number; max: number }>>([]);
  const [token, setToken] = useState("");
  const [apiUser, setApiUser] = useState<{ name: string; role: string; walletBalance: number; area?: string } | null>(null);
  const [customerBookings, setCustomerBookings] = useState<any[]>([]);
  const [loginEmail, setLoginEmail] = useState("customer@sahulat.pk");
  const [loginPassword, setLoginPassword] = useState("Sahulat@123");
  const [showRegister, setShowRegister] = useState(false);
  const [registerName, setRegisterName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("Sahulat@123");
  const [registerRole, setRegisterRole] = useState("Customer");
  const [providerCategory, setProviderCategory] = useState("Health");
  const [entryStep, setEntryStep] = useState(true);
  const [entryRole, setEntryRole] = useState("Customer");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    const savedToken = localStorage.getItem("sahulat-token");
    const savedUser = localStorage.getItem("sahulat-user");
    if (!savedToken || !savedUser) return;
    try {
      const user = JSON.parse(savedUser);
      if (user?.role && user?.name) {
        setToken(savedToken);
        setApiUser(user);
        setLocation(user.area || "Gulshan-e-Iqbal");
        setEntryStep(false);
      }
    } catch {
      localStorage.removeItem("sahulat-token");
      localStorage.removeItem("sahulat-user");
    }
  }, []);

  useEffect(() => {
    fetch(`${API_URL}/providers?area=${encodeURIComponent(location)}`).then(r => r.json()).then(data => setApiProviders(data.providers || [])).catch(() => undefined);
    fetch(`${API_URL}/services`).then(r => r.json()).then(data => setApiServices(data.services || [])).catch(() => undefined);
  }, [location]);

  useEffect(() => {
    if (!token || apiUser?.role !== "Customer") return;
    const headers = { Authorization: `Bearer ${token}` };
    const loadBookings = () => fetch(`${API_URL}/bookings`, { headers }).then(r => r.ok ? r.json() : { bookings: [] }).then(data => setCustomerBookings(data.bookings || [])).catch(() => setCustomerBookings([]));
    loadBookings();

    const socket = io(SOCKET_URL, { auth: { token } });
    socket.on("booking:update", () => loadBookings());
    socket.on("booking:new", () => loadBookings());
    return () => { socket.disconnect(); };
  }, [token, apiUser]);

  const login = async () => {
    setAuthError("");
    if (!loginEmail.trim() || !loginPassword) {
      setAuthError("Email aur password zaroori hain.");
      return;
    }
    setAuthLoading(true);
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail.trim().toLowerCase(), password: loginPassword, role: entryRole, area: location }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Login failed");
      localStorage.setItem("sahulat-token", data.token);
      localStorage.setItem("sahulat-user", JSON.stringify(data.user));
      setToken(data.token); setApiUser(data.user); setLocation(data.user.area || location); setEntryStep(false); setActivePanel(null); setToastMessage("Signed in successfully");
      setNotice(true);
      if (data.user.role === "Customer") {
        fetch(`${API_URL}/bookings`, { headers: { Authorization: `Bearer ${data.token}` } }).then(r => r.json()).then(result => setCustomerBookings(result.bookings || [])).catch(() => undefined);
      }
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Login failed");
    } finally {
      setAuthLoading(false);
    }
  };

  const register = async () => {
    setAuthError("");
    if (!registerName.trim() || !registerEmail.trim() || !registerPassword) {
      setAuthError("Name, email aur password zaroori hain.");
      return;
    }
    if (registerPassword.length < 6) {
      setAuthError("Password kam az kam 6 characters ka hona chahiye.");
      return;
    }
    setAuthLoading(true);
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: registerName.trim(), email: registerEmail.trim().toLowerCase(), password: registerPassword, role: registerRole, providerCategory, area: location, yearsExperience: 3 }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Registration failed");
      localStorage.setItem("sahulat-token", data.token);
      localStorage.setItem("sahulat-user", JSON.stringify(data.user));
      setToken(data.token); setApiUser(data.user); setLocation(data.user.area || location); setEntryStep(false); setShowRegister(false); setActivePanel(null); setToastMessage("Account created successfully");
      setNotice(true);
      if (data.user.role === "Customer") {
        fetch(`${API_URL}/bookings`, { headers: { Authorization: `Bearer ${data.token}` } }).then(r => r.json()).then(result => setCustomerBookings(result.bookings || [])).catch(() => undefined);
      }
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Registration failed");
    } finally {
      setAuthLoading(false);
    }
  };

  const confirmBooking = async () => {
    if (!selectedProvider || !token) { setActivePanel("profile"); return; }
    const profileId = selectedProvider.profileId || selectedProvider._id;
    if (!profileId) { setToastMessage("Provider profile is not available"); setNotice(true); setSelectedProvider(null); return; }
    const serviceName = selectedProvider.service || selectedProvider.category || "Home Service";
    const category = selectedProvider.category || selectedCategory || "Home Services";
    const serviceId = category === "Health" ? "S007" : category === "Education" ? "S015" : category === "Bills & Top-ups" ? "S011" : "S004";
    const response = await fetch(`${API_URL}/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ providerProfileId: profileId, serviceId, serviceName, category: category === "Home" ? "Home Services" : category, area: location, scheduledFor: "2026-12-08T11:00:00.000Z", quotedPrice: 3500 }),
    });
    if (response.ok) {
      const data = await response.json();
      setCustomerBookings(current => [data.booking, ...current]);
      setToastMessage("Booking request sent successfully");
      setNotice(true);
      const headers = { Authorization: `Bearer ${token}` };
      fetch(`${API_URL}/bookings`, { headers }).then(r => r.json()).then(result => setCustomerBookings(result.bookings || [])).catch(() => undefined);
    } else {
      const data = await response.json().catch(() => ({ message: "Booking failed" }));
      setNotice(false);
      window.alert(data.message || "Booking failed");
    }
    setSelectedProvider(null);
  };

  const payBooking = async (booking: any) => {
    if (!token) return;
    const key = `receipt-${booking._id}-${Date.now()}`;
    const response = await fetch(`${API_URL}/bookings/${booking._id}/pay`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Idempotency-Key": key },
    });
    if (response.ok) {
      setToastMessage("Payment completed successfully");
      setNotice(true);
      const headers = { Authorization: `Bearer ${token}` };
      fetch(`${API_URL}/bookings`, { headers }).then(r => r.json()).then(data => setCustomerBookings(data.bookings || [])).catch(() => undefined);
    } else {
      const data = await response.json().catch(() => ({ message: "Payment failed" }));
      setNotice(false);
      window.alert(data.message || "Payment failed");
    }
  };

  const apiCategoryName = selectedCategory === "Home" ? "Home Services" : selectedCategory === "Bills" ? "Bills & Top-ups" : selectedCategory;
  const dynamicServices = apiServices.length
    ? apiServices.filter(service => service.category === apiCategoryName).map(service => ({ name: service.name, category: selectedCategory, price: service.min.toLocaleString(), time: selectedCategory === "Health" ? "30-60 min" : "Same day", tone: selectedCategory === "Health" ? "blue" : selectedCategory === "Education" ? "gold" : selectedCategory === "Bills" ? "sky" : "coral", icon: selectedCategory === "Health" ? HeartPulse : selectedCategory === "Education" ? GraduationCap : selectedCategory === "Bills" ? Landmark : Wrench }))
    : services;
  const filteredServices = dynamicServices.filter(service => service.category === selectedCategory && (!search || service.name.toLowerCase().includes(search.toLowerCase())));
  const liveProviderForCategory = apiProviders.find(provider => provider.category === apiCategoryName);

  if (entryStep && !apiUser) {
    return (
      <main className="entry-shell">
        <section className="entry-panel">
          <div className="brand entry-brand"><span className="brand-mark">S</span><span>sahulat</span></div>
          <span className="entry-kicker">Welcome to Sahulat</span>
          <h1>How are you<br />using Sahulat?</h1>
          <div className="entry-roles">
            {[{ name: "Customer", text: "Book services" }, { name: "Provider", text: "Manage jobs" }, { name: "Admin", text: "Run marketplace" }].map(role => (
              <button key={role.name} className={entryRole === role.name ? "selected" : ""} onClick={() => setEntryRole(role.name)}><strong>{role.name}</strong><small>{role.text}</small></button>
            ))}
          </div>
          <label className="entry-area">Your area<select value={location} onChange={e => setLocation(e.target.value)}>{["Gulshan-e-Iqbal","DHA","Clifton","PECHS","North Nazimabad","Malir","Korangi","Lyari","Nazimabad","FB Area","Saddar","Gulistan-e-Johar"].map(area => <option key={area}>{area}</option>)}</select></label>
          <button className="entry-next" onClick={() => { setEntryStep(false); setLoginEmail(entryRole === "Admin" ? "admin@sahulat.pk" : entryRole === "Provider" ? "provider@sahulat.pk" : "customer@sahulat.pk"); setRegisterRole(entryRole); setTimeout(() => setActivePanel("profile"), 0); }}>Continue to login</button>
        </section>
        <section className="entry-art"><div><ShieldCheck size={30} /><strong>Everyday services,<br />handled locally.</strong><p>Verified providers across Karachi</p></div></section>
      </main>
    );
  }

  if (apiUser && (apiUser.role === "Admin" || apiUser.role === "Provider")) {
    return <RoleDashboards role={apiUser.role} name={apiUser.name} area={apiUser.area || location} token={token} onLogout={() => { localStorage.removeItem("sahulat-token"); localStorage.removeItem("sahulat-user"); setToken(""); setApiUser(null); setCustomerBookings([]); setEntryStep(true); setEntryRole("Customer"); setActivePanel(null); }} onSwitchRole={() => { localStorage.removeItem("sahulat-token"); localStorage.removeItem("sahulat-user"); setToken(""); setApiUser(null); setCustomerBookings([]); setEntryStep(true); setEntryRole("Customer"); setActivePanel(null); }} />;
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">S</span><span>sahulat</span></div>
        <nav className="desktop-nav"><button className="nav-active" onClick={() => { setActivePanel(null); document.getElementById("services")?.scrollIntoView({ behavior: "smooth" }); }}>Services</button><button onClick={() => setActivePanel("bookings")}>Bookings</button><button onClick={() => setActivePanel("wallet")}>Wallet</button></nav>
        <div className="header-actions">
          <button className="location-button" onClick={() => setActivePanel("location")}><MapPin size={16} /> {location} <ChevronDown size={14} /></button>
          <button className="icon-button" aria-label="Notifications" onClick={() => setActivePanel("notifications")}><Bell size={19} /><span className="notification-dot" /></button>
          <button className="profile-button" onClick={() => setActivePanel("profile")}><CircleUserRound size={22} /><span>{apiUser?.name || "Customer Account"}</span></button>
          <button className="switch-role-button" onClick={() => { localStorage.removeItem("sahulat-token"); localStorage.removeItem("sahulat-user"); setToken(""); setApiUser(null); setCustomerBookings([]); setEntryStep(true); setEntryRole("Customer"); setActivePanel(null); }}><ChevronDown size={14} /> Switch role</button>
          <button className="switch-role-button" onClick={() => { localStorage.removeItem("sahulat-token"); localStorage.removeItem("sahulat-user"); setToken(""); setApiUser(null); setCustomerBookings([]); setEntryStep(true); setEntryRole("Customer"); setActivePanel(null); }}>Sign out</button>
          <button className="menu-button" aria-label="Menu" onClick={() => setActivePanel("menu")}><Menu size={22} /></button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy"><span className="eyebrow"><Sparkles size={14} /> Your city, handled</span><h1>What do you need<br />taken care of?</h1><p>Trusted professionals for every part of your day.</p><div className="search-box"><Search size={20} /><input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === "Enter" && document.getElementById("services")?.scrollIntoView({ behavior: "smooth" })} placeholder="Search services, providers..." /><button aria-label="Search" onClick={() => document.getElementById("services")?.scrollIntoView({ behavior: "smooth" })}><Search size={18} /></button></div></div>
        <div className="hero-art" aria-hidden="true"><div className="art-window"><div className="art-person"><span /></div></div><div className="floating-badge badge-top"><ShieldCheck size={18} /><div><strong>Verified</strong><small>providers</small></div></div><div className="floating-badge badge-bottom"><Clock3 size={18} /><div><strong>On time</strong><small>every time</small></div></div></div>
      </section>

      <section className="content-section"><div className="section-heading"><div><span className="section-kicker">Browse</span><h2>Popular categories</h2></div><button onClick={() => document.getElementById("services")?.scrollIntoView({ behavior: "smooth" })}>View all</button></div><div className="category-grid">{categories.map(({ name, icon: Icon, color }) => (<button key={name} className={`category-card ${selectedCategory === name ? "selected" : ""}`} onClick={() => setSelectedCategory(name)}><span className={`category-icon ${color}`}><Icon size={25} /></span><span><strong>{name}</strong><small>{name === "Home" ? "42 services" : name === "Health" ? "18 services" : name === "Bills" ? "12 services" : "24 tutors"}</small></span></button>))}</div></section>

      <section id="services" className="content-section services-section"><div className="section-heading"><div><span className="section-kicker">Available today</span><h2>{selectedCategory} services</h2></div></div><div className="service-grid">{filteredServices.length ? filteredServices.map(({ name, price, time, tone, icon: Icon }) => (<article className="service-card" key={name}><div className={`service-visual ${tone}`}><Icon size={32} /><span>Popular</span></div><div className="service-info"><h3>{name}</h3><div className="rating"><Star size={14} fill="currentColor" /> 4.8 <span>(120+)</span></div><div className="service-meta"><span>Starts at <strong>PKR {price}</strong></span><small><Clock3 size={13} /> {time}</small></div></div><button onClick={() => setSelectedProvider(liveProviderForCategory ? { _id: liveProviderForCategory._id, name: liveProviderForCategory.providerName, service: liveProviderForCategory.category, area: liveProviderForCategory.areasServed.join(", "), rating: liveProviderForCategory.ratingAvg.toFixed(1), experience: `${liveProviderForCategory.yearsExperience} yrs`, initials: liveProviderForCategory.providerName.split(" ").map(v => v[0]).join("").slice(0, 2), tone: "rose", category: liveProviderForCategory.category } : providers[0])}>Book now</button></article>)) : <div className="empty-state">No services found for this search.</div>}</div></section>

      <section className="content-section provider-section"><div className="section-heading"><div><span className="section-kicker">Top rated</span><h2>Providers near you</h2></div><button onClick={() => setActivePanel("menu")}>View all</button></div><div className="provider-grid">{(apiProviders.length ? apiProviders.map(provider => ({ name: provider.providerName, service: provider.category, area: provider.areasServed.slice(0, 2).join(", "), rating: provider.ratingAvg.toFixed(1), experience: `${provider.yearsExperience} yrs`, initials: provider.providerName.split(" ").map(v => v[0]).join("").slice(0, 2), tone: "rose", _id: provider._id })) : providers).map(provider => (<article className="provider-card" key={`${provider.name}-${provider.area}-${provider.rating}`}><div className={`provider-avatar ${provider.tone}`}>{provider.initials}</div><div className="provider-details"><div className="provider-name"><h3>{provider.name}</h3><ShieldCheck size={16} /></div><p>{provider.service}</p><span className="provider-area"><MapPin size={13} /> {provider.area}</span></div><div className="provider-stat"><Star size={14} fill="currentColor" /><strong>{provider.rating}</strong><small>{provider.experience} exp.</small></div><button onClick={() => setSelectedProvider(provider)}>View</button></article>))}</div></section>

      <nav className="bottom-nav"><button className="active" onClick={() => { setActivePanel(null); window.scrollTo({ top: 0, behavior: "smooth" }); }}><HomeIcon size={20} /><span>Home</span></button><button onClick={() => document.querySelector<HTMLInputElement>(".search-box input")?.focus()}><Search size={20} /><span>Search</span></button><button onClick={() => setActivePanel("bookings")}><ReceiptText size={20} /><span>Bookings</span></button><button onClick={() => setActivePanel("wallet")}><WalletCards size={20} /><span>Wallet</span></button><button onClick={() => setActivePanel("profile")}><CircleUserRound size={20} /><span>Profile</span></button></nav>

      {activePanel && <div className="modal-backdrop" role="dialog" aria-modal="true" onMouseDown={e => e.target === e.currentTarget && setActivePanel(null)}><div className="info-panel"><button className="modal-close" onClick={() => setActivePanel(null)} aria-label="Close"><X size={20} /></button>{activePanel === "location" && <><span className="panel-kicker">Delivery area</span><h2>Choose your location</h2><div className="location-list">{["Gulshan-e-Iqbal","DHA","Clifton","PECHS","North Nazimabad","Malir","Korangi"].map(area => <button key={area} className={location === area ? "selected" : ""} onClick={() => { setLocation(area); setActivePanel(null); }}><MapPin size={16} />{area}</button>)}</div></>}{activePanel === "notifications" && <><span className="panel-kicker">Notifications</span><h2>Recent updates</h2><div className="panel-list"><div><strong>Welcome to Sahulat</strong><p>Your profile is ready. Start by booking a service.</p></div><div><strong>Verified providers nearby</strong><p>Top-rated professionals are available in {location}.</p></div></div></>}{activePanel === "profile" && <><span className="panel-kicker">Customer / Provider account</span><h2>{apiUser ? apiUser.name : "Sign in to Sahulat"}</h2>{apiUser ? <div className="panel-list"><div><strong>{apiUser.role}</strong><p>Logged-in account</p></div><div><strong>{apiUser.area || location}</strong><p>Service area</p></div><div><strong>PKR {apiUser.walletBalance}</strong><p>Sahulat Wallet balance</p></div><button className="logout-button" onClick={() => { localStorage.removeItem("sahulat-token"); localStorage.removeItem("sahulat-user"); setToken(""); setApiUser(null); setCustomerBookings([]); setEntryStep(true); setEntryRole("Customer"); setAuthError(""); setActivePanel(null); }}>Sign out / Switch account</button></div> : showRegister ? <div className="login-form"><label>Full name<input value={registerName} onChange={e => { setRegisterName(e.target.value); setAuthError(""); }} /></label><label>Email<input type="email" value={registerEmail} onChange={e => { setRegisterEmail(e.target.value); setAuthError(""); }} /></label><label>Password<input type="password" value={registerPassword} onChange={e => { setRegisterPassword(e.target.value); setAuthError(""); }} /></label><label>Account type<select value={registerRole} onChange={e => setRegisterRole(e.target.value)}><option>Customer</option><option>Provider</option></select></label>{registerRole === "Provider" && <label>Service category<select value={providerCategory} onChange={e => setProviderCategory(e.target.value)}><option>Health</option><option>Home Services</option><option>Education</option><option>Bills &amp; Top-ups</option></select></label>}{authError && <p className="auth-error" role="alert">{authError}</p>}<button disabled={authLoading} onClick={() => void register()}>{authLoading ? "Signing up..." : "Sign up"}</button><button type="button" className="register-toggle" onClick={() => { setShowRegister(false); setAuthError(""); }}>Back to sign in</button></div> : <div className="login-form"><label>Email<input type="email" value={loginEmail} onChange={e => { setLoginEmail(e.target.value); setAuthError(""); }} /></label><label>Password<input type="password" value={loginPassword} onChange={e => { setLoginPassword(e.target.value); setAuthError(""); }} /></label>{authError && <p className="auth-error" role="alert">{authError}</p>}<button disabled={authLoading} onClick={() => void login()}>{authLoading ? "Signing in..." : "Sign in"}</button><button type="button" className="register-toggle" onClick={() => { setShowRegister(true); setAuthError(""); }}>Sign up</button></div>}</>} {activePanel === "bookings" && <><span className="panel-kicker">My bookings</span><h2>{customerBookings.length ? "Recent activity" : "No bookings yet"}</h2><div className="panel-list">{customerBookings.map(booking => <div key={booking._id} className="booking-panel-row"><strong>{booking.serviceName || "Sahulat service"}</strong><p>{booking.trackingNumber} · {booking.status} · {booking.area}</p>{!booking.receiptPaid && <button className="pay-button" onClick={() => payBooking(booking)}>Pay with Wallet</button>}{booking.receiptPaid && <span className="paid-label">Paid</span>}</div>)}</div></>}{activePanel === "wallet" && <><span className="panel-kicker">Sahulat Wallet</span><h2>PKR 5,000</h2><div className="wallet-actions"><button onClick={() => { setToastMessage("Wallet top-up is coming soon"); setNotice(true); }}>Add money</button><button onClick={() => setActivePanel("bookings")}>View payments</button></div></>}{activePanel === "menu" && <><span className="panel-kicker">Sahulat</span><h2>Menu</h2><div className="menu-list"><button onClick={() => setActivePanel("profile")}>My profile</button><button onClick={() => setActivePanel("bookings")}>My bookings</button><button onClick={() => setActivePanel("wallet")}>Wallet</button><button onClick={() => setActivePanel("notifications")}>Notifications</button></div></>}</div></div>}

      {selectedProvider && <div className="modal-backdrop" role="dialog" aria-modal="true"><div className="booking-modal"><button className="modal-close" onClick={() => setSelectedProvider(null)} aria-label="Close"><X size={20} /></button><div className="modal-provider"><div className={`provider-avatar ${selectedProvider.tone}`}>{selectedProvider.initials}</div><div><span>Booking with</span><h2>{selectedProvider.name}</h2><p><ShieldCheck size={14} /> Verified provider</p></div></div><label>Service<select defaultValue={selectedProvider.service}><option>{selectedProvider.service}</option><option>AC Repair</option><option>Deep Cleaning</option></select></label><div className="modal-fields"><label>Date<input type="date" defaultValue="2026-12-08" /></label><label>Time<select defaultValue="11:00"><option>09:00</option><option>11:00</option><option>15:00</option></select></label></div><label>Area<select defaultValue="Gulshan-e-Iqbal"><option>Gulshan-e-Iqbal</option><option>DHA</option><option>PECHS</option><option>Clifton</option></select></label><div className="booking-total"><span>Estimated price</span><strong>PKR 3,500</strong></div><button className="confirm-button" onClick={confirmBooking}>Confirm booking</button></div></div>}
      {notice && <div className="toast"><UserRoundCheck size={18} /><span>{toastMessage || "Updated successfully"}</span><button onClick={() => { setNotice(false); setToastMessage(""); }}><X size={15} /></button></div>}
    </main>
  );
}
