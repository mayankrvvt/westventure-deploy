import { API_URL } from "./apiBase";


export async function submitContactRequest(payload) {
  let response;

  try {
    response = await fetch(`${API_URL}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      "Unable to reach the contact service. Please try again shortly."
    );
  }

  const data = await response.json().catch(() => { throw new Error("The service is unavailable. Please try again shortly."); });

  if (!response.ok) {
    throw new Error(
      data.message || "Unable to send your message. Please try again."
    );
  }

  return data;
}
