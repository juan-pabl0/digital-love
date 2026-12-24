import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <>
      <header className="topbar">
        <NavLink to="/fotos" className="brand">
          Digital Love
        </NavLink>

        <nav className="nav" aria-label="Principal">
          <NavLink to="/fotos">Fotos</NavLink>
          <NavLink to="/cartas">Cartas</NavLink>
          <NavLink to="/musica">Música</NavLink>
          <NavLink to="/acerca-de">Acerca de</NavLink>
        </nav>

        <div className="session">
          <span className="session-user">{user.username}</span>
          <button type="button" className="btn btn-ghost" onClick={logout}>
            Salir
          </button>
        </div>
      </header>

      <div className="shell">
        <main className="content">
          <Outlet />
        </main>
      </div>
    </>
  );
}
