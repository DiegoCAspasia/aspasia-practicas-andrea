// Tamaño de imagen recomendado
const ANCHO_RECOMENDADO = 1200;
const ALTO_RECOMENDADO = 630;
const PROPORCION_RECOMENDADA = ANCHO_RECOMENDADO / ALTO_RECOMENDADO;

// Agrupamos los elementos relacionados con la imagen en un único objeto elementosImagen.
const elementosImagen = {
  inputImagen: document.querySelector("#og-image"),
  imgPreview: document.querySelector("#preview-imagen"),
  placeholder: document.querySelector("#preview-placeholder"),
  errorMsg: document.querySelector("#image-error"),
  dimensionesMsg: document.querySelector("#image-dimensions"),
  avisoMsg: document.querySelector("#image-warning"),
};
// Estado compartido de la imagen y temporizador de copiado
let imagenActualDataUrl = "";
let temporizadorCopia = null;

// Referencias del formulario, tarjetas sociales, código generado y botón de copiar
const elementosMeta = {
  form: document.querySelector("#og-form"),
  title: document.querySelector("#og-title"),
  description: document.querySelector("#og-description"),
  url: document.querySelector("#og-url"),
  siteName: document.querySelector("#og-site-name"),
  type: document.querySelector("#og-type"),
  codigoMeta: document.querySelector("#codigo-meta"),
  btnCopiar: document.querySelector("#btn-copiar-meta"),
  estadoCopia: document.querySelector("#estado-copia"),
  tarjetas: document.querySelectorAll(".tarjeta-social"),
  contadorTitle: document.querySelector("#contador-title"),
  contadorDescription: document.querySelector("#contador-description"),
};
// Constantes de los contadores de longitud
const LIMITE_TITULO_OG = 60;
const LIMITE_DESCRIPCION_OG = 160;

// Función para actualizar la longitud en caracteres
const actualizarContadorTexto = (
  elementoContador,
  texto,
  limiteRecomendado,
) => {
  if (!elementoContador) return;

  // Usamos [...texto].length para contar caracteres visibles (incluidos emojis) con precisión
  const longitud = [...texto].length;
  elementoContador.textContent = `${longitud} / ${limiteRecomendado} caracteres recomendados`;
  elementoContador.classList.toggle(
    "excede-limite",
    longitud > limiteRecomendado,
  );
};

// Botón de copiar
const mostrarEstadoCopia = (mensaje) => {
  elementosMeta.estadoCopia.textContent = mensaje;
  elementosMeta.estadoCopia.classList.remove("hidden");

  clearTimeout(temporizadorCopia);
  temporizadorCopia = setTimeout(() => {
    elementosMeta.estadoCopia.classList.add("hidden");
  }, 2500);
};

// Copiar etiquetas al portapapeles
const copiarTextoAlPortapapeles = async (texto) => {
  if (!texto) return false;

  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch {
      // Continuamos al respaldo clásico si falla el permiso del portapapeles
    }
  }

  const areaTemporal = document.createElement("textarea");
  areaTemporal.value = texto;
  areaTemporal.setAttribute("readonly", "");
  areaTemporal.style.position = "fixed";
  areaTemporal.style.opacity = "0";
  document.body.appendChild(areaTemporal);
  areaTemporal.select();

  let copiado = false;
  try {
    copiado = document.execCommand("copy");
  } finally {
    document.body.removeChild(areaTemporal);
  }

  return copiado;
};

// Validamos que el archivo es una imagen:
// Boolean evalua la existencia del archivo y type.startsWith comprueba su tipo MIME (image/png o image/jpeg).
const esArchivoImagen = (archivo) =>
  Boolean(archivo) && archivo.type.startsWith("image/");

/**
 * Funciones de aviso de error y limpieza.
 */
const mostrarErrorImagen = (mensaje) => {
  elementosImagen.errorMsg.textContent = mensaje;
  elementosImagen.errorMsg.classList.remove("hidden");
  elementosImagen.imgPreview.removeAttribute("src");
  elementosImagen.imgPreview.classList.add("hidden");
  elementosImagen.placeholder.classList.remove("hidden");

  limpiarInfoDimensiones();
  imagenActualDataUrl = "";
  actualizarVistaYCodigo();
};

const limpiarErrorImagen = () => {
  elementosImagen.errorMsg.textContent = "";
  elementosImagen.errorMsg.classList.add("hidden");
};

/**
 * Función para la vista previa
 */
const renderizarVistaPrevia = (dataUrl) => {
  limpiarErrorImagen();
  elementosImagen.imgPreview.src = dataUrl;
  elementosImagen.imgPreview.classList.remove("hidden");
  elementosImagen.placeholder.classList.add("hidden");

  comprobarDimensionesImagen(dataUrl);
  imagenActualDataUrl = dataUrl;
  actualizarVistaYCodigo();
};

/**
 * Función de lectura de la imagen
 */
const leerImagenConFileReader = (archivo) => {
  const lector = new FileReader();

  lector.addEventListener("load", () => {
    if (typeof lector.result === "string") {
      renderizarVistaPrevia(lector.result);
    }
  });

  lector.addEventListener("error", () => {
    mostrarErrorImagen(
      "No se pudo leer el archivo seleccionado. Inténtalo de nuevo.",
    );
  });

  lector.readAsDataURL(archivo);
};

const manejarCambioImagen = (evento) => {
  const archivo = evento.target.files?.[0];

  if (!archivo) {
    limpiarErrorImagen();
    elementosImagen.imgPreview.removeAttribute("src");
    elementosImagen.imgPreview.classList.add("hidden");
    elementosImagen.placeholder.classList.remove("hidden");

    limpiarInfoDimensiones();
    imagenActualDataUrl = "";
    actualizarVistaYCodigo();
    return;
  }

  if (!esArchivoImagen(archivo)) {
    mostrarErrorImagen("Por favor, selecciona un archivo de imagen válido.");
    return;
  }

  leerImagenConFileReader(archivo);
};

/**
 * Funciones para evaluar el tamaño de la imagen, dimensiones y aviso de las dimensiones recomendadas.
 */
const limpiarInfoDimensiones = () => {
  elementosImagen.dimensionesMsg.textContent = "";
  elementosImagen.dimensionesMsg.classList.add("hidden");
  elementosImagen.avisoMsg.textContent = "";
  elementosImagen.avisoMsg.classList.add("hidden");
};

const evaluarDimensionesImagen = (ancho, alto) => {
  elementosImagen.dimensionesMsg.textContent = `Dimensiones: ${ancho} × ${alto} px`;
  elementosImagen.dimensionesMsg.classList.remove("hidden");

  const proporcionActual = ancho / alto;
  const diferenciaProporcion = Math.abs(
    proporcionActual - PROPORCION_RECOMENDADA,
  );
  const esMasPequena = ancho < ANCHO_RECOMENDADO || alto < ALTO_RECOMENDADO;
  const proporcionDistinta = diferenciaProporcion > 0.25;

  if (esMasPequena || proporcionDistinta) {
    elementosImagen.avisoMsg.textContent =
      "Aviso: se recomienda una imagen de 1200 × 630 px (proporción ~1.91:1) para evitar recortes o pérdida de nitidez en redes sociales.";
    elementosImagen.avisoMsg.classList.remove("hidden");
  } else {
    elementosImagen.avisoMsg.textContent = "";
    elementosImagen.avisoMsg.classList.add("hidden");
  }
};

const comprobarDimensionesImagen = (dataUrl) => {
  const imagenTemporal = new Image();

  imagenTemporal.addEventListener("load", () => {
    evaluarDimensionesImagen(
      imagenTemporal.naturalWidth,
      imagenTemporal.naturalHeight,
    );
  });

  imagenTemporal.src = dataUrl;
};

// Escapa caracteres especiales para que no rompan los atributos HTML content="..."
const escaparAtributoHtml = (texto = "") =>
  texto
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

// Extrae el dominio de una URL de forma segura
const obtenerDominioLimpio = (urlTexto = "") => {
  const valor = urlTexto.trim();
  if (!valor) return "ejemplo.com";

  try {
    const conProtocolo = /^https?:\/\//i.test(valor)
      ? valor
      : `https://${valor}`;
    return (
      new URL(conProtocolo).hostname.replace(/^www\./i, "") || "ejemplo.com"
    );
  } catch {
    return "ejemplo.com";
  }
};

// Genera las etiquetas Open Graph y Twitter con template literals
const generarEtiquetasMeta = ({
  title,
  description,
  url,
  siteName,
  type,
  tieneImagen,
}) => {
  const urlMetaImagen = tieneImagen ? "https://tusitio.com/imagen-og.jpg" : "";
  const lineas = [
    `<meta property="og:type" content="${escaparAtributoHtml(type || "website")}" />`,
    `<meta property="og:title" content="${escaparAtributoHtml(title)}" />`,
    `<meta property="og:description" content="${escaparAtributoHtml(description)}" />`,
    `<meta property="og:url" content="${escaparAtributoHtml(url)}" />`,
  ];

  if (siteName.trim()) {
    lineas.push(
      `<meta property="og:site_name" content="${escaparAtributoHtml(siteName.trim())}" />`,
    );
  }

  if (urlMetaImagen) {
    lineas.push(
      `<meta property="og:image" content="${escaparAtributoHtml(urlMetaImagen)}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:image" content="${escaparAtributoHtml(urlMetaImagen)}" />`,
    );
  } else {
    lineas.push(`<meta name="twitter:card" content="summary" />`);
  }

  lineas.push(
    `<meta name="twitter:title" content="${escaparAtributoHtml(title)}" />`,
    `<meta name="twitter:description" content="${escaparAtributoHtml(description)}" />`,
  );

  return lineas.join("\n");
};

// Actualiza las 3 tarjetas sociales y el bloque de código HTML en tiempo real
const actualizarVistaYCodigo = () => {
  const title = elementosMeta.title.value.trim();
  const description = elementosMeta.description.value.trim();
  const url = elementosMeta.url.value.trim();
  const siteName = elementosMeta.siteName.value.trim();
  const type = elementosMeta.type.value;
  const dominio = obtenerDominioLimpio(url);

  const tituloVisible = title || "Título de tu página o artículo";
  const descripcionVisible =
    description ||
    "Aquí aparecerá la descripción que se mostrará al compartir el enlace.";
  const dominioVisible = siteName || dominio;

  elementosMeta.tarjetas.forEach((tarjeta) => {
    const imgEl = tarjeta.querySelector(".tarjeta-img");
    const placeholderEl = tarjeta.querySelector(".tarjeta-media-placeholder");
    const tituloEl = tarjeta.querySelector(".tarjeta-titulo");
    const descEl = tarjeta.querySelector(".tarjeta-descripcion");
    const dominioEl = tarjeta.querySelector(".tarjeta-dominio");

    if (tituloEl) tituloEl.textContent = tituloVisible;
    if (descEl) descEl.textContent = descripcionVisible;
    if (dominioEl) dominioEl.textContent = dominioVisible;

    if (imgEl && placeholderEl) {
      if (imagenActualDataUrl) {
        imgEl.src = imagenActualDataUrl;
        imgEl.alt = tituloVisible;
        imgEl.classList.remove("hidden");
        placeholderEl.classList.add("hidden");
      } else {
        imgEl.removeAttribute("src");
        imgEl.classList.add("hidden");
        placeholderEl.classList.remove("hidden");
      }
    }
  });

  actualizarContadorTexto(
    elementosMeta.contadorTitle,
    elementosMeta.title.value,
    LIMITE_TITULO_OG,
  );
  actualizarContadorTexto(
    elementosMeta.contadorDescription,
    elementosMeta.description.value,
    LIMITE_DESCRIPCION_OG,
  );

  elementosMeta.codigoMeta.textContent = generarEtiquetasMeta({
    title,
    description,
    url,
    siteName,
    type,
    tieneImagen: Boolean(imagenActualDataUrl),
  });
};

// Función del botón Limpiar formulario
const restablecerTodo = () => {
  // Limpiar errores, vista previa de imagen y dimensiones
  limpiarErrorImagen();
  elementosImagen.imgPreview.removeAttribute("src");
  elementosImagen.imgPreview.classList.add("hidden");
  elementosImagen.placeholder.classList.remove("hidden");
  limpiarInfoDimensiones();

  // Reiniciar estado de imagen y aviso de copiado
  imagenActualDataUrl = "";
  clearTimeout(temporizadorCopia);
  elementosMeta.estadoCopia.textContent = "";
  elementosMeta.estadoCopia.classList.add("hidden");

  // Regenerar tarjetas sociales, código <meta> y contadores con los valores vacíos
  actualizarVistaYCodigo();
};

// Añadiendo manejadores de evento para la actualización en tiempo real.
elementosMeta.form.addEventListener("input", actualizarVistaYCodigo);
elementosMeta.form.addEventListener("change", actualizarVistaYCodigo);
elementosMeta.form.addEventListener("reset", () => {
  setTimeout(restablecerTodo, 0);
});

// Añade manejador para controlar todo lo relacionado con el archivo de imagen.
elementosImagen.inputImagen.addEventListener("change", manejarCambioImagen);

// Registrando manejadora para el botón de copiar.
elementosMeta.btnCopiar.addEventListener("click", async () => {
  const textoCodigo = elementosMeta.codigoMeta.textContent || "";
  const ok = await copiarTextoAlPortapapeles(textoCodigo);

  if (ok) {
    mostrarEstadoCopia("Etiquetas copiadas al portapapeles.");
  } else {
    mostrarEstadoCopia(
      "No se pudo copiar automáticamente. Selecciona y copia el código manualmente.",
    );
  }
});

actualizarVistaYCodigo();
