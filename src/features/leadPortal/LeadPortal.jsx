import Navbar from "../../components/Navbar";
import {
  LogIn, UserPlus, Shield,
  ShieldCheck,
  Users,
  BriefcaseBusiness,
} from "lucide-react";
import "./LeadPortal.css";

export default function LeadPortal() {
  return (
    <div className="lead-portal">

      {/* =====================================================
          MAIN WEST VENTURES NAVBAR
          This is the same navbar used throughout the website.
      ====================================================== */}

      <Navbar />

      {/* =====================================================
          PORTAL BRAND BAR
      ====================================================== */}

      <section className="lead-portal-nav">
        <div className="lead-wrap lead-nav-inner">

          <a
            href="/lead-portal"
            className="lead-brands"
            aria-label="West Ventures Lead Portal"
          >
            <span className="lead-west">
              WestVentures
            </span>

            <span className="lead-divider" />

            <span className="lead-gateway">
              WestForce Canada
            </span>
          </a>

          <nav className="account-buttons" aria-label="Account access">
            <a href="/client/login" className="btn btn-primary">
              <LogIn size={18} aria-hidden="true" /> Client login
            </a>
            <a href="/client/signup" className="btn account-register">
              <UserPlus size={18} aria-hidden="true" /> Create account
            </a>
            <a href="/admin/portal" className="btn account-admin">
              <Shield size={17} aria-hidden="true" /> Admin login
            </a>
          </nav>

        </div>
      </section>

      {/* =====================================================
          HERO
      ====================================================== */}

      <section className="lead-hero">
        <div className="lead-wrap">

          <div className="lead-eyebrow">
            West Ventures × WestForce Canada
          </div>

          <h1>
            Two firms. One path{" "}
            <span>to your next hire.</span>
          </h1>

          <p className="lead-sub">
            West Ventures sources and coordinates employers,
            while WestForce Canada supports immigration
            consultants with the employer coordination and
            recruitment pipeline. Together, they provide an
            integrated employer-sourcing and coordination
            solution for immigration consultants across BC
            and Alberta.
          </p>

          <div className="lead-stats">

            <Stat
              number="4"
              label="Service plans — A, B, C & Enterprise"
            />

            <Stat
              number="2"
              label="Provinces — BC & Alberta"
            />

            <Stat
              number="150–300%"
              label="Typical partner margin"
            />

          </div>

        </div>
      </section>

      {/* =====================================================
          SERVICES
      ====================================================== */}

      <section className="lead-services">
        <div className="lead-wrap">

          <h2>
            Enterprise Plan
          </h2>

          <p className="lead-lede">
            The Enterprise Plan includes Plans A and B, with
            optional immigration services. Explore each plan below.
          </p>

          <div className="lead-plan-grid">

            <Plan
              className="plan-a"
              tag="Plan A"
              title="Employer Lead Generation"
              icon={<Users size={20} />}
              text="Choose an RCIP or Non-RCIP pathway. Receive either 36 or 60 employer leads based on your selected pathway, plus add-ons."
            />

            <Plan
              className="plan-b"
              tag="Plan B"
              title="HR Services + Employer Leads"
              icon={<BriefcaseBusiness size={20} />}
              text="Plan B includes HR services and employer leads based on your requirements and selected plan."
            />

            <Plan
              className="plan-c"
              tag="Plan C"
              title="Plan A + Plan B + Immigration Services"
              icon={<ShieldCheck size={20} />}
              text="Plan C combines Plan A employer lead generation and Plan B HR services with end-to-end LMIA, PNP, and work permit filing, supported by a dedicated case manager."
            />

            <Plan
              className="plan-enterprise"
              tag="Enterprise"
              title="White-Labelled HR Services + Leads"
              icon={<BriefcaseBusiness size={20} />}
              text="White-labelled HR services for your own clients, plus employer leads. A one-year contract is required, with a minimum of three leads per month. HR services are included, and immigration services are optional. Plans A and B remain required even if you do not choose immigration services. Includes a dedicated full-time account manager and a portfolio for all your customers. All services are fully white-labelled under your company name."
            />

          </div>

        </div>
      </section>

      {/* =====================================================
          WHY PARTNER WITH US
      ====================================================== */}

      <section className="lead-why">
        <div className="lead-wrap lead-why-grid">

          <h2>
            Why consultants{" "}
            <span>partner with us</span>
          </h2>

          <ul>

            <Benefit
              number="01"
              title="Dedicated Account Manager"
              text="reachable six days a week, coordinating every appointment on your behalf."
            />

            <Benefit
              number="02"
              title="Integrated recruitment tools"
              text="hiring, case management, and portal tools support each stage of the process."
            />

            <Benefit
              number="03"
              title="No employer-side fees"
              text="total transparency, with no restrictions or staffing charges to the employer."
            />

            <Benefit
              number="04"
              title="Compliance built in"
              text="contracts, invoicing, and GST/PST/HST handled as part of the service."
            />

          </ul>

        </div>
      </section>

    </div>
  );
}

/* ============================================================
   STAT COMPONENT
============================================================ */

function Stat({ number, label }) {
  return (
    <div className="lead-stat">

      <div className="lead-stat-number">
        {number}
      </div>

      <div className="lead-stat-label">
        {label}
      </div>

    </div>
  );
}

/* ============================================================
   PLAN COMPONENT
============================================================ */

function Plan({
  className,
  tag,
  title,
  text,
  icon,
}) {
  return (
    <article
      className={`lead-plan ${className}`}
    >

      <div className="lead-plan-top">

        <div className="lead-plan-icon">
          {icon}
        </div>

        <div className="lead-plan-tag">
          {tag}
        </div>

      </div>

      <h3>
        {title}
      </h3>

      <p>
        {text}
      </p>

    </article>
  );
}

/* ============================================================
   BENEFIT COMPONENT
============================================================ */

function Benefit({
  number,
  title,
  text,
}) {
  return (
    <li>

      <span className="lead-benefit-number">
        {number}
      </span>

      <span>
        <b>{title}</b>{" "}
        — {text}
      </span>

    </li>
  );
}