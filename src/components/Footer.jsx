import { MapPin, Phone, Mail, ArrowUp } from "lucide-react";
import { siteConfig } from "../constants/siteConfig";
import { services } from "../constants/services";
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
            <li>
              <Phone size={16} /> {siteConfig.phone}
            </li>
            <li>
              <Mail size={16} /> {siteConfig.email}
            </li>
          </ul>
        </div>

        <div>
          <h3 className="footer-heading">Our services</h3>
          <ul className="footer-list">
            {services.map((service) => (
              <li key={service.id}>
                {service.label}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <p>Copyright {new Date().getFullYear()} &copy; {siteConfig.fullName}. All rights reserved.</p>
          <a href="#home" className="footer-top-link" aria-label="Back to top">
            <ArrowUp size={16} />
          </a>
        </div>
      </div>
    </footer>
  );
}
