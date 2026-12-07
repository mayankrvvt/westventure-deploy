import { ArrowRight, BriefcaseBusiness, FileCheck2, Handshake } from "lucide-react";
import Reveal from "../../components/Reveal";
import "./Services.css";

const employerLeadServices = [
  {
    icon: BriefcaseBusiness,
    title: "Employer research",
    description:
      "Identify employers and sectors that may align with your clients' experience and goals.",
  },
  {
    icon: Handshake,
    title: "Introductions & coordination",
    description:
      "Connect your firm with employers and coordinate introductions when needed.",
  },
  {
    icon: FileCheck2,
    title: "Employer documentation",
    description:
      "Support the process with employer documentation following engagement and as agreed.",
  },
];

export default function Services() {
  return (
    <section id="services" className="section home-employer-services">
      <div className="container">
        <Reveal className="home-employer-services-intro">
          <p className="eyebrow">Built for immigration practices</p>
          <h2 className="home-employer-services-heading">
            Employer connections, focused on your clients.
          </h2>
          <p className="home-employer-services-copy">
            West Ventures helps immigration firms develop employer
            relationships for their clients. We focus on the employer side of
            the process, so your team can take the candidate relationship
            forward.
          </p>
        </Reveal>

        <div className="home-employer-services-grid">
          {employerLeadServices.map(({ icon: Icon, title, description }, index) => (
            <Reveal
              as="article"
              key={title}
              className="home-employer-service-card"
              delay={index * 100}
            >
              <span className="home-employer-service-icon" aria-hidden="true">
                <Icon size={24} />
              </span>
              <h3>{title}</h3>
              <p>{description}</p>
            </Reveal>
          ))}
        </div>

        <Reveal className="home-employer-services-more">
          <a href="/services">
            Explore service details
            <ArrowRight size={17} />
          </a>
        </Reveal>
      </div>
    </section>
  );
}
