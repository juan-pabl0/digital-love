import { useLocation } from "react-router-dom";
import Aurora from "./reactbits/Aurora.jsx";
import FaultyTerminal from "./reactbits/FaultyTerminal.jsx";

const reducedMotion =
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Background() {
  const { pathname } = useLocation();
  const isLogin = pathname === "/login";

  return (
    <div className="background" aria-hidden="true">
      {isLogin ? (
        <FaultyTerminal
          tint="#b468ff"
          glyphs="blocks"
          scale={1.8}
          digitSize={1.35}
          timeScale={0.7}
          brightness={0.75}
          glow={0}
          persistence={0.14}
          mouseStrength={0.3}
          mouseGlow={0.45}
          curvature={0.31}
          vignette={0}
          clickEffect="none"
          scramble={0.5}
          scanlineIntensity={0.5}
          glitchAmount={1}
          flickerAmount={1.2}
          noiseAmp={1}
          chromaticAberration={0.8}
          mouseReact
          pageLoadAnimation
          pause={reducedMotion}
          lightMode={false}
        />
      ) : (
        <Aurora
          colorStops={["#10b981", "#a855f7", "#6366f1"]}
          amplitude={1.4}
          blend={0.59}
          height={0.52}
          speed={1}
          glow={0.6}
          scale={1.6}
          brightness={0.8}
          layers={2}
          direction="top"
          opacity={1}
          mouseInteraction
          intro
          lightMode={false}
          paused={reducedMotion}
        />
      )}
    </div>
  );
}
