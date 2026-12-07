import { useState } from "react";

import { Menu, Phone, X } from "lucide-react";

import { siteConfig } from "../constants/siteConfig";
import { classNames } from "../utils/classNames";

import "./Navbar.css";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  const pathname = window.location.pathname;

  // =========================================================
  // ACTIVE PAGE CHECKS
  // =========================================================

  const isLeadPortalPage =
    pathname === "/lead-portal";

  const isHomePage =
    pathname === "/" ||
    pathname === "/home";

  const isAboutPage =
    pathname === "/about";

  const isServicesPage =
    pathname === "/services";

  const isFAQPage =
    pathname === "/faq";

  const isCareersPage =
    pathname === "/careers" ||
    pathname.startsWith("/careers/");

  const isContactPage =
    pathname === "/contact";

  // =========================================================
  // NAVIGATION LINKS
  // =========================================================

  const navLinks = [
    {
      label: "Home",
      href: "/home",
    },
    {
      label: "About",
      href: "/about",
    },
    {
      label: "Services",
      href: "/services",
    },
    {
      label: "FAQ",
      href: "/faq",
    },
    {
      label: "Lead Portal",
      href: "/lead-portal",
    },
    {
      label: "Careers",
      href: "/careers",
    },
    {
      label: "Contact",
      href: "/contact",
    },
  ];

  // =========================================================
  // CLOSE MOBILE MENU
  // =========================================================

  const closeMenu = () => {
    setIsOpen(false);
  };

  // =========================================================
  // NAVIGATION
  // =========================================================

  const handleNavigation = (href) => {
    closeMenu();
    window.location.href = href;
  };

  // =========================================================
  // ACTIVE LINK
  // =========================================================

  const isLinkActive = (href) => {
    switch (href) {
      case "/lead-portal":
        return isLeadPortalPage;

      case "/home":
        return isHomePage;

      case "/about":
        return isAboutPage;

      case "/services":
        return isServicesPage;

      case "/faq":
        return isFAQPage;

      case "/careers":
        return isCareersPage;

      case "/contact":
        return isContactPage;

      default:
        return false;
    }
  };

  return (
    <header className="navbar navbar-solid">

      <div className="container navbar-inner">

        {/* =================================================
            LOGO
        ================================================= */}

        <a
          href="/"
          className="navbar-mark"
          onClick={closeMenu}
        >
          <span className="navbar-mark-word">
            West
          </span>

          <span className="navbar-mark-word navbar-mark-word--accent">
            Ventures
          </span>
        </a>

        {/* =================================================
            DESKTOP NAVIGATION
        ================================================= */}

        <nav
          className="navbar-links"
          aria-label="Primary navigation"
        >

          {navLinks.map((link) => {

            const isActive =
              isLinkActive(link.href);

            return (
              <a
                key={link.label}
                href={link.href}
                className={classNames(
                  isActive && "is-active"
                )}
                onClick={(event) => {
                  event.preventDefault();
                  handleNavigation(link.href);
                }}
              >
                {link.label}
              </a>
            );
          })}

        </nav>

        {/* =================================================
            GET IN TOUCH BUTTON
        ================================================= */}

        <a
          href="/contact"
          className="btn btn-primary navbar-cta"
          onClick={(event) => {
            event.preventDefault();
            handleNavigation("/contact");
          }}
        >
          Get in touch
        </a>

        {/* =================================================
            MOBILE MENU BUTTON
        ================================================= */}

        <button
          type="button"
          className="navbar-toggle"
          aria-label={
            isOpen
              ? "Close menu"
              : "Open menu"
          }
          aria-expanded={isOpen}
          onClick={() => {
            setIsOpen((prev) => !prev);
          }}
        >
          {isOpen ? (
            <X size={22} />
          ) : (
            <Menu size={22} />
          )}
        </button>

      </div>

      {/* =================================================
          MOBILE NAVIGATION
      ================================================= */}

      {isOpen && (
        <div className="navbar-drawer">

          <nav
            aria-label="Mobile navigation"
            className="navbar-drawer-links"
          >

            {navLinks.map((link) => {

              const isActive =
                isLinkActive(link.href);

              return (
                <a
                  key={link.label}
                  href={link.href}
                  className={
                    isActive
                      ? "is-active"
                      : ""
                  }
                  onClick={(event) => {
                    event.preventDefault();
                    handleNavigation(link.href);
                  }}
                >
                  {link.label}
                </a>
              );
            })}

          </nav>

          {/* =================================================
              MOBILE CTA
          ================================================= */}

          <a
            href="/contact"
            className="btn btn-primary"
            onClick={(event) => {
              event.preventDefault();
              handleNavigation("/contact");
            }}
          >
            Get in touch
          </a>

          {/* =================================================
              CONTACT DETAILS
          ================================================= */}

          <div className="navbar-drawer-contact">
            {siteConfig.phoneNumbers.map((phone) => (
              <a
                key={phone.number}
                href={`tel:${phone.number.replace(/[^\d+]/g, "")}`}
              >
                <Phone size={14} aria-hidden="true" />
                <span>
                  {phone.number} ({phone.label})
                </span>
              </a>
            ))}
            <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>
          </div>

        </div>
      )}

    </header>
  );
}