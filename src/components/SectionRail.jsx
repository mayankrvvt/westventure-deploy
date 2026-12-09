import { useScrollSpy } from "../hooks/useScrollSpy";
import { classNames } from "../utils/classNames";
import "./SectionRail.css";

const sections = [
  { id: "home", number: "01" },
  { id: "services", number: "02" },
  { id: "approach", number: "03" },
  { id: "get-started", number: "04" },
];

/**
 * A fixed vertical index on large screens showing which section of the
 * page is currently in view, with click-to-jump. Hidden below 1280px so
 * it never competes for space with real content.
 */
const sectionIds = sections.map(section => section.id);

export default function SectionRail() {
  const activeId = useScrollSpy(sectionIds);

  return (
    <nav className="section-rail" aria-label="Page sections">
      {sections.map((section) => (
        <a
          key={section.id}
          href={`#${section.id}`}
          className={classNames("section-rail-dot", section.id === activeId && "is-active")}
          aria-label={`Go to ${section.id} section`}
          aria-current={section.id === activeId ? "true" : undefined}
        >
          {section.number}
        </a>
      ))}
    </nav>
  );
}