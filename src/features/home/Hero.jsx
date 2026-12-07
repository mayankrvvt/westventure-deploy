import ImageSlideshow from "../../components/ImageSlideshow";
import heroImg0 from "../../assets/images/hero/img.jpg";
import heroImg1 from "../../assets/images/hero/img1.jpg";
import heroImg2 from "../../assets/images/hero/img2.jpg";
import heroImg3 from "../../assets/images/hero/img3.jpg";
import heroImg4 from "../../assets/images/hero/img4.jpg";
import "./Hero.css";

const heroImages = [
  { src: heroImg0, alt: "West Ventures — Canadian business district" },
  { src: heroImg1, alt: "West Ventures team collaborating" },
  { src: heroImg2, alt: "West Ventures client workspace" },
  { src: heroImg3, alt: "West Ventures staffing and recruiting session" },
  { src: heroImg4, alt: "West Ventures marketing planning session" },
];

export default function Hero() {
  return (
    <section id="home" className="hero">
      <ImageSlideshow images={heroImages} />
      <div className="hero-overlay" aria-hidden="true" />

      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">Employer lead generation for immigration firms</p>
          <h1 className="hero-title">
            Meet the employers who can move your clients forward.
          </h1>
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