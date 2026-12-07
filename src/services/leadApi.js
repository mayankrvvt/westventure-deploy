const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5050"
).replace(/\/$/, "");

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch (error) {
    throw new Error(
      "Unable to reach the lead service. Check that the backend is running and VITE_API_URL points to it.",
      { cause: error }
    );
  }

  let data;
  try {
    data = await response.json();
  } catch (error) {
    throw new Error(
      "The lead service returned an invalid response. Check that VITE_API_URL points to the West Ventures backend.",
      { cause: error }
    );
  }

  if (!response.ok) {
    throw new Error(
      data?.message || "Something went wrong. Please try again."
    );
  }

  return data;
}

export const leadApi = {
  async createLead(lead) {
    return request("/api/leads", {
      method: "POST",
      body: JSON.stringify(lead),
    });
  },

  async getAllLeads(token) {
    return request("/api/leads/admin/all", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },

  async updateLead(id, updates, token) {
    return request(`/api/leads/${id}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(updates),
    });
  },

  async deleteLead(id, token) {
    return request(`/api/leads/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },
};