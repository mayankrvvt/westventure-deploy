import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  FileText,
  LogOut,
  RefreshCw,
  Users,
} from "lucide-react";
import { clientPortalApi } from "../../services/clientPortalApi";
import "./ClientPortal.css";

const serviceOptions = ["Staffing", "Campus Talent", "Lead Generation", "Brand Programs"];
const sections = [
  { id: "leads", label: "Leads", icon: Users },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "reports", label: "Monthly Report", icon: FileText },
  { id: "invoices", label: "Invoices", icon: FileText },
  { id: "hr-services", label: "HR Services", icon: BriefcaseBusiness },
];
function pageFromPath(rawPath) {
  const path = rawPath.replace(/\/+$/, "");
  if (path.endsWith("/signup")) return "signup";
  if (path.endsWith("/forgot-password")) return "forgot";
  if (path.endsWith("/reset-password")) return "reset";
  if (path.endsWith("/contract")) return "contract";
  if (path.endsWith("/welcome")) return "welcome";
  if (path.endsWith("/dashboard")) return "dashboard";
  return "login";
}

function goTo(page) {
  const paths = {
    login: "/client/login",
    signup: "/client/signup",
    forgot: "/client/forgot-password",
    reset: "/client/reset-password",
    contract: "/client/contract",
    welcome: "/client/welcome",
    dashboard: "/client/dashboard",
  };
  window.history.replaceState({}, "", paths[page]);
  window.scrollTo({top:0,behavior:"instant"});
}

export default function ClientPortal() {
  const [page, setPage] = useState(() => pageFromPath(window.location.pathname));
  const [token, setToken] = useState(() => sessionStorage.getItem("wv_client_token") || "");
  const [form, setForm] = useState({
    companyName: "",
    contactPerson: "",
    email: "",
    phone: "",
    password: "",
    services: [],
  });
  const [profile, setProfile] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [section, setSection] = useState("leads");
  const [contractAccepted, setContractAccepted] = useState(false);
  const [signerName, setSignerName] = useState("");
  const [signature, setSignature] = useState("");
  const [staffRequest, setStaffRequest] = useState({ role: "", positions: 1, details: "" });
  const [resetPassword, setResetPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handlePopState = () => {
      const nextPage = pageFromPath(window.location.pathname);
      if (!sessionStorage.getItem("wv_client_token") && ["contract", "welcome", "dashboard"].includes(nextPage)) {
        setPage("login");
        goTo("login");
        return;
      }
      setPage(nextPage);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => { setMessage(""); }, [page]);
  const protectedPage = ["contract","welcome","dashboard"].includes(page);
  const [ready,setReady] = useState("");
  useEffect(() => {
    if (!protectedPage) { setReady(""); return; }
    if (!token) { setPage("login"); goTo("login"); return; }
    let active = true;
    setReady("");
    setError("");
    (async () => {
      const account = await clientPortalApi.profile(token);
      if (!active) return;
      const destination = !account.signed ? "contract" :
        page === "welcome" && sessionStorage.getItem("wv_welcome") === String(account.clientNumber)
          ? "welcome" : "dashboard";
      if (destination !== page) { setPage(destination); goTo(destination); return; }
      const data = page === "dashboard" ? await clientPortalApi.dashboard(token) : null;
      if (!active) return;
      setProfile(page === "dashboard" ? null : account);
      setDashboard(data);
      setReady(page);
    })().catch(err => {
      if (!active) return;
      signOut();
      setError(err.message);
    });
    return () => { active = false; };
  }, [page,token]);

  const runForm = async (event, action) => {
    event.preventDefault();
    if (loading) return;
    setError("");
    setMessage("");
    setLoading(true);
    try {
      await action();
    } catch (requestError) {
      if (requestError.status === 401 && protectedPage) signOut();
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const authenticate = (result) => {
    sessionStorage.setItem("wv_client_token", result.token);
    setToken(result.token);
    sessionStorage.removeItem("wv_welcome");
    setForm(current => ({...current,password:""}));
    setContractAccepted(false); setSignature(""); setSignerName("");
    const destination = result.client.signed ? "dashboard" : "contract";
    setPage(destination); goTo(destination);
  };

  const submitContract = async (event) => {
    await runForm(event, async () => {
      await clientPortalApi.signContract(token, { accepted: contractAccepted, signerName, signature, agreementId:profile.agreement.id });
      sessionStorage.setItem("wv_welcome",String(profile.clientNumber));
      setPage("welcome");
      goTo("welcome");
    });
  };

  const submitStaffRequest = async (event) => {
    await runForm(event, async () => {
      const { record } = await clientPortalApi.requestStaff(token, staffRequest);
      setDashboard((current) => ({
        ...current,
        records: [record, ...(current?.records || [])],
      }));
      setStaffRequest({ role: "", positions: 1, details: "" });
      setMessage("Your staffing request has been sent to the West Ventures team.");
    });
  };

  const signOut = () => {
    sessionStorage.removeItem("wv_client_token");
    sessionStorage.removeItem("wv_welcome");
    setMessage(""); setError(""); setSection("leads"); setReady("");
    setStaffRequest({role:"",positions:1,details:""});
    setToken("");
    setProfile(null);
    setDashboard(null);
    setPage("login");
    goTo("login");
  };

  const visibleRecords = useMemo(
    () => (dashboard?.records || []).filter((record) => record.category === section),
    [dashboard, section]
  );

  if (protectedPage && ready !== page) return <main className="client-portal client-auth-page" role="status">Loading your workspace…</main>;

  if (page === "login" || page === "signup" || page === "forgot" || page === "reset") {
    return (
      <main className="client-portal client-auth-page">
        <div className="client-auth-card">
          <a className="client-wordmark" href="/">WEST VENTURES <span>CLIENT PORTAL</span></a>
          <p className="eyebrow">WEST VENTURES MARKETING INC.</p>
          <h1>{page === "signup" ? "Create your account" : page === "forgot" ? "Reset your password" : page === "reset" ? "Choose a new password" : "Client sign in"}</h1>
          <p className="client-auth-intro">
            {page === "signup"
              ? "Set up your company account to begin your onboarding."
              : page === "forgot" || page === "reset"
                ? "We'll help you securely get back into your client portal."
                : "Sign in to view your services, updates, and onboarding."}
          </p>
          {page === "signup" && (
            <form className="client-form" onSubmit={(event) => runForm(event, async () => {
              const result = await clientPortalApi.signUp(form);
              authenticate(result);
            })}>
              <label>Company name<input required maxLength="160" value={form.companyName} onChange={(event) => setForm({ ...form, companyName: event.target.value })} /></label>
              <label>Contact person<input required maxLength="120" value={form.contactPerson} onChange={(event) => setForm({ ...form, contactPerson: event.target.value })} /></label>
              <div className="client-form-row">
                <label>Email<input type="email" required autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
                <label>Phone<input type="tel" required maxLength="40" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
              </div>
              <label>Password <span className="client-hint">(at least 10 characters)</span><input type="password" minLength="10" maxLength="128" autoComplete="new-password" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
              <fieldset className="client-service-options">
                <legend>Services of interest <span className="client-hint">(optional)</span></legend>
                <div>{serviceOptions.map((service) => <label key={service}><input type="checkbox" checked={form.services.includes(service)} onChange={(event) => setForm((current) => ({ ...current, services: event.target.checked ? [...current.services, service] : current.services.filter((item) => item !== service) }))} />{service}</label>)}</div>
              </fieldset>
              <Feedback error={error} message={message} />
              <button className="btn btn-primary" disabled={loading}>{loading ? "Creating account..." : "Create account"} <ArrowRight size={16} /></button>
            </form>
          )}
          {page === "login" && (
            <form className="client-form" onSubmit={(event) => runForm(event, async () => authenticate(await clientPortalApi.signIn({ email: form.email, password: form.password })))}>
              <label>Email<input type="email" autoComplete="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
              <label>Password<input type="password" autoComplete="current-password" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
              <Feedback error={error} message={message} />
              <button className="btn btn-primary" disabled={loading}>{loading ? "Signing in..." : "Sign in"} <ArrowRight size={16} /></button>
              <button type="button" className="client-text-link" onClick={() => { setPage("forgot"); goTo("forgot"); }}>Forgot password?</button>
            </form>
          )}
          {page === "forgot" && (
            <form className="client-form" onSubmit={(event) => runForm(event, async () => {
              const result = await clientPortalApi.forgotPassword(form.email);
              setMessage(result.message);
            })}>
              <label>Email<input type="email" autoComplete="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
              <Feedback error={error} message={message} />
              <button className="btn btn-primary" disabled={loading}>{loading ? "Sending..." : "Send reset link"} <ArrowRight size={16} /></button>
            </form>
          )}
          {page === "reset" && (
            <form className="client-form" onSubmit={(event) => runForm(event, async () => {
              const result = await clientPortalApi.resetPassword(new URLSearchParams(location.hash.slice(1) || location.search).get("token"), resetPassword);
              setMessage(result.message);
            })}>
              <label>New password<input type="password" minLength="10" maxLength="128" autoComplete="new-password" required value={resetPassword} onChange={(event) => setResetPassword(event.target.value)} /></label>
              <Feedback error={error} message={message} />
              <button className="btn btn-primary" disabled={loading}>{loading ? "Updating..." : "Update password"} <ArrowRight size={16} /></button>
            </form>
          )}
          <div className="client-auth-switch">
            <a href="/lead-portal">Lead Portal</a> · {page !== "login" ? <> <button onClick={() => { setPage("login"); goTo("login"); }}>Sign in</button></> : <>New to West Ventures? <button onClick={() => { setPage("signup"); goTo("signup"); }}>Create an account</button></>}
          </div>
        </div>
      </main>
    );
  }

  if (page === "contract") {
    return (
      <PortalShell clientNumber={profile?.clientNumber} onSignOut={signOut}>
        <div className="client-flow">
          <p className="eyebrow">STEP 1 OF 2 · SERVICE AGREEMENT</p>
          <h1>Review your contract</h1>
          <p className="client-lead"><strong>{profile.companyName}</strong> · Client {profile.clientNumber}</p>
          <p className="client-lead">Please review the terms below and sign to continue with onboarding.</p>
          <div className="client-contract-services"><strong>Services included</strong><div>{(profile?.services || []).length ? profile.services.map((service) => <span className="client-chip" key={service}>{service}</span>) : <span>Services to be confirmed with your onboarding manager.</span>}</div></div>
          <div className="client-contract-scroll" tabIndex="0" aria-label="Contract terms">
            <h2>Terms and conditions</h2>
            <h3>Client rights and responsibilities</h3>
            {profile.agreement.terms.split("\n\n").map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </div>
          <form className="client-sign-form" onSubmit={submitContract}>
            <label className="client-check"><input type="checkbox" checked={contractAccepted} onChange={(event) => setContractAccepted(event.target.checked)} />I have read and agree to the terms and conditions.</label>
            <div className="client-form-row">
              <label>Signer name<input required maxLength="120" value={signerName} onChange={(event) => setSignerName(event.target.value)} /></label>
              <label>Electronic signature (type your full name)<input required maxLength="120" value={signature} onChange={(event) => setSignature(event.target.value)} /></label>
            </div>
            <p className="client-sign-date">We record your typed signature, signing time and IP address with the agreement.</p>
            <p className="client-sign-date">Signing date: {new Date().toLocaleDateString()}</p>
            <Feedback error={error} message={message} />
            <button className="btn btn-primary" disabled={loading || !contractAccepted || !signerName.trim() || !signature.trim()}>{loading ? "Saving contract..." : "Agree & Continue"} <ArrowRight size={16} /></button>
          </form>
        </div>
      </PortalShell>
    );
  }

  if (page === "welcome") {
    return (
      <PortalShell clientNumber={profile?.clientNumber} onSignOut={signOut}>
        <div className="client-welcome">
          <p className="eyebrow">YOUR PARTNERSHIP STARTS HERE</p>
          <h1>Welcome, {profile?.companyName || "Client"}.</h1>
          <p className="client-lead">Your signed services agreement is in place. Here is what happens next.</p>
          <section className="client-welcome-card">
            <h2>Your onboarding procedure</h2>
            <ol>
              <li><span>01</span><div><strong>Confirm your service scope</strong><p>We will review your selected services and confirm requirements, deliverables, and timelines.</p></div></li>
              <li><span>02</span><div><strong>Meet your onboarding manager</strong><p>Your onboarding manager will help you through your process.</p></div></li>
              <li><span>03</span><div><strong>Track everything in your portal</strong><p>Follow leads, calendar updates, reports, invoices, and HR service requests in one place.</p></div></li>
            </ol>
          </section>
          <section className="client-welcome-card">
            <h2>Your contracted services</h2>
            <div className="client-chip-list">{(profile?.services || []).length ? profile.services.map((service) => <span className="client-chip" key={service}>{service}</span>) : <span>To be confirmed with your onboarding manager</span>}</div>
            <p>The agreement covers the selected services. Scope, fees and timelines are confirmed separately in writing.</p>
            <p className="client-sign-date">Agreement signed {profile?.contract?.signedAt ? new Date(profile.contract.signedAt).toLocaleString() : "successfully"}.</p>
          </section>
          <Feedback error={error} message={message} />
          <button className="btn btn-primary" disabled={loading} onClick={() => runForm({ preventDefault() {} }, async () => {
            await clientPortalApi.completeOnboarding(token);
            sessionStorage.removeItem("wv_welcome");
            setPage("dashboard");
            goTo("dashboard");
          })}>{loading ? "Loading dashboard..." : "Continue to Dashboard"} <ArrowRight size={16} /></button>
        </div>
      </PortalShell>
    );
  }

  const currentSection = sections.find((item) => item.id === section) || sections[0];
  return (
    <PortalShell clientNumber={dashboard?.clientNumber} onSignOut={signOut}>
      <div className="client-dashboard">
        <div className="client-dashboard-heading">
          <div><p className="eyebrow">CLIENT PORTAL</p><h1>Client {dashboard?.clientNumber || "—"}</h1><p>Your West Ventures services at a glance.</p></div>
          <button disabled={loading} className="client-refresh" onClick={e => runForm(e,async()=>setDashboard(await clientPortalApi.dashboard(token)))}><RefreshCw size={16} /> Refresh</button>
        </div>
        <div className="client-dashboard-layout">
          <nav className="client-section-nav" aria-label="Client dashboard sections">
            {sections.map(({ id, label, icon: Icon }) => <button key={id} className={section === id ? "is-active" : ""} aria-current={section===id ? "page" : undefined} onClick={() => {setSection(id);setMessage("");setError("");}}><Icon size={17} />{label}</button>)}
          </nav>
          <section className="client-data-panel">
            <div className="client-data-heading"><div><p className="eyebrow">YOUR ACCOUNT</p><h2>{currentSection.label}</h2></div></div>
            <Feedback error={error} message={message} />
            {section === "hr-services" ? (
              <>
                <div className="client-hr-summary">
                  {(dashboard?.services || []).filter((service) => ["Staffing", "Campus Talent"].includes(service)).length
                    ? (dashboard?.services || []).filter((service) => ["Staffing", "Campus Talent"].includes(service)).map((service) => <span className="client-chip" key={service}>{service}</span>)
                    : <p>No staffing or campus talent service is selected yet. Contact your onboarding manager to discuss adding one.</p>}
                </div>
                {["Staffing requests","Candidates shared or placed","Campus talent programs"].map(group => {
                  const rows = visibleRecords.filter(item => hrGroup(item.programType) === group);
                  return <section className="hr-group" key={group}><h3>{group}</h3>
                    <div className="client-record-list">{rows.length ? rows.map(record => <RecordCard key={record._id} record={record}/>) : <p>No entries yet.</p>}</div>
                  </section>;
                })}
                {dashboard?.services.includes("Staffing") ? (
                  <form className="client-request-form" onSubmit={submitStaffRequest}>
                    <h3>Request New Staff</h3>
                    <div className="client-form-row"><label>Role<input required maxLength="180" value={staffRequest.role} onChange={(event) => setStaffRequest({ ...staffRequest, role: event.target.value })} /></label><label>Number of positions<input type="number" min="1" max="500" required value={staffRequest.positions} onChange={(event) => setStaffRequest({ ...staffRequest, positions: event.target.value })} /></label></div>
                    <label>Requirements or notes<textarea rows="3" maxLength="4000" value={staffRequest.details} onChange={(event) => setStaffRequest({ ...staffRequest, details: event.target.value })} /></label>
                    <button className="btn btn-primary" disabled={loading}>{loading ? "Sending request..." : "Submit request"} <ArrowRight size={16} /></button>
                  </form>
                ) : <p className="client-hr-note">To request new staff, contact your onboarding manager about adding Staffing to your services.</p>}
              </>
            ) : <div className="client-record-list">{visibleRecords.map((record) => <RecordCard key={record._id} record={record} />)}{visibleRecords.length === 0 && <EmptyState text={`No ${currentSection.label.toLowerCase()} to show yet.`} />}</div>}
          </section>
        </div>
      </div>
    </PortalShell>
  );
}

function PortalShell({ children, clientNumber, onSignOut }) {
  return (
    <main className="client-portal client-portal-shell">
      <header className="client-topbar">
        <a className="client-wordmark" href="/">WEST VENTURES <span>CLIENT PORTAL</span></a>
        <div className="client-topbar-actions">{clientNumber && <span className="client-number-pill">Client {clientNumber}</span>}<button onClick={onSignOut}><LogOut size={15} />Sign out</button></div>
      </header>
      {children}
    </main>
  );
}

function Feedback({ error, message }) {
  return <>{error && <div className="client-feedback is-error" role="alert">{error}</div>}{message && <div className="client-feedback is-success" role="status">{message}</div>}</>;
}

function hrGroup(type) {
  if (/candidate|placed|shared/i.test(type)) return "Candidates shared or placed";
  if (/campus|program/i.test(type)) return "Campus talent programs";
  return "Staffing requests";
}

function RecordCard({ record }) {
  return <article className="client-record-card">
    <div><h3>{record.title}</h3>{record.details && <p>{record.details}</p>}{record.programType && <small>{record.programType}</small>}{record.amount != null && <small>{Number(record.amount).toLocaleString("en-CA", { style: "currency", currency: "CAD" })}</small>}</div>
    <span className="client-record-status">{record.positions ? `${record.positions} position${record.positions === 1 ? "" : "s"} · ` : ""}{record.status}</span>
    {record.eventDate && <time>{new Date(record.eventDate).toLocaleDateString("en-CA",{timeZone:"UTC"})}</time>}
  </article>;
}

function EmptyState({ text }) {
  return <div className="client-empty-state"><span className="rule" /><p>{text}</p></div>;
}
