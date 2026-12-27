import { useState, useEffect, useCallback } from "react";
import { errorMessage } from "../services/api";

export function useResource(load, key) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setData(null);
    Promise.resolve()
      .then(load)
      .then((value) => {
        if (active) setData(value);
      })
      .catch((e) => {
        if (active) setError(errorMessage(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [key, version]); // key describes the request inputs
  
  return { data, loading, error, reload };
}
