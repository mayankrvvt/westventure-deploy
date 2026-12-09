import React, { useState } from "react";
import { MapPin, Phone, Mail } from "lucide-react";

import ImageSlideshow from "../../components/ImageSlideshow";
import { siteConfig } from "../../constants/siteConfig";
import { submitContactRequest } from "../../services/contactService";

import heroImg0 from "../../assets/images/hero/img.webp";
import heroImg1 from "../../assets/images/hero/img1.webp";
import heroImg2 from "../../assets/images/hero/img2.webp";
import heroImg3 from "../../assets/images/hero/img3.webp";
import heroImg4 from "../../assets/images/hero/img4.webp";

import "./Contact.css";

const contactHeroImages = [
  {
    src: heroImg0,
    alt: "West Ventures — Canadian business district",
  },
  {
    src: heroImg1,
    alt: "West Ventures team collaborating",
  },
  {
    src: heroImg2,
    alt: "West Ventures client workspace",
  },
  {
    src: heroImg3,
    alt: "West Ventures staffing and recruiting session",
  },
  {
    src: heroImg4,
    alt: "West Ventures marketing planning session",
  },
];

const isDemoMode = import.meta.env.DEV && import.meta.env.VITE_DEMO_MODE === "true";

export default function Contact() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionMessage, setSubmissionMessage] = useState("");
  const [submissionError, setSubmissionError] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const form = event.currentTarget;
    setSubmissionMessage("");
    setSubmissionError(false);

    if (isDemoMode) {
      form.reset();
      setSubmissionMessage(
        "Thanks for reaching out."
      );
      return;
    }

    const payload = Object.fromEntries(new FormData(form).entries());
    setIsSubmitting(true);

    try {
      await submitContactRequest(payload);
      form.reset();
      setSubmissionMessage(
        "Thank you for contacting us. Our team will be in touch soon."
      );
    } catch (error) {
      setSubmissionError(true);
      setSubmissionMessage(
        error.message || "Unable to send your message. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="contact-page">

      {/* =========================
          HERO
      ========================= */}
      <section className="contact-hero">
        <ImageSlideshow
          images={contactHeroImages}
          interval={6000}
        />

        <div
          className="contact-hero-overlay"
          aria-hidden="true"
        />

        <div className="contact-hero-content">
          <h1>Contact Us</h1>

          <div className="contact-breadcrumb">
            <a href="/">HOME</a>
            <span className="contact-breadcrumb-arrow">›</span>
            <span className="contact-breadcrumb-current">
              CONTACT US
            </span>
          </div>
        </div>
      </section>

      {/* =========================
          CONTACT CONTENT
      ========================= */}
      <section className="contact-content">
        <div className="contact-container">

          {/* LEFT SIDE */}
          <div className="contact-details">

            <h2>
              Contact
              <br />
              <span>Details</span>
            </h2>

            <div className="contact-intro">
              <span className="contact-square"></span>

              <p>
                Please let us know if you have a question
                or want to leave a comment.
              </p>
            </div>

            {/* Address */}
            <div className="contact-detail-item">
              <MapPin
                size={27}
                className="contact-detail-icon"
              />

              <div>
                <h4>ADDRESS INFO:</h4>
                <p>BC, Canada</p>
              </div>
            </div>

            {/* Phone */}
            <div className="contact-detail-item contact-phone-detail">
              <div>
                <h4>CUSTOMER CARE:</h4>
                <div className="contact-phone-list">
                  {siteConfig.phoneNumbers.map((phone) => (
                    <a
                      key={phone.number}
                      href={`tel:${phone.number.replace(/[^\d+]/g, "")}`}
                    >
                      <Phone size={16} aria-hidden="true" />
                      <span>
                        {phone.number} ({phone.label})
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Email */}
            <div className="contact-detail-item">
              <Mail
                size={27}
                className="contact-detail-icon"
              />

              <div>
                <h4>OUR EMAILS:</h4>

                <p><a href="mailto:kc@westventures.ca">kc@westventures.ca</a></p>
                <p><a href="mailto:kunal@westforcecanada.com">kunal@westforcecanada.com</a></p>

                <p>
                  For Sales: <a href="mailto:sales@westventures.ca">sales@westventures.ca</a>
                </p>

                <p>
                  Existing Clients: <a href="mailto:clients@westventures.ca">clients@westventures.ca</a>
                </p>
              </div>
            </div>

          </div>

          {/* RIGHT SIDE - FORM */}
          <div className="contact-form-wrapper">
            <form id="contact-form" className="contact-form" onSubmit={handleSubmit}>

              <div className="contact-form-field">
                <label htmlFor="contact-name">
                  Your name *
                </label>

                <input readOnly={isSubmitting}
                  id="contact-name"
                  type="text"
                  name="name"
                  autoComplete="name"
                  maxLength={120}
                  required
                />
              </div>

              <div className="contact-form-field">
                <label htmlFor="contact-email">
                  Your email *
                </label>

                <input readOnly={isSubmitting}
                  id="contact-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  maxLength={254}
                  required
                />
              </div>

              <div className="contact-form-field">
                <label htmlFor="contact-phone">
                  Your phone (optional)
                </label>

                <input readOnly={isSubmitting}
                  id="contact-phone"
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  maxLength={40}
                />
              </div>

              <div className="contact-form-field">
                <label htmlFor="contact-subject">
                  Subject *
                </label>

                <input readOnly={isSubmitting}
                  id="contact-subject"
                  type="text"
                  name="subject"
                  maxLength={200}
                  required
                />
              </div>

              <div className="contact-form-field">
                <label htmlFor="contact-message">
                  Your message *
                </label>

                <textarea readOnly={isSubmitting}
                  id="contact-message"
                  name="message"
                  rows="8"
                  maxLength={5000}
                  required
                ></textarea>
              </div>

              <button
                type="submit"
                className="contact-submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Sending..." : "Submit"}
              </button>

              {submissionMessage && (
                <p
                  className={`contact-form-feedback ${
                    submissionError ? "is-error" : "is-success"
                  }`}
                  role={submissionError ? "alert" : "status"}
                  aria-live="polite"
                >
                  {submissionMessage}
                </p>
              )}
            </form>

          </div>

        </div>
      </section>

    </div>
  );
}