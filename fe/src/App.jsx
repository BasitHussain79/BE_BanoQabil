import React, { useContext, useEffect, useState } from "react";

const App = () => {
  const [state, setState] = useState("");
  const [count, setCount] = useState(0);

  useEffect(() => {
    console.log("Hello");
  }, [count]);

  return (
    <>
      <input type="text" onChange={(e) => setState(e.target.value)} />
      <p>{state}</p>
      <button onClick={() => setCount(count + 1)}>{count}</button>
    </>
  );
};

export default App;
