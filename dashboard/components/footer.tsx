import { Brand } from "./brand";

export function Footer() {
  return (
    <footer id="release" className="site-footer">
      <div className="shell">
        <div className="footer-main">
          <div className="footer-brand">
            <Brand />
            <p>
              A little clarity in a world
              <br />
              of convincing deception.
            </p>
          </div>
          <div className="footer-release">
            <h2>Your browser’s next second opinion.</h2>
            <p>
              We’re building an extension to help you assess suspicious
              messages, links, and webpages. The web store link will be
              available here when it launches.
            </p>
            <span className="release-label">
              <span className="status-dot" />
              Extension coming soon
            </span>
          </div>
          <nav className="footer-nav" aria-label="Footer navigation">
            <a href="#home">Overview</a>
            <a href="#scan-preview">Scan preview</a>
            <a href="#home">Back to top ↑</a>
          </nav>
        </div>
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} BhramGuard</p>
          <p>Designed for a more thoughtful click.</p>
        </div>
      </div>
    </footer>
  );
}
