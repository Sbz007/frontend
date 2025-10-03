import React, { useRef, useEffect, useState } from "react";
import { Hands } from "@mediapipe/hands";
import { Camera } from "@mediapipe/camera_utils";
import API_URL from "../config";
import "./CapturarModelo.css";

export default function CapturarModelo({ cambiarVista }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const cameraRef = useRef(null);

  const [isRunning, setIsRunning] = useState(false);
  const [status, setStatus] = useState("Cámara apagada");
  const [modeloId, setModeloId] = useState(null); // se asignará al guardar
  const [nombreModelo, setNombreModelo] = useState(""); // nombre del modelo
  const [capturas, setCapturas] = useState([]);
  const [ultimaCaptura, setUltimaCaptura] = useState(null);
  const [creating, setCreating] = useState(false);
  const [charSeleccionado, setCharSeleccionado] = useState(null);

  // Letras, números y operaciones
  const letras = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("");
  const numeros = "0123456789".split("");
  const simbolos = ["+", "-", "×", "÷"];

  // --- Inicialización de MediaPipe Hands ---
  useEffect(() => {
    const videoElement = videoRef.current;
    const canvasElement = canvasRef.current;
    const canvasCtx = canvasElement.getContext("2d");

    const hands = new Hands({
      locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });

    hands.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.7,
    });

    hands.onResults((results) => {
      canvasCtx.save();
      canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

      if (results.image) {
        canvasCtx.drawImage(
          results.image,
          0,
          0,
          canvasElement.width,
          canvasElement.height
        );
      }

      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        results.multiHandLandmarks.forEach((landmarks, handIndex) => {
          landmarks.forEach((point) => {
            canvasCtx.beginPath();
            canvasCtx.arc(
              point.x * canvasElement.width,
              point.y * canvasElement.height,
              4,
              0,
              2 * Math.PI
            );
            canvasCtx.fillStyle = handIndex === 0 ? "#FF6B6B" : "#3a86ff";
            canvasCtx.fill();
          });
        });

        setUltimaCaptura(results.multiHandLandmarks);
        setStatus(
          results.multiHandLandmarks.length === 2
            ? "Dos manos detectadas ✋🤚"
            : "Una mano detectada 👋"
        );
      } else {
        setUltimaCaptura(null);
        setStatus(
          isRunning ? "Cámara encendida ✅ (esperando manos)" : "Cámara apagada"
        );
      }

      canvasCtx.restore();
    });

    cameraRef.current = new Camera(videoElement, {
      onFrame: async () => {
        try {
          await hands.send({ image: videoElement });
        } catch (err) {
          console.error("Error enviando frame a MediaPipe:", err);
        }
      },
      width: 960,
      height: 720,
    });

    return () => {
      try {
        videoRef.current?.srcObject?.getTracks()?.forEach((t) => t.stop());
      } catch {}
    };
  }, [isRunning]);

  // --- Funciones ---
  const toggleCamera = () => {
    if (isRunning) {
      try {
        videoRef.current?.srcObject?.getTracks()?.forEach((t) => t.stop());
      } catch {}
      setIsRunning(false);
      setStatus("Cámara apagada");
    } else {
      if (!cameraRef.current) {
        alert("La cámara aún no está lista. Recarga la página si esto persiste.");
        return;
      }
      cameraRef.current.start();
      setIsRunning(true);
      setStatus("Cámara encendida ✅");
    }
  };

  const handleCaracterClick = (caracter) => {
    setCharSeleccionado(caracter);

    // Si no hay nombre de modelo, asignamos nombre temporal
    if (!nombreModelo) {
      setNombreModelo(`Modelo_${caracter}`);
    }
  };

  const agregarCaptura = () => {
    if (!charSeleccionado) {
      alert("Primero selecciona un carácter.");
      return;
    }
    if (!ultimaCaptura) {
      alert("No hay manos detectadas.");
      return;
    }
    setCapturas((prev) => [...prev, ultimaCaptura]);
    alert(`Captura del carácter "${charSeleccionado}" registrada ✅`);
  };

  const guardarModelo = async () => {
    if (!charSeleccionado) {
      alert("Primero selecciona un carácter.");
      return;
    }
    if (capturas.length < 15) {
      alert(`Necesitas 15 capturas, actualmente tienes ${capturas.length}`);
      return;
    }

    setCreating(true);
    try {
      // 1️⃣ Crear modelo en el servidor
      const res = await fetch(`${API_URL}/api/modelos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre: nombreModelo }),
      });
      if (!res.ok) {
        const text = await res.text();
        alert("Error creando modelo: " + (text || res.status));
        setCreating(false);
        return;
      }
      const result = await res.json();
      const modelo = result?.modelo;
      if (!modelo?.id) {
        alert("Respuesta inesperada del servidor.");
        setCreating(false);
        return;
      }
      setModeloId(modelo.id);

      // 2️⃣ Guardar capturas
      const resCapturas = await fetch(`${API_URL}/api/capturas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modeloId: modelo.id, data: capturas }),
      });
      if (!resCapturas.ok) {
        const text = await resCapturas.text();
        alert("Error guardando capturas: " + (text || resCapturas.status));
        setCreating(false);
        return;
      }
      await resCapturas.json();

      alert(`Modelo "${nombreModelo}" guardado con éxito ✅`);

      // Reset
      setCapturas([]);
      setModeloId(null);
      setNombreModelo("");
      setUltimaCaptura(null);
      setCharSeleccionado(null);
    } catch (err) {
      console.error(err);
      alert("Error guardando modelo y capturas.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="center-container">
      <div className="main-container">
        {/* Cámara y botones debajo */}
        <div className="canvas-container">
          <canvas ref={canvasRef} width={960} height={720} className="video-canvas"/>
          <video ref={videoRef} style={{ display: "none" }} />

          <div className="button-row">
            <button onClick={toggleCamera}>
              {isRunning ? "Apagar Cámara" : "Encender Cámara"}
            </button>
            <button onClick={agregarCaptura} disabled={!ultimaCaptura || !charSeleccionado}>
              Agregar Captura ({capturas.length}/15)
            </button>
            <button onClick={guardarModelo} disabled={capturas.length < 15 || creating}>
              {creating ? "Guardando..." : "Guardar Modelo"}
            </button>
          </div>

          <div className="button-row">
            <button className="back-btn" onClick={() => cambiarVista("dashboard")}>
              ← Volver al menú
            </button>
          </div>

          <div className="modelo-info">
            <strong>Modelo activo:</strong> {nombreModelo || "— ninguno —"} <br/>
            <strong>Capturas actuales:</strong> {capturas.length}/15 <br/>
            {charSeleccionado && (
              <div>
                <strong>Carácter seleccionado:</strong> {charSeleccionado}
              </div>
            )}
          </div>
        </div>

        {/* Panel de caracteres */}
        <div className="char-panel-container">
          <div className="char-master-card">
            <h3>Selecciona un carácter para capturar:</h3>

            <div className="char-section">
              <h4>Letras</h4>
              <div className="char-panel letras-grid">
                {letras.map((l) => (
                  <div
                    key={l}
                    className={`char-card ${charSeleccionado === l ? "captured" : ""}`}
                    onClick={() => handleCaracterClick(l)}
                  >
                    {l}
                  </div>
                ))}
              </div>
            </div>

            <div className="char-section">
              <h4>Números</h4>
              <div className="char-panel numeros-grid">
                {numeros.map((n) => (
                  <div
                    key={n}
                    className={`char-card ${charSeleccionado === n ? "captured" : ""}`}
                    onClick={() => handleCaracterClick(n)}
                  >
                    {n}
                  </div>
                ))}
              </div>
            </div>

            <div className="char-section">
              <h4>Operaciones</h4>
              <div className="char-panel simbolos-grid">
                {simbolos.map((s) => (
                  <div
                    key={s}
                    className={`char-card ${charSeleccionado === s ? "captured" : ""}`}
                    onClick={() => handleCaracterClick(s)}
                  >
                    {s}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
