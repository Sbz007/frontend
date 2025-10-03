// src/components/Dashboard.jsx

import React, { useState } from "react";
import "./Dash.css";

export default function Dashboard({ cambiarVista }) {
  // ESTADOS PARA LOGIN
  const [showLogin, setShowLogin] = useState(false);
  const [nextVista, setNextVista] = useState("");
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const USUARIO_VALIDO = "admin"; // Cambiar según necesidad
  const PASSWORD_VALIDA = "1234";

  // Función para manejar click en enlaces que requieren login
  const handleNavClick = (vista) => {
    if (vista === "capturar" || vista === "entrenar") {
      setNextVista(vista);
      setShowLogin(true);
    } else {
      cambiarVista(vista);
    }
  };

  // Función para verificar login
  const handleLogin = () => {
    if (usuario === USUARIO_VALIDO && password === PASSWORD_VALIDA) {
      setShowLogin(false);
      setUsuario("");
      setPassword("");
      setError("");
      cambiarVista(nextVista);
    } else {
      setError("Usuario o contraseña incorrectos");
    }
  };

  return (
    <div className="pagina">
      {/* 1. Encabezado Fijo */}
      <header className="encabezado-fijo">
        <nav className="barra-navegacion">
          <div className="logo">AI Project</div>
          <div className="enlaces-navegacion">
            <a href="#capturar" onClick={(e) => { e.preventDefault(); handleNavClick("capturar"); }}>Capturar Datos</a>
            <a href="#entrenar" onClick={(e) => { e.preventDefault(); handleNavClick("entrenar"); }}>Entrenar Modelo</a>
            <a href="#contacto">Contacto</a>
          </div>
        </nav>
      </header>

      {/* 2. Sección Principal (Hero) */}
      <main>
        <section className="seccion-hero">
          <div className="contenido-hero">
            <h1 className="titulo-hero">Potencia tus decisiones con Inteligencia Artificial</h1>
            <p className="subtitulo-hero">
              Te guiamos a través de cada paso: desde la recolección de datos hasta el lanzamiento de tu modelo.
            </p>
            <button className="boton-hero" onClick={() => cambiarVista("usar")}>
              <span>▷</span> Probar el Modelo
            </button>
          </div>
        </section>

        {/* SECCIONES EXISTENTES */}
        <section id="por-que-usar" className="seccion-por-que">
          <div className="contenedor">
            <h2 className="titulo-seccion"><span className="icono-titulo">💡︎</span> ¿Por qué usar nuestra IA?</h2>
            <div className="grid-caracteristicas">
              <div className="item-caracteristica">
                <span className="icono-caracteristica"> ⚡︎ </span>
                <div>
                  <h4>Rápido</h4>
                  <p>Procesa miles de datos en segundos.</p>
                </div>
              </div>
              <div className="item-caracteristica">
                <span className="icono-caracteristica">🎯︎</span>
                <div>
                  <h4>Preciso</h4>
                  <p>Entrenamiento optimizado para alcanzar el objetivo.</p>
                </div>
              </div>
              <div className="item-caracteristica">
                <span className="icono-caracteristica">📈︎</span>
                <div>
                  <h4>Escalable</h4>
                  <p>Crece y se adapta a tus proyectos y plataformas.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="como-funciona" className="seccion-info">
          <div className="contenedor">
            <h2 className="titulo-seccion"><span className="icono-titulo">📘︎</span> Cómo funciona</h2>
            <div className="lista-pasos">
              <div className="paso">
                <div className="numero-paso">1</div>
                <p>Captura datos en tiempo real con tu cámara o sensores.</p>
              </div>
              <div className="paso">
                <div className="numero-paso">2</div>
                <p>Entrena tu modelo con parámetros personalizados.</p>
              </div>
              <div className="paso">
                <div className="numero-paso">3</div>
                <p>Prueba y despliega tu IA en producción.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="servicios" className="seccion-servicios">
          <div className="contenedor">
            <h2 className="titulo-seccion">Nuestro Proceso</h2>
            <div className="grid-servicios">
              <div className="tarjeta-servicio">
                <div className="icono-servicio">◐</div>
                <h3>1. Capturar Datos</h3>
                <p>Recolectamos la información necesaria y la estructuramos para que tu modelo pueda aprender de ella de manera efectiva.</p>
              </div>
              <div className="tarjeta-servicio">
                <div className="icono-servicio">⚙</div>
                <h3>2. Entrenar Modelo</h3>
                <p>Procesamos los datos y ajustamos los algoritmos con técnicas avanzadas para optimizar su precisión y rendimiento.</p>
              </div>
              <div className="tarjeta-servicio">
                <div className="icono-servicio">▷</div>
                <h3>3. Usar Modelo</h3>
                <p>Pon en marcha tu inteligencia artificial y obtén predicciones, análisis o automatizaciones en tiempo real.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="proximas-funciones" className="seccion-proximas">
          <div className="contenedor">
            <h2 className="titulo-seccion"><span className="icono-titulo">🆕︎</span> Próximas Funciones</h2>
            <div className="grid-funciones">
              <div className="funcion-futura">
                <span className="icono-futuro">🎙︎</span>
                <p>Reconocimiento de voz integrado</p>
              </div>
              <div className="funcion-futura">
                <span className="icono-futuro">📊︎</span>
                <p>Panel avanzado de estadísticas</p>
              </div>
              <div className="funcion-futura">
                <span className="icono-futuro">🌐︎</span>
                <p>Integración con dispositivos IoT</p>
              </div>
            </div>
          </div>
        </section>

        <section id="testimonios" className="seccion-testimonios">
          <div className="contenedor">
            <h2 className="titulo-seccion"><span className="icono-titulo">👥︎</span> Testimonios</h2>
            <div className="grid-testimonios">
              <blockquote className="tarjeta-testimonio">
                <p>"Gracias a este modelo, automatizamos el 80% de nuestro proceso."</p>
                <cite>- Empresa X</cite>
              </blockquote>
              <blockquote className="tarjeta-testimonio">
                <p>"Ahora entrenar una IA es tan fácil como hacer click."</p>
                <cite>- Usuario Beta</cite>
              </blockquote>
            </div>
          </div>
        </section>

        <section id="contacto" className="seccion-contacto">
          <div className="contenedor">
            <h2 className="titulo-seccion"><span className="icono-titulo">✉︎</span> ¿Tienes un proyecto en mente?</h2>
            <p>Hablemos de cómo la IA puede transformarlo. Contáctanos para una consulta.</p>
            <button className="boton-hero">Contactar</button>
          </div>
        </section>
      </main>

      {/* MODAL DE LOGIN */}
      {showLogin && (
        <div className="login-modal">
          <div className="login-content animate">
            <h3>🔒 Iniciar Sesión</h3>
            <input
              type="text"
              placeholder="Usuario"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
            />
            <input
              type="password"
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error && <p className="error">{error}</p>}
            <button className="btn-login" onClick={handleLogin}>Ingresar</button>
            <button className="btn-cancel" onClick={() => setShowLogin(false)}>Cancelar</button>
          </div>
        </div>
      )}
    </div>
  );
}
