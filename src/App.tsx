import { lazy, Suspense, useEffect, useState } from "react";
import { Certificates } from "./components/Certificates";
import { Contact } from "./components/Contact";
import { Hero } from "./components/Hero";
import { Navbar } from "./components/Navbar";
import { NeuralBackground } from "./components/NeuralBackground";
import { Projects } from "./components/Projects";
import { ResumeViewer } from "./components/ResumeViewer";
import { About, Achievements, Experience, Skills } from "./components/Sections";
import { profile } from "./data/portfolio";

// The private pages (Resume Studio, Applications) are only built into the site in dev, or when a
// passphrase hash is set (see src/private/lock.ts). Otherwise this is a constant null and their
// chunks are never emitted.
const PRIVATE_PAGES =
  import.meta.env.DEV || import.meta.env.VITE_STUDIO_KEY_HASH
    ? { "#/studio": lazy(() => import("./studio/Studio")), "#/applications": lazy(() => import("./careers/Careers")) }
    : null;

function useHash() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return hash;
}

export default function App() {
  const [resumeOpen, setResumeOpen] = useState(false);
  const openResume = () => setResumeOpen(true);
  const hash = useHash();

  const PrivatePage = PRIVATE_PAGES?.[hash as keyof typeof PRIVATE_PAGES];
  if (PrivatePage)
    return (
      <Suspense fallback={<p className="grid min-h-dvh place-items-center text-sm text-muted">Loading...</p>}>
        <PrivatePage />
      </Suspense>
    );

  return (
    <>
      <NeuralBackground />
      <Navbar onViewResume={openResume} />
      <main className="mx-auto max-w-6xl px-5 sm:px-8">
        <Hero onViewResume={openResume} />
        <About />
        <Experience />
        <Projects />
        <Skills />
        <Certificates />
        <Achievements />
        <Contact />
      </main>
      <footer className="border-t border-line py-8 text-center text-sm text-muted">
        © {new Date().getFullYear()} {profile.name}
      </footer>
      <ResumeViewer open={resumeOpen} onClose={() => setResumeOpen(false)} />
    </>
  );
}
