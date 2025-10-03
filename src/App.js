import React, { useState } from "react";
import CapturarModelo from "./components/CapturarModelo";
import EntrenarModelo from "./components/EntrenarModelo";
import UsarModelo from "./components/UsarModelo";
import Dash from "./components/Dash"; // Importamos el nuevo componente renombrado
import "./App.css";

function App() {
  // 👇 Inicializamos con "dashboard" para que muestre la vista al inicio
  const [vista, setVista] = useState("dashboard");

  const cambiarVista = (nuevaVista) => {
    setVista(nuevaVista);
  };

  return (
    <>
      {vista === "dashboard" && <Dash cambiarVista={cambiarVista} />}
      {vista === "capturar" && <CapturarModelo cambiarVista={cambiarVista} />}
      {vista === "entrenar" && <EntrenarModelo cambiarVista={cambiarVista} />}
      {vista === "usar" && <UsarModelo cambiarVista={cambiarVista} />}
    </>
  );
}

export default App;
