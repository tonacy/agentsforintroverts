import { Nav, Footer, PieceReveal, DeskShowcase, Story, Practice } from "@/components";
import { Opening } from "@/components/StudioStory";
import "./home-motion.css";

export default function Home() {
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to the main content
      </a>
      <div className="home-chrome">
        <Nav />
      </div>
      <main id="main-content" tabIndex={-1}>
        <Opening />
        <details className="inside-desk">
          <summary className="page-width">
            Inside Quiet Desk <span aria-hidden="true">+</span>
          </summary>
          <PieceReveal />
          <DeskShowcase />
          <Story />
        </details>
        <Practice />
      </main>
      <Footer />
    </>
  );
}
