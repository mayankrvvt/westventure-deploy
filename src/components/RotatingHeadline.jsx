import { useEffect, useRef, useState } from "react";
import "./RotatingHeadline.css";

export default function RotatingHeadline({
  paused = false,
  texts,
  interval = 3000,
  className = "",
}) {
  const [index, setIndex] = useState(0);
  const [outgoingIndex, setOutgoingIndex] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const fadeTimerRef = useRef(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(mediaQuery.matches);

    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (paused || isPaused || reducedMotion || texts.length <= 1) return;

    const intervalId = window.setInterval(() => {
      setOutgoingIndex(index);
      setIndex((currentIndex) => (currentIndex + 1) % texts.length);

      if (fadeTimerRef.current) {
        window.clearTimeout(fadeTimerRef.current);
      }
      fadeTimerRef.current = window.setTimeout(() => {
        setOutgoingIndex(null);
        fadeTimerRef.current = null;
      }, 360);
    }, interval);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [paused, isPaused, interval, reducedMotion, texts.length, index]);

  useEffect(() => () => {
    if (fadeTimerRef.current) {
      window.clearTimeout(fadeTimerRef.current);
    }
  }, []);

  return (
    <h1
      className={`rotating-headline ${className}`.trim()}
      aria-live="off"
      aria-atomic="true"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      {texts.map((text, textIndex) => (
        <span
          key={`reserve-${textIndex}`}
          className="rotating-headline-text rotating-headline-reserve"
          aria-hidden="true"
        >
          {text}
        </span>
      ))}
      {reducedMotion ? (
        <span className="rotating-headline-text is-active">{texts[0]}</span>
      ) : (
        <>
          {outgoingIndex !== null && (
            <span
              key={`outgoing-${outgoingIndex}`}
              className="rotating-headline-text is-outgoing"
              aria-hidden="true"
            >
              {texts[outgoingIndex]}
            </span>
          )}
          <span
            key={`active-${index}`}
            className="rotating-headline-text is-active"
          >
            {texts[index]}
          </span>
        </>
      )}
    </h1>
  );
}
