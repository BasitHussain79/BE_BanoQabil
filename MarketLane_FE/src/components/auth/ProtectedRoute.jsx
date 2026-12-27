import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
export default function ProtectedRoute({roles}){
  const {user,loading}=useAuth();const location=useLocation();
  if(loading)return <p role="status">Checking session…</p>;
  if(!user)return <Navigate to="/login" state={{from:location.pathname}} replace/>;
  if(roles&&!roles.includes(user.role))return <Navigate to="/" replace/>;
  return <Outlet/>;
}
