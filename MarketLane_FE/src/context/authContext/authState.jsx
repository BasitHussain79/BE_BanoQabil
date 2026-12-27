import { useEffect, useState } from "react";
import { AuthContext } from "./authContext";
import { authService } from "../../services/authService";

export default function AuthState({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    if (!localStorage.getItem("classifieds.token")) {
      setLoading(false);
      return;
    }
    authService
      .me()
      .then((value) => {
        if (alive) setUser(value);
      })
      .catch((error) => {
        if (alive && [401, 403].includes(error.response?.status))
          localStorage.removeItem("classifieds.token");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const login = async (data) => {
    const result = await authService.login(data);
    localStorage.setItem("classifieds.token", result.token);
    setUser(result.user);
    return result.user;
  };
  const logout = () => {
    localStorage.removeItem("classifieds.token");
    setUser(null);
  };
  
  return (
    <AuthContext.Provider value={{ user, loading, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}
