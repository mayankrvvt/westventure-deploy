import { useEffect, useState } from "react";
import { ArrowRight, BriefcaseBusiness, CalendarDays, FileText, LogOut, RefreshCw, Users } from "lucide-react";
import { clientPortalApi } from "../../services/clientPortalApi";
import { cad, clientNumber, dateLabel } from "./portalFormat";
import "./ClientPortal.css";

const sections = [
  ["services", "Services", BriefcaseBusiness],
  ["leads", "Leads", Users],
  ["calendar", "Calendar", CalendarDays],
  ["reports", "Monthly Reports", FileText],
  ["invoices", "Invoices", FileText],
  ["hr-services", "HR Services", BriefcaseBusiness],
];
const expired = "Your access has expired. Please contact the administrator.";
const sessionKey = "wv_client_token";
const page = location.pathname.replace(/\/+$/, "").split("/").at(-1);
const publicPage = ["forgot-password", "reset-password", "accept-invitation"].includes(page) ? page : "";
const urlToken = new URLSearchParams(location.hash.slice(1)).get("token");

export default function ClientPortal() {
  const [token, setToken] = useState(() => publicPage ? "" : sessionStorage.getItem(sessionKey) || "");
  const [loaded, setLoaded] = useState(null);
  const [checkingDeadline, setCheckingDeadline] = useState(false);
  const data = loaded?.token === token ? loaded.dashboard : null;
  const setData = dashboard => setLoaded({ token, dashboard });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [section, setSection] = useState("services");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [invoiceId, setInvoiceId] = useState("");

  function signOut(message = "") {
    sessionStorage.removeItem(sessionKey);
    setToken("");
    setLoaded(null);
    setCheckingDeadline(false);
    setInvoiceId("");
    setError(message);
    history.replaceState({}, "", "/client/login");
  }

  function handleError(problem) {
    if (token && [401, 403].includes(problem.status)) signOut(problem.message);
    else setError(problem.message);
  }

  useEffect(() => {
    if (!token) return;
    let live = true;
    async function refresh() {
      try {
        const dashboard = await clientPortalApi.dashboard(token);
        if (live) setData(dashboard);
      } catch (problem) {
        if (live) handleError(problem);
      }
    }
    void refresh();
    const interval = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      live = false;
      clearInterval(interval);
      window.removeEventListener("focus", refresh);
    };
  }, [token]);

  const validUntil = data?.accessValidUntil;
  useEffect(() => {
    if (!token || !validUntil) return;
    const remaining = Date.parse(validUntil) - Date.now();
    // The regular status check covers expiry dates beyond the browser timer limit.
    if (remaining > 2147483647) return;
    let live = true;
    const timer = setTimeout(async () => {
      setCheckingDeadline(true);
      try {
        const dashboard = await clientPortalApi.dashboard(token);
        if (live) setData(dashboard);
      } catch (problem) {
        if (live) signOut(problem.status === 403 ? problem.message : expired);
      } finally {
        if (live) setCheckingDeadline(false);
      }
    }, Math.max(remaining, 0));
    return () => {
      live = false;
      clearTimeout(timer);
      setCheckingDeadline(false);
    };
  }, [token, validUntil]);

  async function perform(action) {
    setBusy(true);
    setError("");
    try { await action(); }
    catch (problem) { handleError(problem); }
    finally { setBusy(false); }
  }

  async function authenticate(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    await perform(async () => {
      const email = values.get("email");
      const password = values.get("password");
      if (publicPage) {
        const result = publicPage === "accept-invitation" ? await clientPortalApi.acceptInvitation(urlToken, password)
          : publicPage === "reset-password" ? await clientPortalApi.resetPassword(urlToken, password)
          : await clientPortalApi.forgotPassword(email);
        if (publicPage !== "forgot-password") {
          sessionStorage.removeItem(sessionKey);
          history.replaceState({}, "", location.pathname);
        }
        form.reset();
        setNotice(result.message);
        return;
      }
      const result = await clientPortalApi.signIn({ email, password });
      sessionStorage.setItem(sessionKey, result.token);
      history.replaceState({}, "", "/client/dashboard");
      setToken(result.token);
      form.reset();
    });
  }

  if (!token) {
    const emailOnly = publicPage === "forgot-password";
    const newPassword = publicPage === "accept-invitation" || publicPage === "reset-password";
    const title = publicPage === "accept-invitation" ? "Activate your account"
      : newPassword ? "Choose a new password" : emailOnly ? "Reset your password" : "Client sign in";
    return <main className="client-portal client-auth-page">
      <div className="client-auth-card">
        <a className="client-wordmark" href="/">WEST VENTURES <span>CLIENT PORTAL</span></a>
        <h1>{title}</h1>
        {(!notice || !newPassword) && <form className="client-form" onSubmit={authenticate}>
          {!newPassword && <label>Email<input name="email" type="email" autoComplete="email" required /></label>}
          {!emailOnly && <label>{newPassword ? "New password (10 to 128 characters)" : "Password"}
            <input name="password" type="password" minLength={newPassword ? 10 : 1} maxLength={128}
              autoComplete={newPassword ? "new-password" : "current-password"} required />
          </label>}
          <button className="btn btn-primary" disabled={busy}>
            {emailOnly ? "Send reset link" : newPassword ? "Set password" : "Sign in"} <ArrowRight size={16} />
          </button>
        </form>}
        <Feedback error={error} notice={notice} />
        <div className="client-auth-switch">
          <a href="/lead-portal">Lead Portal</a> · {publicPage ? <a href="/client/login">Sign in</a>
            : <a href="/client/forgot-password">Forgot password?</a>}
        </div>
      </div>
    </main>;
  }

  if (!data || checkingDeadline) return <main className="client-portal client-auth-page">
    <div className="client-auth-card">
      <p role="status">{error ? "Your workspace is unavailable." : "Loading your workspace…"}</p>
      <Feedback error={error} />
      <button className="client-text-link" onClick={() => signOut()}>Sign out</button>
    </div>
  </main>;

  const records = data.records.filter(record => record.category === section);
  const statuses = [...new Set(records.map(record => record.status))].sort();
  const visible = section === "leads" ? records.filter(record =>
    (!status || record.status === status) &&
    `${record.title} ${record.details || ""}`.toLowerCase().includes(search.trim().toLowerCase())) : records;
  const invoice = data.invoices.find(item => item._id === invoiceId);
  const label = sections.find(([id]) => id === section)[1];

  async function verifyInvoice(id, action) {
    await perform(async () => {
      const dashboard = await clientPortalApi.dashboard(token);
      const current = dashboard.invoices.find(item => item._id === id);
      setData(dashboard);
      if (!current) throw new Error("Invoice is no longer available.");
      if (sessionStorage.getItem(sessionKey) === token) await action(current);
    });
  }

  function download(current) {
    return perform(async () => {
      const blob = await clientPortalApi.invoicePdf(token, current._id);
      if (sessionStorage.getItem(sessionKey) !== token) return;
      const url = URL.createObjectURL(blob);
      const link = Object.assign(document.createElement("a"), { href: url, download: `invoice-${current.invoiceNumber}.pdf` });
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    });
  }

  return <main className="client-portal client-portal-shell">
    <header className="client-topbar">
      <a className="client-wordmark" href="/">WEST VENTURES <span>CLIENT PORTAL</span></a>
      <div className="client-topbar-actions"><button onClick={() => signOut()}><LogOut size={15} /> Sign out</button></div>
    </header>
    <div className={`client-dashboard${section === "invoices" && invoice ? " client-dashboard-printable" : ""}`}>
      <div className="client-dashboard-heading">
        <div><h1>{data.companyName}</h1><p>{clientNumber(data.clientNumber)} · Access valid until {dateLabel(validUntil)} (UTC)</p></div>
        <button className="client-refresh" disabled={busy} onClick={() => perform(async () => setData(await clientPortalApi.dashboard(token)))}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>
      <div className="client-dashboard-layout">
        <nav className="client-section-nav" aria-label="Client dashboard sections">
          {sections.map(([id, title, Icon]) => <button key={id} className={section === id ? "is-active" : ""}
            aria-current={section === id ? "page" : undefined} onClick={() => { setSection(id); setError(""); }}>
            <Icon size={17} /> {title}
          </button>)}
        </nav>
        <section className="client-data-panel">
          <div className="client-data-heading"><h2>{label}</h2></div>
          <Feedback error={error} />
          {section === "services" && <div className="client-chip-list">{data.services.length
            ? data.services.map(service => <span className="client-chip" key={service}>{service}</span>)
            : <p>No services assigned.</p>}</div>}
          {section === "leads" && <div className="client-form client-form-row client-lead-filters">
            <label>Search leads<input type="search" value={search} onChange={event => setSearch(event.target.value)} /></label>
            <label>Status<select value={status} onChange={event => setStatus(event.target.value)}><option value="">All statuses</option>
              {statuses.map(value => <option key={value}>{value}</option>)}</select></label>
          </div>}
          {section === "calendar" && <Calendar records={records} />}
          {section === "invoices" && <div className="client-record-list">
            {!data.invoices.length && <p>No published invoices.</p>}
            {data.invoices.map(item => <article className="client-record-card client-invoice-card" key={item._id}>
              <div><h3>{item.invoiceNumber}</h3><p>Due {dateLabel(item.dueDate)} · {cad(item.totalCents)} CAD · {item.status}</p></div>
              <button className="client-refresh" disabled={busy} onClick={() => verifyInvoice(item._id, () => setInvoiceId(item._id))}>View invoice</button>
            </article>)}
            {invoice && <>
              <div className="client-invoice-actions">
                <button className="client-refresh" disabled={busy} onClick={() => download(invoice)}>Download PDF</button>
                <button className="client-refresh" disabled={busy} onClick={() => verifyInvoice(invoice._id, () => requestAnimationFrame(() => window.print()))}>Print</button>
                <button className="client-refresh" onClick={() => setInvoiceId("")}>Close invoice</button>
              </div>
              <Invoice invoice={invoice} client={data} />
            </>}
          </div>}
          {["leads", "hr-services", "reports"].includes(section) && <div className="client-record-list">
            {visible.length ? visible.map(record => <RecordCard key={record._id} record={record} />) : <p>No entries found.</p>}
          </div>}
        </section>
      </div>
    </div>
  </main>;
}

function Feedback({ error, notice }) {
  return <>{error && <div className="client-feedback is-error" role="alert">{error}</div>}
    {notice && <div className="client-feedback is-success" role="status">{notice}</div>}</>;
}

function RecordCard({ record }) {
  return <article className="client-record-card">
    <div><h3>{record.title}</h3>{record.details && <p>{record.details}</p>}
      {(record.programType || record.positions > 0) && <small>
        {[record.programType, record.positions > 0 && `${record.positions} positions`].filter(Boolean).join(" · ")}
      </small>}
      {record.amount != null && <small>{cad(Math.round(record.amount * 100))} CAD</small>}
    </div>
    <span className="client-record-status">{record.status}</span>
    {record.eventDate && <time dateTime={dateLabel(record.eventDate)}>{dateLabel(record.eventDate)}</time>}
  </article>;
}

function Calendar({ records }) {
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  });
  const year = month.getUTCFullYear();
  const monthIndex = month.getUTCMonth();
  const days = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const entries = new Map();
  for (const record of records) {
    const key = dateLabel(record.eventDate);
    if (!entries.has(key)) entries.set(key, []);
    entries.get(key).push(record);
  }
  const move = step => setMonth(new Date(Date.UTC(year, monthIndex + step, 1)));
  return <section aria-label="Monthly schedule">
    <div className="client-calendar-heading">
      <button className="client-refresh" onClick={() => move(-1)}>Previous</button>
      <strong>{month.toLocaleDateString("en-CA", { month: "long", year: "numeric", timeZone: "UTC" })}</strong>
      <button className="client-refresh" onClick={() => move(1)}>Next</button>
    </div>
    <div className="client-calendar-scroll"><div className="client-calendar">
      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(name => <strong key={name}>{name}</strong>)}
      {Array.from({ length: month.getUTCDay() }, (_, index) => <span key={`blank-${index}`} />)}
      {Array.from({ length: days }, (_, index) => {
        const date = dateLabel(new Date(Date.UTC(year, monthIndex, index + 1)));
        return <div className="client-calendar-day" key={date}>
          <time dateTime={date}>{index + 1}</time>
          {(entries.get(date) || []).map(record => <details key={record._id}><summary>{record.title}</summary>
            <p>{record.status}</p>{record.details && <p>{record.details}</p>}</details>)}
        </div>;
      })}
    </div></div>
  </section>;
}

function Invoice({ invoice, client }) {
  return <article className="client-invoice" aria-label={`Invoice ${invoice.invoiceNumber}`}>
    <header>
      <strong className="client-invoice-wordmark">WEST VENTURES</strong>
      <p>West Ventures Marketing Inc.<br />BC, Canada<br />westventures.ca · sales@westventures.ca</p>
    </header>
    <h3>Invoice {invoice.invoiceNumber}</h3>
    <p>Bill to {client.companyName} · {clientNumber(client.clientNumber)}</p>
    <p>Issued {dateLabel(invoice.date)} · Due {dateLabel(invoice.dueDate)} · {invoice.status}</p>
    <table>
      <thead><tr><th scope="col">Description</th><th scope="col">Qty</th><th scope="col">Unit price</th><th scope="col">Amount</th></tr></thead>
      <tbody>{invoice.items.map((item, index) => <tr key={index}>
        <td>{item.description}</td><td>{item.quantity}</td><td>{cad(item.unitCents)}</td><td>{cad(item.quantity * item.unitCents)}</td>
      </tr>)}</tbody>
      <tfoot>
        <tr><th scope="row" colSpan={3}>Subtotal</th><td>{cad(invoice.subtotalCents)}</td></tr>
        <tr><th scope="row" colSpan={3}>Tax</th><td>{cad(invoice.taxCents)}</td></tr>
        <tr><th scope="row" colSpan={3}>Total CAD</th><td>{cad(invoice.totalCents)}</td></tr>
      </tfoot>
    </table>
    {invoice.notes && <><h4>Notes</h4><p>{invoice.notes}</p></>}
  </article>;
}
