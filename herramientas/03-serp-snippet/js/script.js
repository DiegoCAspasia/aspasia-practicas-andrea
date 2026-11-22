// Constantes de límites en píxeles (referencia Tarea 03 y Google)
const LIMITE_TITULO_ESCRITORIO = 580;
const LIMITE_DESC_ESCRITORIO = 920;
const LIMITE_TITULO_MOVIL = 640; // Hasta 2 líneas.
const LIMITE_DESC_MOVIL = 680; // Entre 3 y 4 líneas.

// Canvas invisible para medir el ancho exacto en píxeles
const canvasInvisible = document.createElement("canvas");
const ctx = canvasInvisible.getContext("2d");

/**
 * Mide el ancho en píxeles de un texto dado usando una fuente específica
 */
function medirAnchoPixel(texto, fuente) {
  ctx.font = fuente;
  return ctx.measureText(texto).width;
}

/**
 * Trunca el texto palabra por palabra añadiendo "…" si supera el ancho máximo en píxeles
 */
function truncarTextoPorPixeles(texto, maxPx, fuente) {
  if (medirAnchoPixel(texto, fuente) <= maxPx) {
    return texto;
  }

  const palabras = texto.split(" ").filter(function (palabra) {
    return palabra !== "";
  });

  let textoAjustado = "";

  for (let i = 0; i < palabras.length; i++) {
    const separador = textoAjustado === "" ? "" : " ";
    const prueba = textoAjustado + separador + palabras[i] + "…";

    if (medirAnchoPixel(prueba, fuente) > maxPx && textoAjustado !== "") {
      break;
    }
    textoAjustado += separador + palabras[i];
  }

  return textoAjustado + "…";
}

document.addEventListener("DOMContentLoaded", function () {
  const inputTitle = document.getElementById("serp-title");
  const inputUrl = document.getElementById("serp-url");
  const inputDesc = document.getElementById("serp-desc");

  const previewTitle = document.getElementById("preview-title");
  const previewUrl = document.getElementById("preview-url");
  const previewDesc = document.getElementById("preview-desc");
  const previewBox = document.getElementById("serp-preview");

  const progressTitle = document.getElementById("progress-title");
  const progressDesc = document.getElementById("progress-desc");
  const infoTitle = document.getElementById("info-title");
  const infoDesc = document.getElementById("info-desc");

  const tabBtns = document.querySelectorAll(".pestania-btn");
  let vistaActual = "escritorio";

  // Cambio de vistas (Escritorio / Móvil)
  for (let i = 0; i < tabBtns.length; i++) {
    tabBtns[i].addEventListener("click", function () {
      for (let j = 0; j < tabBtns.length; j++) {
        tabBtns[j].classList.remove("activo");
      }
      this.classList.add("activo");

      const vista = this.getAttribute("data-view");
      vistaActual = vista === "movil" ? "movil" : "escritorio";

      if (vistaActual === "movil") {
        previewBox.classList.remove("desktop-view");
        previewBox.classList.add("mobile-view");
      } else {
        previewBox.classList.remove("mobile-view");
        previewBox.classList.add("desktop-view");
      }

      actualizarSERP();
    });
  }

  // Función principal de actualización en tiempo real
  function actualizarSERP() {
    const tVal =
      inputTitle.value ||
      "Título de ejemplo para la previsualización en Google";
    const uVal = inputUrl.value || "https://ejemplo.com › categoria › articulo";
    const dVal =
      inputDesc.value ||
      "Esta es la descripción que aparecerá en los resultados de búsqueda de Google...";

    let limiteTitulo = LIMITE_TITULO_ESCRITORIO;
    let limiteDesc = LIMITE_DESC_ESCRITORIO;

    if (vistaActual === "movil") {
      limiteTitulo = LIMITE_TITULO_MOVIL;
      limiteDesc = LIMITE_DESC_MOVIL;
    }

    // 1. Medición de Título (Fuente usada en simulación: 20px Arial)
    const anchoTitulo = medirAnchoPixel(tVal, "20px Arial");
    const porcentajeTitulo = (anchoTitulo / limiteTitulo) * 100;

    progressTitle.style.width =
      (porcentajeTitulo > 100 ? 100 : porcentajeTitulo) + "%";
    actualizarColorBarra(progressTitle, porcentajeTitulo);
    infoTitle.textContent =
      Math.round(anchoTitulo) + " / " + limiteTitulo + " px";

    // Truncar título si excede
    previewTitle.textContent = truncarTextoPorPixeles(
      tVal,
      limiteTitulo,
      "20px Arial",
    );

    // 2. Formatear URL (reemplazar barras por flechitas estilo Google)
    previewUrl.textContent = uVal
      .replace(/https?:\/\//, "")
      .replace(/\//g, " › ");

    // 3. Medición de Descripción (Fuente usada: 14px Arial)
    const anchoDesc = medirAnchoPixel(dVal, "14px Arial");
    const porcentajeDesc = (anchoDesc / limiteDesc) * 100;

    progressDesc.style.width =
      (porcentajeDesc > 100 ? 100 : porcentajeDesc) + "%";
    actualizarColorBarra(progressDesc, porcentajeDesc);
    infoDesc.textContent =
      Math.round(anchoDesc) + " / " + limiteDesc + " px";

    // Truncar descripción si excede
    previewDesc.textContent = truncarTextoPorPixeles(
      dVal,
      limiteDesc,
      "14px Arial",
    );
  }

  function actualizarColorBarra(barra, porcentaje) {
    if (porcentaje > 100) {
      barra.style.backgroundColor = "#dc2626"; // Rojo si lo supera
    } else if (porcentaje > 80) {
      barra.style.backgroundColor = "#d97706"; // Naranja cerca del límite
    } else {
      barra.style.backgroundColor = "#1a73e8"; // Azul óptimo
    }
  }

  // Event listeners para tiempo real
  inputTitle.addEventListener("input", actualizarSERP);
  inputUrl.addEventListener("input", actualizarSERP);
  inputDesc.addEventListener("input", actualizarSERP);

  // Inicializar con valores por defecto
  actualizarSERP();
});