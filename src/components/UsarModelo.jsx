// src/components/UsarModelo.jsx
import React, { useEffect, useRef, useState } from "react";
import * as tf from "@tensorflow/tfjs";
import { Hands } from "@mediapipe/hands";
import { Camera } from "@mediapipe/camera_utils";
import API_URL from "../config";

export default function UsarModelo({ cambiarVista }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const cameraRef = useRef(null);

  const [modelos, setModelos] = useState([]);
  const [modeloSeleccionado, setModeloSeleccionado] = useState(null);
  const [modeloTF, setModeloTF] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [prediccion, setPrediccion] = useState("—");

  const [entrenando, setEntrenando] = useState(false);
  const [contador, setContador] = useState(0);
  const [intentos, setIntentos] = useState([]);
  const [capturaActual, setCapturaActual] = useState(null);

  const [modeloCapturas, setModeloCapturas] = useState([]);

  // 🔹 Cargar lista de modelos
  useEffect(() => {
    const fetchModelos = async () => {
      try {
        const res = await fetch(`${API_URL}/api/modelos`);
        const data = await res.json();
        setModelos(data);
      } catch (err) {
        console.error("❌ Error cargando modelos:", err);
      }
    };
    fetchModelos();
  }, []);

  // 🔹 Cargar modelo TF y capturas
  const cargarModelo = async (modelo) => {
    if (!modelo) return;
    try {
      const tfModel = await tf.loadLayersModel(
        `${API_URL}/modelos/${modelo.id}/model.json`
      );
      setModeloTF(tfModel);
      setModeloSeleccionado(modelo);
      setModeloCapturas(modelo.capturas || []);
      alert(`✅ Modelo "${modelo.nombre}" cargado`);
    } catch (err) {
      console.error("❌ Error cargando modelo:", err);
    }
  };

  // 🔹 MediaPipe Hands
  useEffect(() => {
    const videoElement = videoRef.current;
    const canvasElement = canvasRef.current;
    const canvasCtx = canvasElement.getContext("2d");

    const hands = new Hands({
      locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });

    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.7,
    });

    hands.onResults((results) => {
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

      if (results.multiHandLandmarks?.length > 0) {
        const flat = results.multiHandLandmarks[0]
          .map((p) => [p.x, p.y, p.z])
          .flat();
        setCapturaActual(flat);

        if (modeloTF) {
          const input = tf.tensor2d([flat]);
          const prediction = modeloTF.predict(input);
          const label = prediction.argMax(-1).dataSync()[0];
          setPrediccion(`Clase ${label}`);
          input.dispose();
          prediction.dispose();
        }

        // Dibujar landmarks
        results.multiHandLandmarks[0].forEach((point) => {
          canvasCtx.beginPath();
          canvasCtx.arc(
            point.x * canvasElement.width,
            point.y * canvasElement.height,
            4,
            0,
            2 * Math.PI
          );
          canvasCtx.fillStyle = "lime";
          canvasCtx.fill();
        });
      } else {
        setPrediccion("—");
        setCapturaActual(null);
      }
    });

    cameraRef.current = new Camera(videoElement, {
      onFrame: async () => {
        await hands.send({ image: videoElement });
      },
      width: 640,
      height: 480,
    });
  }, [modeloTF]);

  // 🔹 Encender / apagar cámara
  const toggleCamera = () => {
    if (isRunning) {
      videoRef.current?.srcObject?.getTracks()?.forEach((t) => t.stop());
      setIsRunning(false);
    } else {
      cameraRef.current.start();
      setIsRunning(true);
    }
  };

  // 🔹 Iniciar entrenamiento
  const iniciarEntrenamiento = () => {
    if (!capturaActual) return alert("Espera a que MediaPipe detecte la mano");
    setEntrenando(true);
    setIntentos([]);
    setContador(0);
  };

  // 🔹 Tomar captura
  const tomarCaptura = () => {
    if (!capturaActual || modeloCapturas.length === 0) return;

    // Calcular similitud con capturas del modelo
    const similitudes = modeloCapturas.map((sesion) =>
      sesion.map((frame) => {
        const dist = frame.reduce((acc, p, i) => {
          const refVal = [p.x, p.y, p.z];
          return acc + refVal.reduce((a, v, j) => a + (v - capturaActual[i * 3 + j]) ** 2, 0);
        }, 0);
        return Math.sqrt(dist / frame.length);
      })
    );

    const minDist = Math.min(...similitudes.flat());
    const similarity = Math.max(0, 100 - minDist * 1000); // escala simple
    setIntentos((prev) => [...prev, similarity.toFixed(1)]);
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>Usar Modelo Entrenado (Vocales)</h2>

      <select
        onChange={(e) =>
          cargarModelo(modelos.find((m) => m.id === e.target.value))
        }
        value={modeloSeleccionado?.id || ""}
      >
        <option value="">-- Selecciona un modelo --</option>
        {modelos.map((m) => (
          <option key={m.id} value={m.id}>
            {m.nombre || `Modelo ${m.id}`}
          </option>
        ))}
      </select>

      <div style={{ margin: "10px 0", display: "flex", gap: 10 }}>
        <button onClick={toggleCamera}>
          {isRunning ? "Apagar Cámara" : "Encender Cámara"}
        </button>
        <button onClick={iniciarEntrenamiento} disabled={entrenando}>
          Empezar entrenamiento
        </button>
        <button onClick={tomarCaptura} disabled={!entrenando}>
          Tomar captura
        </button>
      </div>

      {entrenando && <p>Capturas tomadas: {intentos.length}</p>}

      <div style={{ display: "flex", gap: 20, marginTop: 10 }}>
        <canvas
          ref={canvasRef}
          width={640}
          height={480}
          style={{ border: "1px solid #ccc" }}
        />
        <video ref={videoRef} style={{ display: "none" }} />
        <div>
          <h3>Predicción:</h3>
          <p style={{ fontSize: "1.5rem" }}>{prediccion}</p>
        </div>
      </div>

      {intentos.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h3>Resultados de entrenamiento:</h3>
          <table style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={{ border: "1px solid #ccc", padding: 5 }}>Intento</th>
                <th style={{ border: "1px solid #ccc", padding: 5 }}>Similitud (%)</th>
              </tr>
            </thead>
            <tbody>
              {intentos.map((sim, i) => (
                <tr key={i}>
                  <td style={{ border: "1px solid #ccc", padding: 5 }}>{i + 1}</td>
                  <td style={{ border: "1px solid #ccc", padding: 5 }}>{sim}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ marginTop: 15 }}>
        <button
          style={{
            backgroundColor: "#ff6b6b",
            color: "#fff",
            padding: "8px 12px",
            border: "none",
            borderRadius: 4,
            cursor: "pointer",
          }}
          onClick={() => cambiarVista("dashboard")}
        >
          ← Volver al menú
        </button>
      </div>
    </div>
  );
}
