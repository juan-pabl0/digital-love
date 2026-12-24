import "./Footer.css";

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <p className="site-footer-copy">
          © {CURRENT_YEAR} Digital Love. Todos los derechos reservados ®
        </p>

        <div className="site-footer-brand">
          <span className="site-footer-powered">Powered By alghoritmica®</span>
          <img
            src="/images/catsgateway.svg"
            alt="alghoritmica logo"
            className="site-footer-logo"
          />
        </div>
      </div>
    </footer>
  );
}
