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

export const clientPortalApi = {
  signUp: (values) => request("/api/auth/client/signup", jsonBody(values)),
  signIn: (values) => request("/api/auth/client/login", jsonBody(values)),
  forgotPassword: (email) => request("/api/auth/client/forgot-password", jsonBody({ email })),
  resetPassword: (token, password) =>
    request("/api/auth/client/reset-password", jsonBody({ token, password })),
  profile: (token) => request("/api/auth/client/profile", { token }),
  dashboard: (token) => request("/api/client/dashboard", { token }),
  signContract: (token, values) => request("/api/client/contract", { token, ...jsonBody(values) }),
  completeOnboarding: (token) => request("/api/client/onboarding/complete", { token, ...jsonBody({}) }),
  requestStaff: (token, values) => request("/api/client/staffing-requests", { token, ...jsonBody(values) }),
  forgotAdmin: email => request("/api/auth/admin/forgot-password",jsonBody({email})),
  resetAdmin: (token,password) => request("/api/auth/admin/reset-password",jsonBody({token,password})),
  adminSignIn: (values) => request("/api/admin/login", jsonBody(values)),
  adminContracts: (token) => request("/api/admin/portal/contracts", { token }),
  adminClients: (token) => request("/api/admin/portal/clients", { token }),
  adminClient: (token, id) => request(`/api/admin/portal/clients/${id}`, { token }),
  createClientRecord: (token, id, values) =>
    request(`/api/admin/portal/clients/${id}/records`, { token, ...jsonBody(values) }),
  updateClientRecord: (token, id, values) =>
    request(`/api/admin/portal/records/${id}`, { token, method: "PATCH", body: JSON.stringify(values) }),
  deleteClientRecord: (token, id) =>
    request(`/api/admin/portal/records/${id}`, { token, method: "DELETE" }),
  async contractPdf(token, id) {
    const response = await fetch(`${API_URL}/api/admin/portal/contracts/${id}/pdf`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      const error = await response.json().catch(() => { throw new Error("The service is unavailable. Please try again shortly."); });
      throw new Error(error.message || "Unable to download the contract.");
    }
    if (!response.headers.get("content-type")?.includes("application/pdf")) throw new Error("Unable to download the contract.");
    return response.blob();
  },
};
