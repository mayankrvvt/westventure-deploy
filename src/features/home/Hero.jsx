
import ImageSlideshow from "../../components/ImageSlideshow";
import RotatingHeadline from "../../components/RotatingHeadline";
import heroImg0 from "../../assets/images/hero/img.webp";
import heroImg1 from "../../assets/images/hero/img1.webp";
import heroImg2 from "../../assets/images/hero/img2.webp";
import heroImg3 from "../../assets/images/hero/img3.webp";
import heroImg4 from "../../assets/images/hero/img4.webp";
import "./Hero.css";

const heroImages = [
  { src: heroImg0, alt: "West Ventures — Canadian business district" },
  { src: heroImg1, alt: "West Ventures team collaborating" },
  { src: heroImg2, alt: "West Ventures client workspace" },
  { src: heroImg3, alt: "West Ventures staffing and recruiting session" },
  { src: heroImg4, alt: "West Ventures marketing planning session" },
];

const heroHeadlines = [
  "Your growth partner: we connect Canadian businesses with the people and markets that move them forward.",
  "Qualified employer leads for immigration firms. Qualified talent pipelines for Canadian employers.",
  "The direct link between Canadian employers and the immigration experts who help them hire.",
];

export default function Hero() {

  return (
    <section id="home" className="hero">
      <ImageSlideshow images={heroImages} />
      <div className="hero-overlay" aria-hidden="true" />

      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">Employer lead generation for immigration firms</p>
          <RotatingHeadline
            texts={heroHeadlines}
            interval={5500}
            className="hero-title"
          />
          <p className="hero-subtitle">
            We help Canadian immigration firms connect with employers through
            targeted research, introductions, and coordination—so your team can
            build meaningful employer relationships for its clients.
          </p>
          <div className="hero-actions">
            <a href="#get-started" className="btn btn-primary">
              Discuss employer leads
            </a>
            <a href="#services" className="btn btn-ghost-light">
              How it works
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}