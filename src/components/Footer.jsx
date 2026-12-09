import { MapPin, Phone, Mail, ArrowUp } from "lucide-react";
import { siteConfig } from "../constants/siteConfig";
import "./Footer.css";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <h3 className="footer-heading">Find us</h3>
          <ul className="footer-list">
            <li>
              <MapPin size={16} /> {siteConfig.location}
            </li>
            <li className="footer-phone-group">
              <div className="footer-phone-grid">
                {siteConfig.phoneNumbers.map((phone) => (
                  <a
                    key={phone.number}
                    className="footer-phone-link"
                    href={`tel:${phone.number.replace(/[^\d+]/g, "")}`}
                  >
                    <Phone size={16} aria-hidden="true" />
                    <span>
                      {phone.number} ({phone.label})
                    </span>
                  </a>
                ))}
              </div>
            </li>
            <li>
              <Mail size={16} /> <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>
            </li>
            <li>
              <Mail size={16} />
              <a href="mailto:kc@westventures.ca">kc@westventures.ca</a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="footer-heading">Our services</h3>
          <ul className="footer-list">
            <li>
              <a href="/services">Explore all services</a>
            </li>
            <li>
              <a href="/client/login">Client portal login</a>
            </li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <p>Copyright {new Date().getFullYear()} &copy; {siteConfig.fullName}. All rights reserved.</p>
          <a href="#top" className="footer-top-link" aria-label="Back to top">
            <ArrowUp size={16} />
          </a>
        </div>
      </div>
    </footer>
  );
}
