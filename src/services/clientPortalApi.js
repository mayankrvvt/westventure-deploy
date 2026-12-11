import { API_URL } from "./apiBase";


async function request(path, { token, ...options } = {}) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      signal: AbortSignal.timeout(30000),
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch (error) {
    throw new Error("Unable to reach the West Ventures portal service.", { cause: error });
  }

  const contentType = response.headers.get("content-type") || "";
  if (response.ok && contentType.includes("application/pdf")) return response.blob();
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();
  if (!contentType.includes("application/json") && response.status !== 204) throw new Error("The portal service is unavailable. Please try again shortly.");
  if (!response.ok) {
    throw Object.assign(new Error(data?.message || "The request could not be completed."), {status:response.status});
  }
  return data;
}

function jsonBody(value) {
  return { method: "POST", body: JSON.stringify(value) };
}

const admin = "/api/admin/portal";
const workspace = id => `${admin}/clients/${id}`;
const patch = (token, values) => ({ token, ...jsonBody(values), method: "PATCH" });

export const clientPortalApi = {
  acceptInvitation: (token, password) => request("/api/auth/client/accept-invitation", jsonBody({ token, password })),
  signIn: (values) => request("/api/auth/client/login", jsonBody(values)),
  forgotPassword: (email) => request("/api/auth/client/forgot-password", jsonBody({ email })),
  resetPassword: (token, password) =>
    request("/api/auth/client/reset-password", jsonBody({ token, password })),
  dashboard: token => request("/api/client/dashboard", { token }),
  invoicePdf: (token, id) => request(`/api/client/invoices/${id}/pdf`, { token }),
  forgotAdmin: email => request("/api/auth/admin/forgot-password", jsonBody({ email })),
  resetAdmin: (token, password) => request("/api/auth/admin/reset-password", jsonBody({ token, password })),
  adminSignIn: (values) => request("/api/admin/login", jsonBody(values)),
  adminClients: token => request(`${admin}/clients`, { token }),
  adminClient: (token, id) => request(workspace(id), { token }),
  deleteClient: (token, id, confirmation) =>
    request(workspace(id), { token, ...jsonBody({ confirmation }), method: "DELETE" }),
  inviteClient: (token, values) => request(`${admin}/clients`, { token, ...jsonBody(values) }),
  manageInvitation: (token, id, action) => request(`${workspace(id)}/invitation`, { token, ...jsonBody({ action }) }),
  updateAccess: (token, id, values) => request(`${workspace(id)}/access`, patch(token, values)),
  services: token => request(`${admin}/services`, { token }),
  createService: (token, name) => request(`${admin}/services`, { token, ...jsonBody({ name }) }),
  assignServices: (token, id, services) => request(`${workspace(id)}/services`, patch(token, { services })),
  createClientRecord: (token, id, values) =>
    request(`${workspace(id)}/records`, { token, ...jsonBody(values) }),
  updateClientRecord: (token, id, values) =>
    request(`${admin}/records/${id}`, patch(token, values)),
  deleteClientRecord: (token, id) =>
    request(`${admin}/records/${id}`, { token, method: "DELETE" }),
  createInvoice: (token, id, values) =>
    request(`${workspace(id)}/invoices`, { token, ...jsonBody(values) }),
  updateInvoice: (token, id, values) => request(`${admin}/invoices/${id}`, patch(token, values)),
};
