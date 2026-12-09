import { useState } from "react";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { leadApi } from "../../services/leadApi";
import { siteConfig } from "../../constants/siteConfig";
import Reveal from "../../components/Reveal";
import "./CtaBanner.css";

const initialForm = {
  name: "",
  email: "",
  firm: "",
  region: "BC",
  plan: "A",
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isDemoMode = import.meta.env.DEV && import.meta.env.VITE_DEMO_MODE === "true";

export default function CtaBanner() {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  const update = (field) => (event) => {
    setForm((current) => ({
      ...current,
      [field]: event.target.value,
    }));

    setErrors((current) => ({
      ...current,
      [field]: undefined,
    }));

    if (status !== "idle") {
      setStatus("idle");
      setMessage("");
    }
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.name.trim()) {
      nextErrors.name = "Enter your full name.";
    }

    if (!emailPattern.test(form.email.trim())) {
      nextErrors.email = "Enter a valid email.";
    }

    return nextErrors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (status === "sending") return;
    const nextErrors = validate();

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      document.getElementById("home-lead-" + Object.keys(nextErrors)[0])?.focus();
      return;
    }

    if (isDemoMode) {
      setStatus("success");
      setMessage(
        "Thanks for reaching out. Your information has been submitted, and our team will be in touch shortly."
      );
      setForm(initialForm);
      return;
    }

    setStatus("sending");
    setMessage("");

    try {
      await leadApi.createLead(form);

      setStatus("success");
      setMessage(
        "Thanks for reaching out. Your information has been submitted, and our team will be in touch shortly."
      );

      setForm(initialForm);
    } catch (error) {
      setStatus("error");

      const fallbackMessage =
        `Thanks for reaching out. We couldn't submit your request just now. Please try again shortly, or email us at ${siteConfig.email}.`;
      const isConnectionError =
        error instanceof Error &&
        (error.message.startsWith("Unable to reach the lead service") ||
          error.message.startsWith("The lead service returned an invalid response"));

      setMessage(
        isConnectionError
          ? fallbackMessage
          : error.message || fallbackMessage
      );
    }
  };

  return (
    <section id="get-started" className="lead-capture-home">
      <div className="container">
        <div className="lead-capture-home-box">
          <Reveal className="lead-capture-home-copy">
            <div className="lead-capture-home-eyebrow">
              EMPLOYER LEAD GENERATION
            </div>

            <h2>Build your employer connections.</h2>

            <p>
              Tell us about your immigration practice and the employers your
              clients are looking to connect with. Our team will follow up to
              discuss employer lead generation.
            </p>

            <div className="lead-capture-home-trust">
              <CheckCircle2 size={17} />
              <span>
                {isDemoMode
                  ? "Demo mode: requests are not sent or stored."
                  : "Your request is securely routed to our team."}
              </span>
            </div>
          </Reveal>

          <Reveal
            className="lead-capture-home-form-wrap"
            delay={120}
            as="div"
          >
            {status === "success" ? (
              <div role="status" className="lead-capture-home-success">
                <CheckCircle2 size={30} />

                <p>{message}</p>

                <button
                  type="button"
                  className="lead-capture-home-secondary"
                  onClick={() => {
                    setStatus("idle");
                    setMessage("");
                  }}
                >
                  Send another request
                </button>
              </div>
            ) : (
              <form
                className="lead-capture-home-form"
                onSubmit={handleSubmit}
                noValidate
              >
                {/* NAME */}

                <div className="lead-capture-home-field">
                  <input disabled={status === "sending"}
                    id="home-lead-name"
                    type="text"
                    value={form.name}
                    onChange={update("name")}
                    placeholder="Full name"
                    autoComplete="name"
                    aria-label="Full name"
                    aria-invalid={Boolean(errors.name)}
                  />

                  {errors.name && (
                    <span role="alert">{errors.name}</span>
                  )}
                </div>

                {/* EMAIL */}

                <div className="lead-capture-home-field">
                  <input disabled={status === "sending"}
                    id="home-lead-email"
                    type="email"
                    value={form.email}
                    onChange={update("email")}
                    placeholder="Email"
                    autoComplete="email"
                    aria-label="Email"
                    aria-invalid={Boolean(errors.email)}
                  />

                  {errors.email && (
                    <span role="alert">{errors.email}</span>
                  )}
                </div>

                {/* FIRM */}

                <div className="lead-capture-home-field">
                  <input disabled={status === "sending"}
                    id="home-lead-firm"
                    type="text"
                    value={form.firm}
                    onChange={update("firm")}
                    placeholder="Firm / practice name"
                    autoComplete="organization"
                    aria-label="Firm or practice name"
                  />
                </div>

                {/* REGION */}

                <select disabled={status === "sending"}
                  value={form.region}
                  onChange={update("region")}
                  aria-label="Region"
                >
                  <option value="BC">
                    British Columbia
                  </option>

                  <option value="Alberta">
                    Alberta
                  </option>

                  <option value="Other">
                    Other
                  </option>
                </select>

                {/* ERROR */}

                {status === "error" && (
                  <div
                    className="lead-capture-home-error"
                    role="alert"
                  >
                    {message}
                  </div>
                )}

                {/* SUBMIT */}

                <button
                  type="submit"
                  className="lead-capture-home-submit"
                  disabled={status === "sending"}
                >
                  {status === "sending" ? (
                    <>
                      <Loader2
                        size={16}
                        className="lead-capture-home-spinner"
                      />

                      Sending request...
                    </>
                  ) : (
                    <>
                      Discuss employer leads

                      <ArrowRight size={16} />
                    </>
                  )}
                </button>

                <div className="lead-capture-home-note">
                  {isDemoMode
                    ? "Demo mode: submitting will not send or store your information."
                    : "By submitting, you agree that West Ventures may contact you about employer lead generation."}
                </div>
              </form>
            )}
          </Reveal>
        </div>
      </div>
    </section>
  );
}