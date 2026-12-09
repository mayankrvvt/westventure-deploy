import React, { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import "./ServicesPage.css";

import Reveal from "../components/Reveal";

import heroImage1 from "../assets/images/hero/img.webp";
import heroImage2 from "../assets/images/hero/img1.webp";
import heroImage3 from "../assets/images/hero/img2.webp";
import heroImage4 from "../assets/images/hero/img3.webp";
import heroImage5 from "../assets/images/hero/img4.webp";

import staffingImage from "../assets/images/hero/img3.webp";
import campusImage from "../assets/images/hero/img1.webp";

const heroImages = [
  heroImage1,
  heroImage2,
  heroImage3,
  heroImage4,
  heroImage5,
];

const industries = [
  {
    id: "immigration",
    label: "Immigration & Overseas Partnerships",
    description:
      "We help immigration consultants connect their candidates with employers willing to hire and promote RCIC and immigration firms through marketing campaigns. Our employer network includes farming, hospitality, PSW, healthcare, IT, accounting, legal services, FMCG, fishing, oil and natural gas, lumber, trucking, and other sectors.",
  },
  {
    id: "education",
    label: "Education",
    description:
      "We connect education and co-op programs with employers, helping students access employment opportunities and build employer partnerships.",
  },
  {
    id: "automotive",
    label: "Automotive Dealerships",
    description:
      "We can discuss employer leads for automotive dealerships and related businesses based on your requirements and selected plan.",
  },
  {
    id: "hospitality",
    label: "Restaurants & Hospitality",
    description:
      "We can provide employer leads in hospitality based on your requirements and selected plan.",
  },
];

const servicePlans = [
  {
    id: "plan-a",
    label: "Plan A",
    title: "Employer Lead Generation",
    description:
      "Choose an RCIP or Non-RCIP pathway. Receive either 36 or 60 employer leads based on your selected pathway, plus add-ons.",
  },
  {
    id: "plan-b",
    label: "Plan B",
    title: "HR Services + Employer Leads",
    description:
      "Plan B includes HR services and employer leads based on your requirements and selected plan.",
  },
  {
    id: "plan-c",
    label: "Plan C",
    title: "Plan A + Plan B + Immigration Services",
    description:
      "Plan C combines Plan A employer lead generation and Plan B HR services with end-to-end LMIA, PNP, and work permit filing, supported by a dedicated case manager.",
  },
  {
    id: "enterprise",
    label: "Enterprise Plan",
    title: "White-Labelled HR Services + Leads",
    description:
      "White-labelled HR services for your own clients, plus employer leads. A one-year contract is required, with a minimum of three leads per month. HR services are included, and immigration services are optional. Plans A and B remain required even if you do not choose immigration services. The Enterprise Plan includes a dedicated full-time account manager and a portfolio for all your customers. All services are fully white-labelled under your company name.",
  },
];

const ServicesPage = () => {
  const [currentHeroImage, setCurrentHeroImage] = useState(0);
  const [expandedIndustry, setExpandedIndustry] = useState("immigration");

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = setInterval(() => {
      setCurrentHeroImage((prev) => (prev + 1) % heroImages.length);
    }, 6000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="services-page">

      {/* =====================================================
          HERO
      ===================================================== */}

      <section className="services-hero">
        <div className="services-hero-images" aria-hidden="true">
          {heroImages.map((image, index) => (
            <img
              key={image}
              src={image}
              alt=""
              className={`services-hero-image ${
                index === currentHeroImage ? "is-active" : ""
              }`}
            />
          ))}
        </div>

        <div className="services-hero-overlay" />

        <div className="services-hero-content">

          <h1>Services</h1>

          <div className="services-breadcrumb">
            <a href="/">HOME</a>
            <span className="breadcrumb-arrow">›</span>
            <span className="active">SERVICES</span>
          </div>

        </div>
      </section>


      <section className="service-plans-section">
        <div className="services-container">
          <Reveal>
            <div className="section-heading">
              <h2>OUR SERVICES</h2>
              <div className="yellow-line center" />
            </div>
          </Reveal>

          <div className="service-plans-grid">
            {servicePlans.map((plan) => (
              <article className="service-plan-card" key={plan.id}>
                <p className="service-plan-label">{plan.label}</p>
                <h3>{plan.title}</h3>
                <p>{plan.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>


      {/* =====================================================
          SERVICE COST
      ===================================================== */}

      <section className="service-cost">

        <div className="services-container">

          <Reveal>

            <div className="section-heading">

              <h2>SERVICE COST</h2>

              <div className="yellow-line center" />

              <p>
                We understand the financial considerations involved.
                Therefore, we are price conscious and offer you
                a range of plans.
              </p>

              <p>
                So you can pick the one that works for you.
              </p>

            </div>

          </Reveal>


          <div className="pricing-grid">


            {/* TRIAL */}

            <div className="price-card">

              <div className="price-card-top">

                <h3>Trial Plan</h3>

                <div className="money-icon">
                  <svg
                    viewBox="0 0 64 64"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <rect
                      x="8"
                      y="18"
                      width="48"
                      height="28"
                      rx="3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />

                    <circle
                      cx="32"
                      cy="32"
                      r="8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />

                    <path
                      d="M16 18c0 5-3 8-8 8M48 18c0 5 3 8 8 8M16 46c0-5-3-8-8-8M48 46c0-5 3-8 8-8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

              </div>

              <div className="price-card-body">

                <p>
                  One lead only
                </p>

                <div className="price-divider" />

                <p>
                  Cost – $5,000 + GST 5%
                </p>

                <div className="price-divider" />

              </div>

            </div>


            {/* 1 MONTH */}

            <div className="price-card">

              <div className="price-card-top">

                <h3>1 Month Plan</h3>

                <div className="money-icon">
                  <svg
                    viewBox="0 0 64 64"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <rect
                      x="8"
                      y="18"
                      width="48"
                      height="28"
                      rx="3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />

                    <circle
                      cx="32"
                      cy="32"
                      r="8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />

                    <path
                      d="M16 18c0 5-3 8-8 8M48 18c0 5 3 8 8 8M16 46c0-5-3-8-8-8M48 46c0-5 3-8 8-8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

              </div>

              <div className="price-card-body">

                <p>
                  3 leads
                </p>

                <div className="price-divider" />

                <p>
                  Cost – $15,000 per month
                  + GST 5%
                </p>

                <div className="price-divider" />

              </div>

            </div>


            {/* 3 MONTHS */}

            <div className="price-card">

              <div className="price-card-top">

                <h3>3 Months Plan</h3>

                <div className="money-icon">
                  <svg
                    viewBox="0 0 64 64"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <rect
                      x="8"
                      y="18"
                      width="48"
                      height="28"
                      rx="3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />

                    <circle
                      cx="32"
                      cy="32"
                      r="8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />

                    <path
                      d="M16 18c0 5-3 8-8 8M48 18c0 5 3 8 8 8M16 46c0-5-3-8-8-8M48 46c0-5 3-8 8-8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

              </div>

              <div className="price-card-body">

                <p>
                  3 leads every month
                </p>

                <div className="price-divider" />

                <p>
                  Cost – $12,000 per month
                  + GST 5%
                </p>

                <div className="price-divider" />

              </div>

            </div>


            {/* 6 MONTHS */}

            <div className="price-card">

              <div className="price-card-top">

                <h3>6 Months Plan</h3>

                <div className="money-icon">
                  <svg
                    viewBox="0 0 64 64"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <rect
                      x="8"
                      y="18"
                      width="48"
                      height="28"
                      rx="3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />

                    <circle
                      cx="32"
                      cy="32"
                      r="8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />

                    <path
                      d="M16 18c0 5-3 8-8 8M48 18c0 5 3 8 8 8M16 46c0-5-3-8-8-8M48 46c0-5 3-8 8-8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

              </div>

              <div className="price-card-body">

                <p>
                  3 leads every month
                </p>

                <div className="price-divider" />

                <p>
                  Cost – $10,500 per month
                  + GST 5%
                </p>

                <div className="price-divider" />

              </div>

            </div>


            {/* 12 MONTHS */}

            <div className="price-card">

              <div className="price-card-top">

                <h3>12 Months Plan</h3>

                <div className="money-icon">
                  <svg
                    viewBox="0 0 64 64"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <rect
                      x="8"
                      y="18"
                      width="48"
                      height="28"
                      rx="3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />

                    <circle
                      cx="32"
                      cy="32"
                      r="8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />

                    <path
                      d="M16 18c0 5-3 8-8 8M48 18c0 5 3 8 8 8M16 46c0-5-3-8-8-8M48 46c0-5 3-8 8-8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

              </div>

              <div className="price-card-body">

                <p>
                  3 leads every month
                </p>

                <div className="price-divider" />

                <p>
                  Cost – $9,000 per month
                  + GST 5%
                </p>

                <div className="price-divider" />

              </div>

            </div>

          </div>

        </div>

      </section>


      <section className="industries-section">
        <div className="services-container">
          <Reveal>
            <div className="section-heading">
              <h2>INDUSTRIES WE SERVE</h2>
              <div className="yellow-line center" />
              <p>
                We can provide up to 10 employers per month, based on your
                requirements and selected plan.
              </p>
            </div>
          </Reveal>

          <div className="industries-list">
            {industries.map((industry, index) => {
              const isExpanded = expandedIndustry === industry.id;
              const triggerId = `industry-trigger-${industry.id}`;
              const panelId = `industry-panel-${industry.id}`;

              return (
                <article
                  className={`industry-item ${
                    isExpanded ? "is-expanded" : ""
                  }`}
                  key={industry.id}
                >
                  <h3 className="industry-heading">
                    <button
                      id={triggerId}
                      type="button"
                      className="industry-trigger"
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      onClick={() =>
                        setExpandedIndustry(
                          isExpanded ? null : industry.id
                        )
                      }
                    >
                      <span className="industry-label">
                        <span className="industry-number" aria-hidden="true">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        {industry.label}
                      </span>
                      <ChevronDown
                        className="industry-chevron"
                        size={20}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    className="industry-panel"
                    role="region"
                    aria-labelledby={triggerId}
                    aria-hidden={!isExpanded}
                  >
                    <p>{industry.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>


      {/* =====================================================
          B2B STAFFING INTRO
      ===================================================== */}

      <section className="staffing-intro">

        <div className="staffing-image">
          <img
            src={staffingImage}
            alt="B2B staffing solutions"
          />
        </div>


        <Reveal>

          <div className="staffing-intro-content">

            <h2>B2B STAFFING SOLUTIONS</h2>

            <div className="yellow-line center" />

            <h3>
              We provide tailored B2B services to Canadian businesses and agencies, delivering practical solutions designed to support their operational, marketing, staffing, and growth needs.
            </h3>

            <p>
              Access to a diverse pool of Employers across all
              parts of British Columbia including Metro Vancouver,
              Lower mainland, Tier 1, Tier 2, Vancouver Island,
              Northern BC, Prince George, Prince Rupert, Victoria,
              Kamloops, Kelowna, Tofino, Cranbrook.
            </p>

            <p>
              <strong>
                Lead generation and initial communication
              </strong>
            </p>

            <p>
              Provide necessary documents like Business License
              Numbers, Tax Returns, and employees on payroll to
              ensure the lead is authentic. Collaborations available
              across multiple industries like IT, Construction,
              Manufacturing, Hospitality, Accounting, Leisure,
              among others.
            </p>

            <p>
              Marketers with magnifier research marketing
              opportunities chart. Marketing research, marketing
              analysis, market opportunities and problems concept.
            </p>

          </div>

        </Reveal>

      </section>


      {/* =====================================================
          B2B STAFFING SERVICES
      ===================================================== */}

      <section className="staffing-services">

        <Reveal>

          <div className="staffing-services-content">

            <h2>B2B STAFFING SOLUTIONS</h2>

            <div className="yellow-line center" />

            <h3>
              Once you sign up with us, you will have access
              to the following WestForce services
            </h3>

            <ul className="service-check-list">

              <li>
                <span>✓</span>
                <p>
                  Searching the most eligible employer or
                  industry for your client
                </p>
              </li>

              <li>
                <span>✓</span>
                <p>
                  Assisting you in finding the right position
                  for your candidate
                </p>
              </li>

              <li>
                <span>✓</span>
                <p>
                  Arranging a meeting with the employer
                </p>
              </li>

              <li>
                <span>✓</span>
                <p>
                  Providing documentation of employers after
                  subsequent interaction
                </p>
              </li>

              <li>
                <span>✓</span>
                <p>
                  Workshop on helping your client connect with
                  your employer
                </p>
              </li>

              <li>
                <span>✓</span>
                <p>
                  Assisting in developing a relationship with
                  your employer through events, networking,
                  and interaction
                </p>
              </li>

            </ul>

            <p className="staffing-bottom-text">
              Customer feedback analysis, lead generation,
              satisfaction and loyalty analysis, customer
              retention increasing, marketing tools concept.
            </p>

          </div>

        </Reveal>


        <div className="staffing-services-image">

          <img
            src={campusImage}
            alt="Business partnership"
          />

        </div>

      </section>


      {/* =====================================================
          CAMPUS CONNECT
      ===================================================== */}

      <section
        className="campus-section"
        style={{
          backgroundImage: `url(${campusImage})`,
        }}
      >

        <div className="campus-overlay" />

        <div className="services-container campus-content">

          <Reveal>

            <h2>CAMPUS CONNECT</h2>

            <div className="yellow-line" />

            <p>
              Networking events with your organization and
              new graduates interested in your industry.
              Inspire them to build careers with your company.
            </p>

          </Reveal>

        </div>

      </section>



      {/* =====================================================
          ADD ON SERVICES
      ===================================================== */}

      <section className="addon-section">

        <div className="services-container">

          <Reveal>

            <div className="addon-heading">

              <h2>
                ADD ON SERVICES
              </h2>

              <div className="white-line" />

            </div>

          </Reveal>


          <Reveal>

            <div className="addon-content">

              <p>
                Mandatory per diem charges are applicable
                depending on the province.
              </p>

              <p>
                Per diem/technology cost mandatory depends
                on province.
              </p>

              <h3>
                Documentation Services
              </h3>

              <p className="addon-note">
                We charge a procurement cost of
                arranging confidential documents of the
                employer through privacy process for a cost
                of $2500
              </p>

            </div>

          </Reveal>

        </div>

      </section>

    </div>
  );
};

export default ServicesPage;