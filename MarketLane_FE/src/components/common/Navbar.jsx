import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto p-4 flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-2 text-2xl font-black tracking-tight"
        >
          <span className="bg-indigo-700 text-white rounded-xl px-3 py-1">
            m.
          </span>
          MarketLane
        </Link>
        <nav className="flex flex-wrap items-center gap-3 text-sm font-medium">
          <NavLink to="/ads">Browse</NavLink>
          {user ? (
            <>
              <NavLink to="/favorites">Saved</NavLink>
              <NavLink to="/messages">Messages</NavLink>
              <NavLink to="/my-ads">My ads</NavLink>
              <NavLink to="/profile">Account</NavLink>
              {["admin", "moderator"].includes(user.role) && (
                <NavLink to="/admin">Admin</NavLink>
              )}
              <button onClick={logout} className="text-slate-500">
                Sign out
              </button>
            </>
          ) : (
            <NavLink to="/login">Sign in</NavLink>
          )}
          <Link to="/sell" className="cta">
            + Post an ad
          </Link>
        </nav>
      </div>
    </header>
  );
}
