// EntrenarModelo.jsx
import React, { useState, useEffect } from "react";
import * as tf from "@tensorflow/tfjs";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  BarChart,
  Bar,
} from "recharts";
import API_URL from "../config";
import "./EntrenarModelo.css";

export default function EntrenarModelo({ cambiarVista }) {
  const [modelos, setModelos] = useState([]);
  const [modeloSeleccionado, setModeloSeleccionado] = useState(null);
  const [epochs, setEpochs] = useState(30);
  const [batchSize, setBatchSize] = useState(32);
  const [learningRate, setLearningRate] = useState(0.01);
  const [datosEntrenamiento, setDatosEntrenamiento] = useState([]);
  const [confMatrix, setConfMatrix] = useState([]);
  const [resumen, setResumen] = useState(null);

  useEffect(() => {
    const fetchModelos = async () => {
      try {
        const res = await fetch(`${API_URL}/api/modelos`);
        const data = await res.json();
        setModelos(data);
      } catch (err) {
        console.error("Error cargando modelos:", err);
      }
    };
    fetchModelos();
  }, []);

  const normalizar = (xs) => {
    const xsT = tf.tensor2d(xs);
    const min = xsT.min(0);
    const max = xsT.max(0);
    return xsT.sub(min).div(max.sub(min));
  };

  const prepararDatos = (modelo) => {
    if (!modelo || !modelo.capturas?.length) return null;
    const xs = [];
    const ys = [];
    modelo.capturas.forEach((sesion, index) => {
      sesion.forEach((frame) => {
        const flat = frame.flat().map((p) => [p.x, p.y, p.z]).flat();
        xs.push(flat);
        ys.push(index);
      });
    });
    if (!xs.length) return null;
    const xTensor = normalizar(xs);
    const yTensor = tf.tensor1d(ys, "int32");
    const yOneHot = tf.oneHot(yTensor, modelo.capturas.length);
    return { xTensor, yOneHot, ys };
  };

  const calcularConfMatrix = (yTrue, yPred, numClases) => {
    const matrix = Array(numClases)
      .fill(0)
      .map(() => Array(numClases).fill(0));
    for (let i = 0; i < yTrue.length; i++) {
      matrix[yTrue[i]][yPred[i]] += 1;
    }
    return matrix.map((row, i) => ({
      clase: `Clase ${i}`,
      ...row.reduce((acc, val, j) => ({ ...acc, [`C${j}`]: val }), {}),
    }));
  };

  const iniciarAprendizaje = async () => {
    if (!modeloSeleccionado) return alert("Selecciona un modelo primero");

    const datos = prepararDatos(modeloSeleccionado);
    if (!datos) return alert("El modelo no tiene datos suficientes");

    const { xTensor, yOneHot, ys } = datos;
    const inputDim = xTensor.shape[1];
    const outputDim = yOneHot.shape[1];

    const model = tf.sequential();
    model.add(
      tf.layers.dense({ units: 128, activation: "relu", inputShape: [inputDim] })
    );
    model.add(tf.layers.dropout({ rate: 0.3 }));
    model.add(tf.layers.dense({ units: 64, activation: "relu" }));
    model.add(tf.layers.dropout({ rate: 0.2 }));
    model.add(tf.layers.dense({ units: outputDim, activation: "softmax" }));

    model.compile({
      optimizer: tf.train.adam(learningRate),
      loss: "categoricalCrossentropy",
      metrics: ["accuracy"],
    });

    setDatosEntrenamiento([]);
    setConfMatrix([]);
    setResumen(null);

    await model.fit(xTensor, yOneHot, {
      epochs,
      batchSize,
      shuffle: true,
      callbacks: {
        onEpochEnd: (epoch, logs) => {
          setDatosEntrenamiento((prev) => [
            ...prev,
            { epoch: epoch + 1, loss: logs.loss, accuracy: logs.acc || logs.accuracy },
          ]);
        },
      },
    });

    const preds = model.predict(xTensor);
    const predLabels = preds.argMax(-1).dataSync();
    const matrix = calcularConfMatrix(ys, predLabels, outputDim);
    setConfMatrix(matrix);

    const losses = datosEntrenamiento.map((d) => d.loss);
    const accuracies = datosEntrenamiento.map((d) => d.accuracy);
    setResumen({
      mejorAccuracy: Math.max(...accuracies).toFixed(3),
      epocaMejorAccuracy:
        datosEntrenamiento.findIndex((d) => d.accuracy === Math.max(...accuracies)) + 1,
      perdidaMinima: Math.min(...losses).toFixed(3),
      promedioAccuracy: (accuracies.reduce((a, b) => a + b, 0) / accuracies.length).toFixed(3),
      promedioLoss: (losses.reduce((a, b) => a + b, 0) / losses.length).toFixed(3),
    });

    try {
      // Guardar modelo directamente al backend
      await model.save(
        tf.io.browserHTTPRequest(`${API_URL}/api/guardar-modelo/${modeloSeleccionado.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        })
      );
      alert("✅ Entrenamiento finalizado y modelo guardado!");
    } catch (err) {
      console.error("❌ Error guardando modelo:", err);
      alert("❌ Error guardando modelo. Revisa la consola.");
    }
  };

  return (
    <div className="entrenar-container">
      <div style={{ position: "absolute", top: 20, left: 20 }}>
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

      <div className="entrenar-left">
        <h2>Entrenar Modelo</h2>
        <label>Selecciona modelo:</label>
        <select
          value={modeloSeleccionado?.id || ""}
          onChange={(e) =>
            setModeloSeleccionado(modelos.find((m) => m.id === e.target.value))
          }
        >
          <option value="">--Selecciona--</option>
          {modelos.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nombre || `Modelo ${m.id}`}
            </option>
          ))}
        </select>

        <label>Épocas:</label>
        <input
          type="number"
          value={epochs}
          onChange={(e) => setEpochs(parseInt(e.target.value))}
        />

        <label>Tamaño de lote:</label>
        <input
          type="number"
          value={batchSize}
          onChange={(e) => setBatchSize(parseInt(e.target.value))}
        />

        <label>Tasa de aprendizaje:</label>
        <input
          type="number"
          step="0.001"
          value={learningRate}
          onChange={(e) => setLearningRate(parseFloat(e.target.value))}
        />

        <button onClick={iniciarAprendizaje}>Iniciar Aprendizaje</button>
      </div>

      <div className="entrenar-right">
        <h3>Curvas de Loss y Accuracy</h3>
        <LineChart width={600} height={300} data={datosEntrenamiento}>
          <CartesianGrid stroke="#4a6274" strokeDasharray="5 5" />
          <XAxis dataKey="epoch" stroke="#fff" />
          <YAxis stroke="#fff" />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="loss" stroke="#ff6b6b" />
          <Line type="monotone" dataKey="accuracy" stroke="#3a86ff" />
        </LineChart>

        <h3>Matriz de Confusión</h3>
        {confMatrix.length > 0 && (
          <BarChart width={600} height={300} data={confMatrix}>
            <CartesianGrid stroke="#4a6274" strokeDasharray="3 3" />
            <XAxis dataKey="clase" stroke="#fff" />
            <YAxis stroke="#fff" />
            <Tooltip />
            <Legend />
            {Object.keys(confMatrix[0])
              .filter((k) => k !== "clase")
              .map((key, i) => (
                <Bar
                  key={key}
                  dataKey={key}
                  fill={i % 2 === 0 ? "#3a86ff" : "#ff6b6b"}
                />
              ))}
          </BarChart>
        )}

        {resumen && (
          <div className="resumen-entrenamiento">
            <h3>Resumen Estadístico</h3>
            <p>Mejor Accuracy: {resumen.mejorAccuracy}</p>
            <p>Época Mejor Accuracy: {resumen.epocaMejorAccuracy}</p>
            <p>Pérdida Mínima: {resumen.perdidaMinima}</p>
            <p>Promedio Accuracy: {resumen.promedioAccuracy}</p>
            <p>Promedio Loss: {resumen.promedioLoss}</p>
          </div>
        )}
      </div>
    </div>
  );
}
