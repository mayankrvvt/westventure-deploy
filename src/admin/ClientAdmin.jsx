import { useEffect, useMemo, useState } from "react";
import { ArrowDownToLine, LogOut, RefreshCw, Trash2 } from "lucide-react";
import { clientPortalApi } from "../services/clientPortalApi";
import "./AdminCareers.css";
import "../features/clientPortal/ClientPortal.css";
import "./ClientAdmin.css";

const categories = [
  ["leads", "Leads"],
  ["calendar", "Calendar"],
  ["reports", "Monthly Reports"],
  ["invoices", "Invoices"],
  ["hr-services", "HR Services"],
];

const emptyRecord = {
  category: "leads",
  title: "",
  details: "",
  status: "Open",
  positions: "",
  eventDate: "",
  amount: "",
  programType: "",
};

export default function ClientAdmin() {
  const reset = location.pathname.replace(/\/+$/,"") === "/admin/reset-password";
  const [forgot,setForgot] = useState(false);
  const [notice,setNotice] = useState("");
  const [editing,setEditing] = useState("");
  const [verified,setVerified] = useState(false);
  const clearDraft = () => { setEditing(""); setRecordForm(emptyRecord); };
  const [token, setToken] = useState(() => reset ? "" : sessionStorage.getItem("wv_admin_token") || "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [contracts, setContracts] = useState([]);
  const [clients, setClients] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [clientDetails, setClientDetails] = useState(null);
  const [recordForm, setRecordForm] = useState(emptyRecord);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const loadContracts = async (activeToken = token) => {
    if (!activeToken) return;
    setLoading(true);
    setError("");
    try {
      const [data, clientList] = await Promise.all([
        clientPortalApi.adminContracts(activeToken),
        clientPortalApi.adminClients(activeToken),
      ]);
      setVerified(true);
      setContracts(data);
      setClients(clientList);
      if (selectedId) {
        const found = clientList.find((client) => client.id === selectedId);
        if (found) {
          setClientDetails(await clientPortalApi.adminClient(activeToken, selectedId));
        } else {
          setSelectedId("");
          setClientDetails(null);
        }
      }
    } catch (requestError) {
      setError(requestError.message);
      if (!verified || [401,403].includes(requestError.status)) signOut();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContracts();
  }, [token]);

  const visibleContracts = useMemo(
    () => (filter === "all" ? contracts : contracts.filter((item) => item.services.includes(filter))),
    [contracts, filter]
  );

  const signIn = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (forgot || reset) {
        const result = reset ? await clientPortalApi.resetAdmin(new URLSearchParams(location.hash.slice(1)).get("token"),password)
          : await clientPortalApi.forgotAdmin(email);
        setNotice(result.message); setPassword("");
        if (reset) sessionStorage.removeItem("wv_admin_token");
        return;
      }
      const result = await clientPortalApi.adminSignIn({ email, password });
      sessionStorage.setItem("wv_admin_token", result.token);
      setToken(result.token);
      setPassword("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const openClient = async (contract) => {
    if (loading) return;
    clearDraft(); setClientDetails(null);
    setSelectedId(contract.clientId);
    setError("");
    setLoading(true);
    try {
      setClientDetails(await clientPortalApi.adminClient(token, contract.clientId));
      requestAnimationFrame(()=>document.querySelector(".client-admin-add-form")?.scrollIntoView({block:"start"}));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadContract = async (contract) => {
    setLoading(true);
    setError("");
    try {
      const blob = await clientPortalApi.contractPdf(token, contract.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `client-${contract.clientNumber}-contract.pdf`;
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    } catch (requestError) {
      setError(requestError.message);
    } finally { setLoading(false); }
  };

  const addRecord = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const values = {...recordForm, amount:recordForm.amount === "" ? null : Number(recordForm.amount),
        eventDate:recordForm.eventDate || null,positions:Number(recordForm.positions || 0)};
      if (editing) await clientPortalApi.updateClientRecord(token,editing,values);
      else await clientPortalApi.createClientRecord(token, selectedId, values);
      clearDraft();
      setClientDetails(await clientPortalApi.adminClient(token, selectedId));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const editRecord = record => {
    setEditing(record._id);
    setRecordForm(Object.fromEntries(Object.keys(emptyRecord).map(key =>
      [key,key==="eventDate" ? record.eventDate?.slice(0,10) || "" : record[key] ?? ""])));
    document.querySelector(".client-admin-add-form")?.scrollIntoView();
  };

  const removeRecord = async (record) => {
    if (!confirm("Delete this record from the client workspace?")) return;
    setLoading(true);
    setError("");
    try {
      await clientPortalApi.deleteClientRecord(token, record._id);
      if (editing===record._id) clearDraft();
      setClientDetails(await clientPortalApi.adminClient(token, selectedId));
    } catch (requestError) {
      setError(requestError.message);
    } finally { setLoading(false); }
  };

  const signOut = () => {
    sessionStorage.removeItem("wv_admin_token");
    setToken("");
    setVerified(false); setClients([]); clearDraft();
    setContracts([]);
    setClientDetails(null);
    setSelectedId("");
  };

  if (token && !verified) return <main className="client-portal client-auth-page" role="status">Checking administrator access…</main>;
  if (!token) {
    return (
      <main className="admin-page client-admin-page">
        <div className="admin-login">
          <span className="eyebrow">WEST VENTURES · INTERNAL</span>
          <h1>{reset ? "Choose a new password" : forgot ? "Reset administrator password" : "Admin sign in"}</h1>
          <p>Access signed contracts and client workspaces.</p>
          <form onSubmit={signIn} className="admin-form">
            {!reset && <label className="admin-field"><span>Email</span><input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>}
            {!forgot && <label className="admin-field"><span>{reset ? "New password (10 to 128 characters)" : "Password"}</span><input type="password" minLength={reset?10:1} maxLength={128} autoComplete={reset?"new-password":"current-password"} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>}
            {notice && <p role="status">{notice}</p>}
            {error && <div className="admin-error" role="alert">{error}</div>}
            <button className="btn btn-primary" disabled={loading}>{loading ? "Please wait…" : reset ? "Update password" : forgot ? "Send reset link" : "Sign in"}</button>
          </form>
          <nav className="portal-access"><a href="/lead-portal">Lead Portal</a>
            {forgot || reset ? <a href="/admin/portal">Back to sign in</a> :
              <button className="client-text-link" onClick={()=>{setError("");setForgot(true);}}>Forgot password?</button>}
          </nav>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-page client-admin-page">
      <div className="container admin-container">
        <header className="admin-header">
          <div><span className="eyebrow">WEST VENTURES · INTERNAL</span><h1>Client portal</h1><p>{contracts.length} signed {contracts.length === 1 ? "contract" : "contracts"}</p></div>
          <div className="client-admin-header-actions">
            <a href="/admin/leads">Enquiries</a> <a href="/admin/careers">Careers</a>
            <button className="admin-secondary" onClick={() => loadContracts()} disabled={loading}><RefreshCw size={16} /> Refresh</button>
            <button className="admin-secondary" disabled={loading} onClick={signOut}><LogOut size={16} /> Sign out</button>
          </div>
        </header>
        {error && <div className="admin-error" role="alert">{error}</div>}
        <section className="admin-panel client-admin-contracts">
          <div className="admin-panel-heading">
            <div><h2>Signed Contracts</h2><p>Refresh to see new signatures. Agreements signed in the last seven days are marked New.</p></div>
            <select aria-label="Filter by service" value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="all">All services</option>{["Staffing", "Campus Talent", "Lead Generation", "Brand Programs"].map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
          <div className="client-admin-contract-list">
            {visibleContracts.map((contract) => {
              const isNew = Date.now() - new Date(contract.signedAt).getTime() < 7 * 24 * 60 * 60 * 1000;
              return <article className={`client-admin-contract ${selectedId === contract.clientId ? "is-selected" : ""}`} key={contract.id}>
                <button disabled={loading} className="client-admin-client-select" onClick={() => openClient(contract)}>
                  <span><strong>Client {contract.clientNumber}</strong>{isNew && <em>New</em>}</span>
                  <span className="client-admin-company">{contract.companyName}</span>
                  <span className="client-admin-services">{contract.services.length ? contract.services.join(" · ") : "No services selected"}</span>
                  <span className="client-admin-signed">{new Date(contract.signedAt).toLocaleString()} · {contract.status}</span>
                </button>
                <button className="admin-secondary" disabled={loading} onClick={() => downloadContract(contract)} aria-label={`Download Client ${contract.clientNumber} signed contract`}><ArrowDownToLine size={16} /> PDF</button>
              </article>;
            })}
            {!visibleContracts.length && <div className="client-empty-state"><span className="rule" /><p>No signed contracts found.</p></div>}
          </div>
        </section>

        <section className="admin-panel client-admin-workspace-list">
          <div className="admin-panel-heading"><div><h2>Client workspaces</h2><p>Manage records for every registered client.</p></div></div>
          <div className="client-admin-contract-list">
            {clients.map((client) => <article className={`client-admin-contract ${selectedId === client.id ? "is-selected" : ""}`} key={client.id}>
              <button disabled={loading} className="client-admin-client-select" onClick={() => openClient({ clientId: client.id })}>
                <strong>Client {client.clientNumber} · {client.companyName}</strong>
                <span className="client-admin-services">{client.services.join(" · ") || "No services selected"}</span>
                <span className="client-admin-signed">Onboarding: {client.onboardingStatus.replace("_", " ")}</span>
              </button>
            </article>)}
            {!clients.length && <div className="client-empty-state"><span className="rule" /><p>No client accounts yet.</p></div>}
          </div>
        </section>

        {clientDetails && <section className="admin-panel client-admin-workspace">
          <div className="admin-panel-heading">
            <div><span className="eyebrow">CLIENT {clientDetails.client.clientNumber}</span><h2>{clientDetails.client.companyName}</h2><p>{clientDetails.client.services.join(" · ") || "No services selected"} · {clientDetails.client.onboardingStatus}</p></div>
            <button className="admin-secondary" disabled={loading} onClick={() => { clearDraft(); setSelectedId(""); setClientDetails(null); }}>Close client</button>
          </div>
          <form onSubmit={addRecord} className="admin-form client-admin-add-form">
            <h3>{editing ? "Edit record" : "Add to client workspace"}</h3>
            <p>Clients see these entries. Use client numbers and keep company and contact names out of the text.</p>
            <div className="admin-two">
              <label className="admin-field"><span>Section</span><select disabled={!!editing} value={recordForm.category} onChange={(event) => setRecordForm({ ...emptyRecord, category: event.target.value,programType:event.target.value==="hr-services"?"Staffing request":"" })}>{categories.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
              <label className="admin-field"><span>Title / role</span><input required maxLength="180" value={recordForm.title} onChange={(event) => setRecordForm({ ...recordForm, title: event.target.value })} /></label>
            </div>
            <div className="admin-two">
              <label className="admin-field"><span>Status</span><input required maxLength="60" list="statuses" value={recordForm.status} onChange={(event) => setRecordForm({ ...recordForm, status: event.target.value })} /></label>
              <datalist id="statuses">{["Open","Requested","In progress","Shared","Placed","Paid","Completed","On hold"].map(s=><option key={s}>{s}</option>)}</datalist>
              <label className="admin-field"><span>Date</span><input type="date" value={recordForm.eventDate} onChange={e=>setRecordForm({...recordForm,eventDate:e.target.value})}/></label>
            </div>
            {recordForm.category==="invoices" && <label className="admin-field"><span>Amount (CAD)</span><input type="number" min="0" step="0.01" value={recordForm.amount} onChange={e=>setRecordForm({...recordForm,amount:e.target.value})}/></label>}
            {recordForm.category==="hr-services" && <div className="admin-two">
              <label className="admin-field"><span>HR entry</span><select required value={recordForm.programType} onChange={e=>setRecordForm({...recordForm,programType:e.target.value,positions:""})}>
                <option value="">Choose type</option>{["Staffing request","Candidate shared","Candidate placed","Campus talent program"].map(type=><option key={type}>{type}</option>)}
              </select></label>
              {recordForm.programType==="Staffing request" && <label className="admin-field"><span>Positions</span><input required type="number" min="1" max="500" value={recordForm.positions} onChange={e=>setRecordForm({...recordForm,positions:e.target.value})}/></label>}
            </div>}
            <label className="admin-field"><span>Details</span><textarea rows="3" maxLength="4000" value={recordForm.details} onChange={(event) => setRecordForm({ ...recordForm, details: event.target.value })} /></label>
            <button className="btn btn-primary" disabled={loading}>{loading ? "Saving..." : editing ? "Save changes" : "Add record"}</button>
            {editing && <button type="button" disabled={loading} className="admin-secondary" onClick={clearDraft}>Cancel edit</button>}
            {error && <p role="alert">{error}</p>}
          </form>
          <div className="client-admin-records">
            {categories.map(([category, label]) => {
              const records = clientDetails.records.filter((record) => record.category === category);
              return <section key={category}><h3>{label} <span>{records.length}</span></h3>
                {records.map((record) => <article className="client-admin-record" key={record._id}>
                  <div><strong>{record.title}</strong><small>{[record.status,record.programType,record.eventDate?.slice(0,10),record.amount!=null ? "CAD "+record.amount : ""].filter(Boolean).join(" · ")}</small>{record.details && <p>{record.details}</p>}{record.positions > 0 && <small>{record.positions} positions · {record.programType || "Staffing"}</small>}</div>
                  <button disabled={loading} className="admin-secondary" onClick={()=>editRecord(record)}>Edit</button>
                  <button disabled={loading} className="admin-icon-button" aria-label={`Delete ${record.title}`} onClick={() => removeRecord(record)}><Trash2 size={16} /></button>
                </article>)}
                {!records.length && <p className="client-admin-empty">No entries.</p>}
              </section>;
            })}
          </div>
        </section>}
      </div>
    </main>
  );
}
