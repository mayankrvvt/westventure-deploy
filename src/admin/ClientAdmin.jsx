import AdminPasswordField from "./AdminPasswordField";
import { useEffect, useState } from "react";
import { LogOut, RefreshCw, Trash2 } from "lucide-react";
import { clientPortalApi as api } from "../services/clientPortalApi";
import { cad, clientNumber, dateLabel } from "../features/clientPortal/portalFormat";
import "./AdminCareers.css";
import "../features/clientPortal/ClientPortal.css";
import "./ClientAdmin.css";

const sessionKey = "wv_admin_token";
const categories = [
  ["leads", "Leads"], ["calendar", "Calendar"], ["reports", "Monthly Reports"], ["hr-services", "HR Services"],
];
const hrTypes = ["Staffing request", "Candidate shared", "Candidate placed", "Campus talent program"];
const hrStatuses = ["Open", "Requested", "In progress", "Shared", "Placed", "Completed", "On hold"];
const invoiceStatuses = ["Unpaid", "Paid", "Overdue"];

export default function ClientAdmin() {
  const reset = location.pathname.replace(/\/+$/, "") === "/admin/reset-password";
  const [forgot, setForgot] = useState(false);
  const [token, setToken] = useState(() => reset ? "" : sessionStorage.getItem(sessionKey) || "");
  const [clients, setClients] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [workspace, setWorkspace] = useState(null);
  const [invitation, setInvitation] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  function signOut() {
    sessionStorage.removeItem(sessionKey);
    setToken("");
    setClients(null);
    setWorkspace(null);
    setInvitation(null);
    setDeleteTarget(null);
  }

  async function run(action) {
    setBusy(true);
    setError("");
    setNotice("");
    try { await action(); }
    catch (problem) {
      if (token && [401, 403].includes(problem.status)) signOut();
      setError(problem.message);
    } finally { setBusy(false); }
  }

  async function refresh(id = workspace?.client.id) {
    const [list, services, details] = await Promise.all([
      api.adminClients(token), api.services(token), id ? api.adminClient(token, id) : null,
    ]);
    setClients(list);
    setCatalog(services);
    setWorkspace(details);
  }

  useEffect(() => {
    if (token) void run(() => refresh());
  }, [token]);

  function submit(event, action) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const button = event.nativeEvent.submitter?.value;
    return run(() => action(values, form, button));
  }

  if (!token) return <main className="admin-page client-admin-page">
    <div className="admin-login">
      <span className="eyebrow">WEST VENTURES · INTERNAL</span>
      <h1>{reset ? "Choose a new password" : forgot ? "Reset administrator password" : "Admin sign in"}</h1>
      <form className="admin-form" onSubmit={event => submit(event, async (values, form) => {
        const email = values.get("email");
        const password = values.get("password");
        if (reset || forgot) {
          const result = reset ? await api.resetAdmin(new URLSearchParams(location.hash.slice(1)).get("token"), password)
            : await api.forgotAdmin(email);
          if (reset) {
            sessionStorage.removeItem(sessionKey);
            history.replaceState({}, "", location.pathname);
          }
          setNotice(result.message);
          form.reset();
          return;
        }
        const result = await api.adminSignIn({ email, password });
        sessionStorage.setItem(sessionKey, result.token);
        setToken(result.token);
      })}>
        {!reset && <Field label="Email" name="email" type="email" autoComplete="username" required />}
        {!forgot && <AdminPasswordField label={reset ? "New password (10 to 128 characters)" : "Password"} name="password"
          minLength={reset ? 10 : 1} maxLength={128} autoComplete={reset ? "new-password" : "current-password"} required />}
        <button className="btn btn-primary" disabled={busy}>{reset ? "Update password" : forgot ? "Send reset link" : "Sign in"}</button>
      </form>
      <Feedback error={error} notice={notice} />
      <nav className="portal-access"><a href="/lead-portal">Lead Portal</a>
        {forgot || reset ? <a href="/admin/portal">Back to sign in</a>
          : <button className="client-text-link" onClick={() => { setError(""); setForgot(true); }}>Forgot password?</button>}
      </nav>
    </div>
  </main>;

  const client = workspace?.client;
  async function changeClient(action) {
    const result = await action();
    await refresh(client.id);
    setNotice(result.message);
  }

  return <main className="admin-page client-admin-page">
    <div className="container admin-container">
      <header className="admin-header">
        <div><span className="eyebrow">WEST VENTURES · INTERNAL</span><h1>Admin Portal</h1></div>
        <div className="client-admin-header-actions">
          <a href="/admin/leads">Enquiries</a><a href="/admin/careers">Careers</a>
          <button className="admin-secondary" disabled={busy} onClick={() => run(() => refresh())}><RefreshCw size={16} /> Refresh</button>
          <button className="admin-secondary" disabled={busy} onClick={signOut}><LogOut size={16} /> Sign out</button>
        </div>
      </header>
      <Feedback error={error} notice={notice} />
      {!clients && !error && <p role="status">Checking administrator access…</p>}
      {clients && <div className="client-admin-top">
        <section className="admin-panel">
          <h2>Invite a client</h2>
          <form className="admin-form" onSubmit={event => submit(event, async (values, form, delivery) => {
            setInvitation(null);
            const result = await api.inviteClient(token, { ...Object.fromEntries(values), delivery: delivery || "manual" });
            form.reset();
            await refresh(result.clientId);
            if (result.url) {
              setInvitation(result);
              requestAnimationFrame(() => document.getElementById("manual-invitation")?.scrollIntoView({ block: "center" }));
            }
            setNotice(result.message);
          })}>
            <Field label="Company name" name="companyName" maxLength={160} required />
            <div className="admin-two">
              <Field label="Email" name="email" type="email" maxLength={254} required />
              <Field label="Phone" name="phone" type="tel" maxLength={40} required />
            </div>
            <div className="client-admin-header-actions">
              <button className="btn btn-primary" value="manual" disabled={busy}>Create invitation link</button>
              <button className="admin-secondary" value="email" disabled={busy}>Send by email</button>
            </div>
          </form>
        </section>
        <section className="admin-panel">
          <h2>Service catalog</h2>
          <div className="client-chip-list">{catalog.map(name => <span className="client-chip" key={name}>{name}</span>)}</div>
          <form className="admin-form" onSubmit={event => submit(event, async (values, form) => {
            setCatalog(await api.createService(token, values.get("name")));
            setNotice("Service added to the catalog.");
            form.reset();
          })}>
            <Field label="New service name" name="name" maxLength={100} required />
            <button className="admin-secondary" disabled={busy}>Create service</button>
          </form>
        </section>
        <section className="admin-panel client-admin-workspace-list">
          <h2>Client workspaces</h2>
          <div className="client-admin-account-list">
            {clients.map(item => <article className={`client-admin-account ${item.id === client?.id ? "is-selected" : ""}`} key={item.id}>
              <button className="client-admin-client-select" disabled={busy} onClick={() => run(async () => {
                setInvitation(null);
                setDeleteTarget(null);
                setWorkspace(await api.adminClient(token, item.id));
                requestAnimationFrame(() => document.getElementById("client-workspace")?.scrollIntoView({ block: "start" }));
              })}>
                <strong>{clientNumber(item.clientNumber)} · {item.companyName}</strong>
                <span>{item.accessStatus}{item.accessValidUntil ? ` · Until ${dateLabel(item.accessValidUntil)}` : ""}</span>
              </button>
            </article>)}
            {!clients.length && <p>No client accounts yet.</p>}
          </div>
        </section>
      </div>}
      {client && <section key={client.id} id="client-workspace" className="admin-panel client-admin-workspace">
        <div className="admin-panel-heading">
          <div><span className="eyebrow">{clientNumber(client.clientNumber)}</span><h2>{client.companyName}</h2>
            <p>{client.email} · {client.phone}</p></div>
          <div className="client-admin-header-actions">
            <button className="admin-secondary client-admin-delete" disabled={busy}
              onClick={() => setDeleteTarget(client.id)}>Permanently delete client</button>
            <button className="admin-secondary" disabled={busy} onClick={() => {
              setInvitation(null);
              setDeleteTarget(null);
              setWorkspace(null);
            }}>Close client</button>
          </div>
        </div>
        {deleteTarget === client.id && <form className="admin-form client-admin-add-form" onSubmit={event =>
          submit(event, async values => {
            const confirmation = String(values.get("confirmation") || "").trim().toUpperCase();
            if (confirmation !== clientNumber(client.clientNumber)) throw new Error("Enter the client number exactly as shown.");
            const result = await api.deleteClient(token, client.id, confirmation);
            setInvitation(null);
            setDeleteTarget(null);
            setWorkspace(null);
            setClients(list => list.filter(item => item.id !== client.id));
            setNotice(result.message);
          })}>
          <h3>Permanently delete {client.companyName}?</h3>
          <p>This deletes their login, invitation, access history, workspace records, invoices and any retained portal agreements. This cannot be undone.</p>
          <Field label={`Type ${clientNumber(client.clientNumber)} to confirm`} name="confirmation"
            autoComplete="off" autoFocus required />
          <div className="client-admin-header-actions">
            <button className="admin-secondary client-admin-delete" disabled={busy}>Delete permanently</button>
            <button className="admin-secondary" type="button" disabled={busy}
              onClick={() => setDeleteTarget(null)}>Cancel</button>
          </div>
        </form>}
        <div className="client-admin-top">
          <section className="client-admin-add-form">
            <h3>Account access</h3>
            <p>{client.accessStatus}{client.accessValidUntil ? ` · Access valid until ${dateLabel(client.accessValidUntil)} (UTC)` : ""}</p>
            {client.accessStatus === "Invited" ? <>
              <p>{client.invitationExpires ? `Invitation link expires ${new Date(client.invitationExpires).toLocaleString()}` : "No current invitation link."}</p>
              <div className="client-admin-header-actions">
                <button className="admin-secondary" disabled={busy}
                  onClick={() => run(() => changeClient(async () => {
                    setInvitation(null);
                    const result = await api.manageInvitation(token, client.id, "link");
                    setInvitation(result);
                    return result;
                  }))}>Create new link</button>
                <button className="admin-secondary" disabled={busy}
                  onClick={() => run(() => changeClient(() => {
                    setInvitation(null);
                    return api.manageInvitation(token, client.id, "resend");
                  }))}>Resend by email</button>
                <button className="admin-secondary" disabled={busy || !client.invitationExpires}
                  onClick={() => run(() => changeClient(() => {
                    setInvitation(null);
                    return api.manageInvitation(token, client.id, "revoke");
                  }))}>Revoke invitation</button>
              </div>
              {invitation?.clientId === client.id && client.invitationExpires &&
                <InvitationLink key={invitation.url} url={invitation.url} />}
            </> : <form className="admin-form" onSubmit={event => submit(event, async (values, form, button) => {
              const date = button === "custom" ? values.get("date") : "";
              if (button === "custom" && !date) throw new Error("Choose an access valid-until date.");
              await changeClient(() => api.updateAccess(token, client.id, {
                action: client.accessStatus === "Active" ? "extend" : "reactivate",
                date, note: values.get("note"),
              }));
              form.reset();
            })}>
              <Field label="Custom valid-until date (UTC)" name="date" type="date" />
              <Field label="Renewal note (admin only)" name="note" maxLength={500} placeholder="Date paid or reference" />
              <div className="client-admin-header-actions">
                <button className="admin-secondary" value="month" disabled={busy}>{client.accessStatus === "Active" ? "Extend 1 month" : "Reactivate for 1 month"}</button>
                <button className="admin-secondary" value="custom" disabled={busy}>{client.accessStatus === "Active" ? "Extend to custom date" : "Reactivate to custom date"}</button>
                {client.accessStatus !== "Suspended" && <button className="admin-secondary" type="button" disabled={busy}
                  onClick={() => run(() => changeClient(() => api.updateAccess(token, client.id, { action: "suspend" })))}>Suspend access</button>}
              </div>
            </form>}
            <details className="client-admin-history">
              <summary>Access history</summary>
              <ul>{[...client.accessHistory].reverse().map((entry, index) => <li key={index}>
                <strong>{entry.action}</strong> · {new Date(entry.at).toLocaleString()}
                {entry.validUntil && ` · Until ${dateLabel(entry.validUntil)}`}{entry.by && ` · ${entry.by}`}
                {entry.note && <p>{entry.note}</p>}
              </li>)}</ul>
            </details>
          </section>
          <form key={client.services.join("\n")} className="admin-form client-admin-add-form" onSubmit={event => submit(event, values =>
            changeClient(() => api.assignServices(token, client.id, values.getAll("services"))))}>
            <h3>Assigned services</h3>
            <fieldset className="client-admin-checks">
              {catalog.map(name => <label key={name}><input name="services" value={name} type="checkbox" defaultChecked={client.services.includes(name)} /> {name}</label>)}
            </fieldset>
            <button className="admin-secondary" disabled={busy}>Save assigned services</button>
          </form>
        </div>
        <WorkspaceRecords records={workspace.records} busy={busy} submit={submit} run={run}
          save={(values, id) => changeClient(async () => {
            if (id) await api.updateClientRecord(token, id, values);
            else await api.createClientRecord(token, client.id, values);
            return { message: "Record saved." };
          })}
          remove={id => changeClient(() => api.deleteClientRecord(token, id))} />
        <WorkspaceInvoices invoices={workspace.invoices} busy={busy} submit={submit}
          save={(values, id) => changeClient(() => id ? api.updateInvoice(token, id, values) : api.createInvoice(token, client.id, values))} />
        <Feedback error={error} notice={notice} />
      </section>}
    </div>
  </main>;
}

function InvitationLink({ url }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      document.getElementById("manual-invitation-link")?.select();
      setCopied(false);
    }
  }

  return <div id="manual-invitation" className="admin-form">
    <p>Share this link privately with the client. It works once and expires after seven days. Creating another link invalidates it.</p>
    <Field label="Invitation link" id="manual-invitation-link" value={url} readOnly
      onFocus={event => event.currentTarget.select()} />
    <button className="admin-secondary" type="button" onClick={copy}>Copy invitation link</button>
    {copied && <p role="status">Invitation link copied.</p>}
  </div>;
}

function Field({ label, ...props }) {
  return <label className="admin-field"><span>{label}</span><input {...props} /></label>;
}

function Feedback({ error, notice }) {
  return <>{error && <div className="admin-error" role="alert">{error}</div>}
    {notice && <div className="client-feedback is-success" role="status">{notice}</div>}</>;
}

function WorkspaceRecords({ records, busy, submit, run, save, remove }) {
  const [category, setCategory] = useState("leads");
  const [editing, setEditing] = useState(null);
  const [formVersion, setFormVersion] = useState(0);
  const hr = category === "hr-services";

  function edit(record) {
    setEditing(record);
    setCategory(record.category);
    document.getElementById("client-record-form")?.scrollIntoView({ block: "start" });
  }

  return <>
    <form key={`${editing?._id || category}-${formVersion}`} id="client-record-form" className="admin-form client-admin-add-form"
      onSubmit={event => submit(event, async values => {
        await save({ ...Object.fromEntries(values), category }, editing?._id);
        setEditing(null);
        setFormVersion(formVersion + 1);
      })}>
      <h3>{editing ? "Edit workspace record" : "Add workspace record"}</h3>
      <div className="admin-two">
        <label className="admin-field"><span>Section</span><select value={category} disabled={Boolean(editing)} onChange={event => setCategory(event.target.value)}>
          {categories.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select></label>
        {hr ? <label className="admin-field"><span>HR activity</span><select name="programType" defaultValue={editing?.programType}>
          {hrTypes.map(name => <option key={name}>{name}</option>)}
        </select></label> : <Field label="Title" name="title" maxLength={180} defaultValue={editing?.title} required />}
      </div>
      <div className="admin-two">
        {hr ? <label className="admin-field"><span>Status</span><select name="status" defaultValue={editing?.status}>
          {hrStatuses.map(name => <option key={name}>{name}</option>)}
        </select></label> : <Field label="Status" name="status" maxLength={60} defaultValue={editing?.status || "Open"} required />}
        {hr ? <Field label="Positions (required for staffing requests)" name="positions" type="number" min={0} max={500} defaultValue={editing?.positions || 0} />
          : <Field label="Date" name="eventDate" type="date" defaultValue={editing?.eventDate?.slice(0, 10)} required={category === "calendar"} />}
      </div>
      {!hr && <label className="admin-field"><span>Details</span><textarea name="details" rows={3} maxLength={4000} defaultValue={editing?.details} /></label>}
      <div className="client-admin-header-actions">
        <button className="btn btn-primary" disabled={busy}>{editing ? "Save changes" : "Add record"}</button>
        {editing && <button type="button" className="admin-secondary" disabled={busy} onClick={() => setEditing(null)}>Cancel edit</button>}
      </div>
    </form>
    <div className="client-admin-records">
      {categories.map(([id, label]) => <section key={id}>
        <h3>{label}</h3>
        {records.filter(record => record.category === id).map(record => <article className="client-admin-record" key={record._id}>
          <div><strong>{record.title || "Pending migration"}</strong>
            <small>{[record.status, record.programType, record.eventDate && dateLabel(record.eventDate)].filter(Boolean).join(" · ")}</small>
            {record.details && <p>{record.details}</p>}</div>
          <button className="admin-secondary" disabled={busy} onClick={() => edit(record)}>Edit</button>
          <button className="admin-icon-button" disabled={busy} aria-label={`Delete ${record.title || "record"}`}
            onClick={() => { if (confirm("Delete this workspace record?")) void run(async () => {
              await remove(record._id);
              if (editing?._id === record._id) setEditing(null);
            }); }}><Trash2 size={16} /></button>
        </article>)}
      </section>)}
    </div>
  </>;
}

const emptyLine = () => ({ description: "", quantity: 1, unitPrice: "" });
let lineKey = 0;
const newLine = (values = emptyLine()) => ({ ...values, key: ++lineKey });

function WorkspaceInvoices({ invoices, busy, submit, save }) {
  const [editing, setEditing] = useState(null);
  const [lines, setLines] = useState(() => [newLine()]);
  const [tax, setTax] = useState("0.00");
  const [formVersion, setFormVersion] = useState(0);
  function load(invoice) {
    setEditing(invoice);
    setLines(invoice ? invoice.items.map(item => newLine({
      description: item.description, quantity: item.quantity, unitPrice: (item.unitCents / 100).toFixed(2),
    })) : [newLine()]);
    setTax(((invoice?.taxCents || 0) / 100).toFixed(2));
    setFormVersion(formVersion + 1);
  }
  const totalCents = lines.reduce((total, line) => total + Math.round(Number(line.unitPrice) * 100) * Number(line.quantity), 0)
    + Math.round(Number(tax) * 100);
  return <section className="client-admin-invoices">
    <h3>Invoices</h3>
    <form id="client-invoice-form" key={formVersion} className="admin-form client-admin-add-form"
      onSubmit={event => submit(event, async values => {
        const fields = Object.fromEntries(values);
        await save({ ...fields, items: lines, tax, published: values.has("published") }, editing?._id);
        load(null);
      })}>
      <h4>{editing ? `Edit ${editing.invoiceNumber}` : "Create invoice"}</h4>
      <div className="admin-two">
        <Field label="Invoice number" name="invoiceNumber" maxLength={40} pattern="[A-Za-z0-9][A-Za-z0-9_\x2D]{0,39}" defaultValue={editing?.invoiceNumber} required />
        <label className="admin-field"><span>Status</span><select name="status" defaultValue={editing?.status}>
          {invoiceStatuses.map(status => <option key={status}>{status}</option>)}
        </select></label>
        <Field label="Invoice date" name="date" type="date" defaultValue={editing?.date?.slice(0, 10)} required />
        <Field label="Due date" name="dueDate" type="date" defaultValue={editing?.dueDate?.slice(0, 10)} required />
      </div>
      {lines.map((line, index) => {
        const update = (field, value) => setLines(items => items.map(item => item.key === line.key ? { ...item, [field]: value } : item));
        return <fieldset className="client-admin-invoice-line" key={line.key}>
          <legend>Line item {index + 1}</legend>
          <Field label="Description" maxLength={200} required value={line.description} onChange={event => update("description", event.target.value)} />
          <Field label="Quantity" type="number" min={1} max={10000} required value={line.quantity} onChange={event => update("quantity", event.target.value)} />
          <Field label="Unit price (CAD)" type="number" min={0} max={9999999.99} step="0.01" required value={line.unitPrice} onChange={event => update("unitPrice", event.target.value)} />
          <button type="button" className="admin-secondary" disabled={lines.length === 1 || busy} onClick={() => setLines(items => items.filter(item => item.key !== line.key))}>Remove item</button>
        </fieldset>;
      })}
      <button className="admin-secondary" type="button" disabled={busy || lines.length >= 100} onClick={() => setLines(items => [...items, newLine()])}>Add line item</button>
      <div className="admin-two">
        <Field label="Tax (CAD)" type="number" min={0} max={9999999.99} step="0.01" required value={tax} onChange={event => setTax(event.target.value)} />
        <p><strong>Total CAD {cad(totalCents)}</strong></p>
      </div>
      <label className="admin-field"><span>Notes</span><textarea name="notes" rows={3} maxLength={4000} defaultValue={editing?.notes} /></label>
      <label><input name="published" type="checkbox" defaultChecked={editing?.published} /> Publish to client dashboard</label>
      <div className="client-admin-header-actions">
        <button className="btn btn-primary" disabled={busy}>Save invoice</button>
        {editing && <button type="button" className="admin-secondary" disabled={busy} onClick={() => load(null)}>Cancel edit</button>}
      </div>
    </form>
    {invoices.map(invoice => <article className="client-admin-record" key={invoice._id}>
      <div><strong>{invoice.invoiceNumber}</strong><small>{invoice.status} · {invoice.published ? "Published" : "Draft"} · {cad(invoice.totalCents)} CAD · Due {dateLabel(invoice.dueDate)}</small></div>
      <button className="admin-secondary" disabled={busy} onClick={() => {
        load(invoice);
        document.getElementById("client-invoice-form")?.scrollIntoView({ block: "start" });
      }}>Edit invoice</button>
    </article>)}
  </section>;
}
