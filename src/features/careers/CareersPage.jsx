import { jobsApi } from "../../services/jobsApi";
import React, { useEffect, useState } from "react";

import heroImg0 from "../../assets/images/hero/img.webp";
import heroImg1 from "../../assets/images/hero/img1.webp";
import heroImg2 from "../../assets/images/hero/img2.webp";
import heroImg3 from "../../assets/images/hero/img3.webp";
import heroImg4 from "../../assets/images/hero/img4.webp";

const heroImages = [
  heroImg0,
  heroImg1,
  heroImg2,
  heroImg3,
  heroImg4,
];

export default function CareersPage() {
  const [jobs, setJobs] = useState(null);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    setJobs(null);
    jobsApi.getOpenJobs().then(rows => {
      if (active) setJobs(Array.isArray(rows) ? rows : false);
    }).catch(() => { if (active) setJobs(false); });
    return () => { active = false; };
  }, [attempt]);

  const [currentImage, setCurrentImage] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = setInterval(() => {
      setCurrentImage((previous) => {
        return (previous + 1) % heroImages.length;
      });
    }, 6000);

    return () => clearInterval(interval);
  }, []);

  return (
    <>
      <style>{`
        /* =========================================
           CAREERS PAGE
        ========================================= */

        .careers-page {
          width: 100%;
          background: var(--paper-100);
          color: var(--text-900);
          font-family: var(--font-body);
        }

        /* =========================================
           HERO
        ========================================= */

        .careers-hero {
          position: relative;
          width: 100%;
          min-height: 400px;

          display: flex;
          align-items: center;
          justify-content: center;

          overflow: hidden;
          background: var(--paper-100);
        }

        /* Background images */

        .careers-hero-images {
          position: absolute;
          inset: 0;

          width: 100%;
          height: 100%;

          overflow: hidden;
        }

        .careers-hero-image {
          position: absolute;
          inset: 0;

          width: 100%;
          height: 100%;

          object-fit: cover;
          object-position: center;

          opacity: 0;

          transform: scale(1.05);

          transition:
            opacity 1.2s ease-in-out,
            transform 7s ease-out;
        }

        .careers-hero-image.is-active {
          opacity: 1;
          transform: scale(1);
        }

        /* Shared image tint keeps the hero text readable over the slides. */

        .careers-hero-overlay {
          position: absolute;
          inset: 0;

          z-index: 1;

          background: var(--hero-overlay);
        }

        /* Hero content */

        .careers-hero-content {
          position: relative;

          z-index: 2;

          width: 100%;

          display: flex;
          flex-direction: column;

          align-items: center;
          justify-content: center;

          text-align: center;

          padding: 80px 20px;

          color: var(--text-inverse);
        }

        .careers-hero-content h1 {
          margin: 0 0 22px;

          color: var(--text-inverse);

          font-family: var(--font-display);

          font-size: clamp(3rem, 6vw, 5.5rem);

          line-height: 1;
          font-weight: 400;
        }

        /* =========================================
           BREADCRUMB
        ========================================= */

        .careers-breadcrumb {
          display: flex;

          align-items: center;
          justify-content: center;

          gap: 12px;

          color: var(--text-inverse);

          font-size: 14px;
          font-weight: 500;

          letter-spacing: 0.12em;
        }

        .careers-breadcrumb-arrow {
          font-size: 22px;

          line-height: 1;

          opacity: 0.85;
        }

        .careers-breadcrumb-current {
          opacity: 0.7;
        }

        /* =========================================
           CAREERS CONTENT
        ========================================= */

        .careers-content {
          padding: 110px 0;

          background: var(--paper-100);
        }

        .careers-content-inner {
          width: min(1200px, calc(100% - 40px));

          margin: 0 auto;
        }

        .careers-heading {
          max-width: 800px;
        }

        .careers-eyebrow {
          margin: 0 0 20px;

          color: var(--brass-600);

          font-size: 14px;

          font-weight: 500;

          letter-spacing: 0.16em;
        }

        .careers-heading h2 {
          margin: 0 0 25px;

          color: var(--text-900);

          font-family: var(--font-display);

          font-size: clamp(3rem, 6vw, 5rem);

          line-height: 1;

          font-weight: 400;
        }

        .careers-heading-description {
          max-width: 700px;

          margin: 0;

          color: var(--text-600);

          font-size: 20px;

          line-height: 1.7;
        }

        /* =========================================
           JOBS
        ========================================= */

        .careers-jobs {
          margin-top: 80px;

          padding-top: 50px;

          border-top: 1px solid var(--line);
        }

        .careers-jobs h3 {
          margin: 0 0 12px;

          color: var(--text-900);

          font-family: var(--font-display);

          font-size: 32px;

          font-weight: 400;
        }

        .careers-jobs p {
          margin: 0;

          color: var(--text-600);

          font-size: 18px;

          line-height: 1.6;
        }

        /* =========================================
           MOBILE
        ========================================= */

        @media (max-width: 768px) {
          .careers-hero {
            min-height: 340px;
          }

          .careers-hero-content {
            padding: 70px 20px;
          }

          .careers-hero-content h1 {
            font-size: 3.2rem;
          }

          .careers-content {
            padding: 80px 0;
          }

          .careers-content-inner {
            width: calc(100% - 32px);
          }

          .careers-heading h2 {
            font-size: 3rem;
          }

          .careers-heading-description {
            font-size: 17px;
          }
        }
      `}</style>

      <div className="careers-page">

        {/* =========================================
            CAREERS HERO
        ========================================= */}

        <section className="careers-hero">

          <div className="careers-hero-images">
            {heroImages.map((image, index) => (
              <img
                key={image}
                src={image}
                alt="West Ventures"
                className={`careers-hero-image ${
                  index === currentImage ? "is-active" : ""
                }`}
              />
            ))}
          </div>

          <div
            className="careers-hero-overlay"
            aria-hidden="true"
          />

          <div className="careers-hero-content">

            <h1>Careers</h1>

            <div className="careers-breadcrumb">
              <a href="/">HOME</a>

              <span className="careers-breadcrumb-arrow">
                ›
              </span>

              <span className="careers-breadcrumb-current">
                CAREERS
              </span>
            </div>

          </div>

        </section>

        {/* =========================================
            CAREERS CONTENT
        ========================================= */}

        <section className="careers-content">

          <div className="careers-content-inner">

            <div className="careers-heading">

              <p className="careers-eyebrow">
                CAREERS
              </p>

              <h2>
                Build what connects.
              </h2>

              <p className="careers-heading-description">
                Join West Ventures and help connect ambitious
                businesses with the people, opportunities, and
                ideas that help them grow.
              </p>

            </div>

            <div className="careers-jobs">

              <h3>
                Open Positions
              </h3>

              <p>
                Explore opportunities to join our growing team.
              </p>
              <div className="positions" aria-live="polite">
                {jobs === null ? "Loading positions…" : jobs === false ?
                  <>Unable to load positions. <button onClick={() => retry(n => n + 1)}>Try again</button></> :
                  jobs.length === 0 ? "There are no open positions at the moment." :
                  jobs.map(job => (
                    <a key={job._id} href={`/careers/${encodeURIComponent(job._id)}`}>
                      <strong>{job.title}</strong>
                      <span>{[job.location, job.workplace, job.employmentType].filter(Boolean).join(" · ")}</span>
                    </a>
                  ))}
              </div>

            </div>

          </div>

        </section>

      </div>
    </>
  );
}