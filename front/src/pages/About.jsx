import { useEffect, useMemo, useState } from "react";
import { api } from "../lib/api.js";
import AnimatedContent from "../components/reactbits/AnimatedContent.jsx";
import BlurText from "../components/reactbits/BlurText.jsx";
import SpotlightCard from "../components/reactbits/SpotlightCard.jsx";

export default function About() {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getAbout()
      .then((data) => setContent(data.content ?? ""))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const paragraphs = useMemo(
    () =>
      content
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean),
    [content]
  );

  return (
    <div className="about-page">
      <div className="page-head about-head">
        <h1 className="page-title">
          <BlurText text="Acerca de" delay={100} trigger="load" />
        </h1>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {loading && <p className="status" role="status">Cargando…</p>}

      {!loading && (
        <AnimatedContent distance={24} duration={0.6}>
          <SpotlightCard className="about-card" spotlightColor="#fb7185" intensity={0.1}>
            <article className="about-body stack">
              {paragraphs.length > 0 ? (
                paragraphs.map((text, i) => (
                  <p key={i} className="about-text">
                    {text}
                  </p>
                ))
              ) : (
                <p className="muted">Todavía no hay texto en esta sección.</p>
              )}
            </article>
          </SpotlightCard>
        </AnimatedContent>
      )}
    </div>
  );
}
