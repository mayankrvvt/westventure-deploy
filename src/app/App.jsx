import { useEffect } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ChatWidget from "../components/ChatWidget";
import ScrollProgressBar from "../components/ScrollProgressBar";
import SectionRail from "../components/SectionRail";

import HomePage from "../features/home/HomePage";
import About from "../features/home/About";
import FAQ from "../features/home/FAQ";
import Contact from "../features/home/Contact";
import CareersPage from "../features/careers/CareersPage";
import JobDetails from "../features/careers/JobDetails";
import AdminCareers from "../admin/AdminCareers";
import AdminLeads from "../admin/AdminLeads";
import LeadPortal from "../features/leadPortal/LeadPortal";
import ClientPortal from "../features/clientPortal/ClientPortal";
import ClientAdmin from "../admin/ClientAdmin";

import ServicesPage from "../services/ServicesPage";



export default function App() {


  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
  }, []);

  const path = window.location.pathname.replace(/\/+$/, "") || "/";

  // =========================
  // ROUTES
  // =========================

  const isHomePage = path === "/" || path === "/home";
  const isAboutPage = path === "/about";
  const isServicesPage = path === "/services";
  const isFAQPage = path === "/faq";
  const isContactPage = path === "/contact";
  const isCareersPage = path === "/careers";
  const isAdminCareersPage = path === "/admin/careers";
  const isAdminLeadsPage = path === "/admin/leads";
  const isLeadPortalPage = path === "/lead-portal";
  const isAdminLoginPage = path === "/admin/login";
  const isClientAdminPage = path === "/admin/portal" || path === "/admin" || path === "/admin/reset-password";
  const isClientPortalPage = ["/client", "/client/login", "/client/forgot-password", "/client/reset-password",
    "/client/accept-invitation", "/client/dashboard"].includes(path);
  const isJobDetailsPage = path.startsWith("/careers/") && path.split("/")[2];

  // =========================
  // PAGE
  // =========================

  const renderPage = () => {
    if (isAboutPage) {
      return <About />;
    }

    if (isServicesPage) {
      return <ServicesPage />;
    }

    if (isFAQPage) {
      return <FAQ />;
    }

    if (isContactPage) {
      return <Contact />;
    }

    if (isAdminLeadsPage) {
      return <AdminLeads />;
    }

    if (isAdminLoginPage) return <ClientAdmin />;

    if (isAdminCareersPage) {
      return <AdminCareers />;
    }

    if (isLeadPortalPage) {
      return <LeadPortal />;
    }

    if (isClientAdminPage) {
      return <ClientAdmin />;
    }

    if (isClientPortalPage) {
      return <ClientPortal />;
    }

    if (isJobDetailsPage) {
      return <JobDetails jobId={path.split("/")[2]} />;
    }

    if (isCareersPage) {
      return <CareersPage />;
    }

    return <HomePage />;
  };

  return (
    <div className="app" id="top">
      {/* Scroll progress */}
      <ScrollProgressBar />

      {/* Navbar - hidden on admin pages */}
      {!isAdminCareersPage && !isAdminLoginPage && !isAdminLeadsPage && !isClientAdminPage && !isClientPortalPage && !isLeadPortalPage && <Navbar />}

      {/* Page */}
      {isAdminCareersPage || isAdminLoginPage || isAdminLeadsPage || isClientAdminPage || isClientPortalPage
        ? renderPage() : <main>{renderPage()}</main>}

      {/* Section rail - Home page only */}
      {isHomePage && <SectionRail />}

      {!isAdminCareersPage && !isAdminLoginPage && !isAdminLeadsPage && !isClientAdminPage && !isClientPortalPage && <Footer />}

      {!isAdminCareersPage && !isAdminLoginPage && !isAdminLeadsPage && !isClientAdminPage && !isClientPortalPage && !isLeadPortalPage && <ChatWidget />}
    </div>
  );
}