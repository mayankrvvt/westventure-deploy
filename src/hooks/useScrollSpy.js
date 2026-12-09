import { useEffect, useState } from "react";

// Track the section crossing the middle of the viewport, including short
// last sections that cannot reach the midpoint at the end of the page.
export function useScrollSpy(ids) {
  const [activeId, setActiveId] = useState(ids[0]);
  useEffect(() => {
    const sections = ids.map(id => document.getElementById(id)).filter(Boolean);
    let frame;
    function update() {
      frame = undefined;
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      const current = atEnd ? sections.at(-1) :
        sections.filter(node => node.getBoundingClientRect().top <= window.innerHeight / 2).at(-1);
      setActiveId(current?.id ?? ids[0]);
    }
    function schedule() {
      frame ??= requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ids]);
  return activeId;
}
