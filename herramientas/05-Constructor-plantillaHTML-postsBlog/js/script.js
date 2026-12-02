const CLAVE_STORAGE = "aspasia_constructor_post_v1";

// Estado central de la aplicación
let bloques = [];
let incluirIndice = true;

// Referencias del DOM
const listaBloquesEl = document.getElementById("lista-bloques");
const panelValidacionEl = document.getElementById("panel-validacion");
const vistaPreviaEl = document.getElementById("vista-previa-post");
const codigoHtmlEl = document.getElementById("codigo-html-generado");
const estadoCopiaEl = document.getElementById("estado-copia");
const toggleIndiceEl = document.getElementById("toggle-indice");
const btnLimpiarBorradorEl = document.getElementById("btn-limpiar-borrador");
const btnCopiarHtmlEl = document.getElementById("btn-copiar-html");
const botonesBloque = document.querySelectorAll("[data-tipo-bloque]");
const barraBloquesEl = document.querySelector(".barra-bloques");

let ultimoIdEnfocar = null;
let ultimoBloqueIdSubir = null;

// Utilidades de escapado para texto y atributos HTML
function escaparHTML(texto = "") {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escaparAtributo(valor = "") {
  return escaparHTML(valor);
}

// Genera un idSeccion limpio (minúsculas, sin acentos, separado por guiones)
function generarIdSeccion(texto = "") {
  const limpio = String(texto)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

  return limpio || "seccion";
}

function crearBloqueInicialH1() {
  return {
    id: `bloque-${Date.now()}`,
    tipo: "h1",
    texto: "",
  };
}

function crearPlantillaPorTipo(tipo) {
  const id = `bloque-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  switch (tipo) {
    case "h2":
      return { id, tipo: "h2", texto: "" };
    case "h3":
      return { id, tipo: "h3", texto: "" };
    case "parrafo":
      return { id, tipo: "parrafo", texto: "" };
    case "lista":
      return { id, tipo: "lista", items: [""] };
    case "imagen":
      return { id, tipo: "imagen", src: "", alt: "", pie: "" };
    case "cta":
      return {
        id,
        tipo: "cta",
        texto: "",
        url: "",
        etiquetaBoton: "",
      };
    default:
      return { id, tipo: "parrafo", texto: "" };
  }
}

// Persistencia en localStorage
function guardarEnLocalStorage() {
  try {
    const payload = JSON.stringify({
      bloques,
      incluirIndice,
    });
    localStorage.setItem(CLAVE_STORAGE, payload);
  } catch (error) {
    console.error("No se pudo guardar el borrador en localStorage:", error);
  }
}

function cargarDesdeLocalStorage() {
  try {
    const raw = localStorage.getItem(CLAVE_STORAGE);
    if (!raw) return false;

    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.bloques)) {
      bloques = parsed.bloques;
    }
    if (typeof parsed.incluirIndice === "boolean") {
      incluirIndice = parsed.incluirIndice;
    }
    return true;
  } catch (error) {
    console.error("No se pudo leer el borrador de localStorage:", error);
    return false;
  }
}

// Construcción del índice a partir de los bloques H2, si el usuario lo selecciona
function construirIndiceHTML(listaBloques) {
  const contadorIds = {};
  const entradasIndice = [];

  listaBloques.forEach((bloque) => {
    if (bloque.tipo === "h2") {
      const baseId = generarIdSeccion(bloque.texto);
      contadorIds[baseId] = (contadorIds[baseId] || 0) + 1;
      const idSeccion =
        contadorIds[baseId] === 1 ? baseId : `${baseId}-${contadorIds[baseId]}`;

      bloque.idSeccionCalculado = idSeccion;
      entradasIndice.push({
        texto: bloque.texto || "Sección sin título",
        idSeccion,
      });
    }
  });

  if (entradasIndice.length === 0) return "";

  const itemsHTML = entradasIndice
    .map(
      (item) =>
        `    <li><a href="#${escaparAtributo(item.idSeccion)}">${escaparHTML(item.texto)}</a></li>`,
    )
    .join("\n");

  return [
    '<nav aria-label="Índice del artículo">',
    "  <h2>Índice de contenidos</h2>",
    "  <ul>",
    itemsHTML,
    "  </ul>",
    "</nav>",
  ].join("\n");
}

// Generación del HTML final del post
function generarHTMLPost(listaBloques, conIndice) {
  const indiceHTML = conIndice ? construirIndiceHTML(listaBloques) : "";

  const cuerpoHTML = listaBloques
    .map((bloque) => {
      switch (bloque.tipo) {
        case "h1":
          return `<h1>${escaparHTML(bloque.texto)}</h1>`;
        case "h2": {
          const idSeccion =
            bloque.idSeccionCalculado || generarIdSeccion(bloque.texto);
          return `<h2 id="${escaparAtributo(idSeccion)}">${escaparHTML(bloque.texto)}</h2>`;
        }
        case "h3":
          return `<h3>${escaparHTML(bloque.texto)}</h3>`;
        case "parrafo":
          return `<p>${escaparHTML(bloque.texto)}</p>`;
        case "lista": {
          const items = Array.isArray(bloque.items) ? bloque.items : [];
          const lis = items
            .map((item) => `  <li>${escaparHTML(item)}</li>`)
            .join("\n");
          return `<ul>\n${lis}\n</ul>`;
        }
        case "imagen": {
          const figuraPartes = [
            `<figure>`,
            `  <img src="${escaparAtributo(bloque.src)}" alt="${escaparAtributo(bloque.alt)}">`,
          ];
          if (bloque.pie && bloque.pie.trim() !== "") {
            figuraPartes.push(
              `  <figcaption>${escaparHTML(bloque.pie)}</figcaption>`,
            );
          }
          figuraPartes.push(`</figure>`);
          return figuraPartes.join("\n");
        }
        case "cta": {
          const ctaPartes = [`<aside class="cta-curso">`];
          if (bloque.texto && bloque.texto.trim() !== "") {
            ctaPartes.push(`  <p>${escaparHTML(bloque.texto)}</p>`);
          }
          ctaPartes.push(
            `  <a href="${escaparAtributo(bloque.url)}">${escaparHTML(bloque.etiquetaBoton || "Ver curso")}</a>`,
          );
          ctaPartes.push(`</aside>`);
          return ctaPartes.join("\n");
        }
        default:
          return "";
      }
    })
    .filter(Boolean)
    .join("\n");

  const contenidoCompleto = [indiceHTML, cuerpoHTML].filter(Boolean).join("\n");
  return `<article class="post-blog">\n${contenidoCompleto}\n</article>`;
}

// Función para mostrar el lugar que probablemente ocupe una imagen si se añade.
function marcarMarcadoresImagenEnVistaPrevia() {
  if (!vistaPreviaEl) return;

  const figuras = vistaPreviaEl.querySelectorAll("figure");
  figuras.forEach((figura) => {
    const img = figura.querySelector("img");
    if (!img) return;

    const activarMarcador = () => {
      figura.classList.add("imagen-sin-src");
      if (!figura.querySelector(".marcador-imagen-preview")) {
        const aviso = document.createElement("div");
        aviso.className = "marcador-imagen-preview";
        const altTexto = img.getAttribute("alt")?.trim();
        aviso.textContent = altTexto
          ? `Ubicación de imagen · Alt: "${altTexto}"`
          : "Ubicación de imagen (añade una URL en src)";
        img.insertAdjacentElement("afterend", aviso);
      }
    };

    const srcVacio =
      !img.getAttribute("src") || !img.getAttribute("src").trim();
    if (srcVacio) {
      activarMarcador();
    } else {
      img.addEventListener("error", activarMarcador, { once: true });
    }
  });
}

// Renderizado de interfaz (patrón datos -> interfaz)
function renderizarVistaPrevia(htmlGenerado) {
  if (!vistaPreviaEl) return;
  vistaPreviaEl.innerHTML = htmlGenerado;
  marcarMarcadoresImagenEnVistaPrevia();
}

function renderizarCodigoHTML(htmlGenerado) {
  if (!codigoHtmlEl) return;
  codigoHtmlEl.textContent = htmlGenerado;
}

// Función para desplazar la vista al elemento añadido
function enfocarElementoPendiente() {
  if (!ultimoIdEnfocar) return;

  const objetivo = document.getElementById(ultimoIdEnfocar);
  ultimoIdEnfocar = null;

  if (!objetivo) return;

  objetivo.scrollIntoView({ behavior: "smooth", block: "center" });
  if (typeof objetivo.focus === "function") {
    objetivo.focus({ preventScroll: true });
  }
}

// Actualiza storage, índice, vista previa, código y validación sin destruir el campo activo
function sincronizarSalidaYPersistencia() {
  ocultarEstadoAviso();
  if (toggleIndiceEl) {
    toggleIndiceEl.checked = incluirIndice;
  }

  guardarEnLocalStorage();

  const htmlGenerado = generarHTMLPost(bloques, incluirIndice);
  renderizarVistaPrevia(htmlGenerado);
  renderizarCodigoHTML(htmlGenerado);

  const resultadoValidacion = validarEstructuraPost(bloques);
  actualizarEstadoValidacion(resultadoValidacion);
}

// Redibuja el editor de bloques y sincroniza el resto de la interfaz
function ejecutarAlCambiarEstado() {
  renderizarEditorBloques(bloques);
  sincronizarSalidaYPersistencia();
  enfocarElementoPendiente();
}

// Validación estructural del artículo antes de copiar el HTML
function validarEstructuraPost(listaBloques) {
  const errores = [];
  let totalH1 = 0;
  let haHabidoH2 = false;

  listaBloques.forEach((bloque, indice) => {
    if (bloque.tipo === "h1") {
      totalH1 += 1;
    }

    if (bloque.tipo === "h2") {
      haHabidoH2 = true;
    }

    if (bloque.tipo === "h3" && !haHabidoH2) {
      errores.push(
        `Bloque #${indice + 1} (H3): hay un encabezado H3 sin un H2 previo.`,
      );
    }

    if (bloque.tipo === "imagen") {
      const textoAlt = typeof bloque.alt === "string" ? bloque.alt.trim() : "";
      if (!textoAlt) {
        errores.push(
          `Bloque #${indice + 1} (Imagen): falta el texto alternativo (alt).`,
        );
      }
    }
  });

  if (totalH1 === 0) {
    errores.unshift("Falta un encabezado H1 principal en el artículo.");
  } else if (totalH1 > 1) {
    errores.unshift(
      `Se han encontrado ${totalH1} encabezados H1. Solo se permite uno.`,
    );
  }

  return {
    esValido: errores.length === 0,
    errores,
  };
}

// Actualiza el panel de validación y habilita o bloquea el botón Copiar HTML
function actualizarEstadoValidacion(resultadoValidacion) {
  if (btnCopiarHtmlEl) {
    btnCopiarHtmlEl.disabled = !resultadoValidacion.esValido;
    btnCopiarHtmlEl.setAttribute(
      "aria-disabled",
      String(!resultadoValidacion.esValido),
    );
  }

  if (!panelValidacionEl) return;

  if (resultadoValidacion.esValido) {
    panelValidacionEl.className = "panel-validacion valido";
    panelValidacionEl.innerHTML =
      '<p class="mensaje-valido">Estructura válida: listo para copiar y pegar en el CMS.</p>';
    return;
  }

  const itemsError = resultadoValidacion.errores
    .map((error) => `<li>${escaparHTML(error)}</li>`)
    .join("");

  panelValidacionEl.className = "panel-validacion con-errores";
  panelValidacionEl.innerHTML = [
    '<p class="mensaje-error">Corrige estos avisos antes de copiar el HTML:</p>',
    `<ul class="lista-errores">${itemsError}</ul>`,
  ].join("");
}

function mostrarEstadoCopia(mensaje, esError = false) {
  if (!estadoCopiaEl) return;
  estadoCopiaEl.textContent = mensaje;
  estadoCopiaEl.classList.remove("hidden");
  estadoCopiaEl.classList.toggle("aviso-error", esError);
  estadoCopiaEl.classList.toggle("aviso-exito", !esError);
}

// Intenta copiar el HTML generado solo si la estructura es válida
async function manejarClicCopiar() {
  const resultado = validarEstructuraPost(bloques);
  actualizarEstadoValidacion(resultado);

  if (!resultado.esValido) {
    mostrarEstadoCopia(
      "No se ha copiado el código porque hay errores de estructura.",
      true,
    );
    return;
  }

  const htmlGenerado = generarHTMLPost(bloques, incluirIndice);

  try {
    await navigator.clipboard.writeText(htmlGenerado);
    mostrarEstadoCopia("Código HTML copiado al portapapeles.");
  } catch (error) {
    console.error("Error al copiar al portapapeles:", error);
    mostrarEstadoCopia(
      "No se pudo copiar automáticamente. Selecciona el código manualmente.",
      true,
    );
  }
}

// Funciones para mover, eliminar, actualizar y añadir bloques o elementos de lista
function moverBloque(idBloque, direccion) {
  const indice = bloques.findIndex((b) => b.id === idBloque);
  if (indice === -1) return;

  if (direccion === "subir" && indice > 0) {
    const temp = bloques[indice];
    bloques[indice] = bloques[indice - 1];
    bloques[indice - 1] = temp;
    ejecutarAlCambiarEstado();
  } else if (direccion === "bajar" && indice < bloques.length - 1) {
    const temp = bloques[indice];
    bloques[indice] = bloques[indice + 1];
    bloques[indice + 1] = temp;
    ejecutarAlCambiarEstado();
  }
}

function eliminarBloque(idBloque) {
  //Blindaje para no eliminar un bloque h1
  const bloqueObjetivo = bloques.find((b) => b.id === idBloque);
  if (!bloqueObjetivo || bloqueObjetivo.tipo === "h1") {
    return;
  }
  if (ultimoBloqueIdSubir === idBloque) {
    ultimoBloqueIdSubir = null;
  }
  bloques = bloques.filter((b) => b.id !== idBloque);
  ejecutarAlCambiarEstado();
}

function actualizarCampoBloque(idBloque, campo, valor) {
  const bloque = bloques.find((b) => b.id === idBloque);
  if (!bloque) return;

  bloque[campo] = valor;
  sincronizarSalidaYPersistencia();
}

function actualizarItemLista(idBloque, indiceItem, valor) {
  const bloque = bloques.find((b) => b.id === idBloque);
  if (!bloque || !Array.isArray(bloque.items)) return;

  bloque.items[indiceItem] = valor;
  sincronizarSalidaYPersistencia();
}

function agregarItemLista(idBloque) {
  const bloque = bloques.find((b) => b.id === idBloque);
  if (!bloque) return;

  if (!Array.isArray(bloque.items)) {
    bloque.items = [];
  }
  bloque.items.push("");
  // obtiene el último bloque añadido.
  const nuevoIndice = bloque.items.length - 1;
  ultimoIdEnfocar = `lista-${bloque.id}-item-${nuevoIndice}`;
  ejecutarAlCambiarEstado();
}

function eliminarItemLista(idBloque, indiceItem) {
  const bloque = bloques.find((b) => b.id === idBloque);
  if (!bloque || !Array.isArray(bloque.items)) return;

  if (bloque.items.length <= 1) return;
  bloque.items.splice(indiceItem, 1);
  ejecutarAlCambiarEstado();
}

// Renderizado de campos por tipo de bloque
function renderizarCamposPorTipo(bloque) {
  switch (bloque.tipo) {
    case "h1":
    case "h2":
    case "h3": {
      const etiquetaNivel = bloque.tipo.toUpperCase();
      return `
        <div class="campo-bloque">
          <label for="texto-${escaparAtributo(bloque.id)}">Texto del encabezado ${escaparHTML(etiquetaNivel)}</label>
          <input
            type="text"
            id="texto-${escaparAtributo(bloque.id)}"
            data-campo="texto"
            value="${escaparAtributo(bloque.texto || "")}"
            placeholder="Escribe el título ${escaparHTML(etiquetaNivel)}..."
          />
        </div>
      `;
    }

    case "parrafo":
      return `
        <div class="campo-bloque">
          <label for="texto-${escaparAtributo(bloque.id)}">Contenido del párrafo</label>
          <textarea
            id="texto-${escaparAtributo(bloque.id)}"
            data-campo="texto"
            rows="3"
            placeholder="Redacta el párrafo del artículo..."
          >${escaparHTML(bloque.texto || "")}</textarea>
        </div>
      `;

    case "lista": {
      const items =
        Array.isArray(bloque.items) && bloque.items.length > 0
          ? bloque.items
          : [""];

      const filasItems = items
        .map(
          (item, idx) => `
          <div class="fila-item-lista">
            <input
              type="text"
              id="lista-${escaparAtributo(bloque.id)}-item-${idx}"
              aria-label="Elemento ${idx + 1} de la lista"
              data-accion-lista="editar"
              data-indice-item="${idx}"
              value="${escaparAtributo(item)}"
              placeholder="Elemento ${idx + 1}"
            />
            <button
              type="button"
              class="btn-mini btn-peligro"
              data-accion-lista="eliminar-item"
              data-indice-item="${idx}"
              ${items.length <= 1 ? "disabled" : ""}
              aria-label="Eliminar elemento ${idx + 1}"
            >
              Quitar
            </button>
          </div>
        `,
        )
        .join("");

      return `
        <div class="campo-bloque">
          <span class="etiqueta-grupo">Elementos de la lista</span>
          <div class="lista-items-editor">${filasItems}</div>
          <button
            type="button"
            class="btn-mini btn-secundario"
            data-accion-lista="agregar-item"
          >
            + Añadir elemento
          </button>
        </div>
      `;
    }

    case "imagen":
      return `
        <div class="campo-bloque">
          <label for="src-${escaparAtributo(bloque.id)}">URL o ruta de la imagen (src)</label>
          <input
            type="text"
            id="src-${escaparAtributo(bloque.id)}"
            data-campo="src"
            value="${escaparAtributo(bloque.src || "")}"
            placeholder="https://ejemplo.com/imagen.jpg"
          />
        </div>
        <div class="campo-bloque">
          <label for="alt-${escaparAtributo(bloque.id)}">Texto alternativo obligatorio (alt)</label>
          <input
            type="text"
            id="alt-${escaparAtributo(bloque.id)}"
            data-campo="alt"
            value="${escaparAtributo(bloque.alt || "")}"
            placeholder="Describe qué muestra la imagen"
          />
        </div>
        <div class="campo-bloque">
          <label for="pie-${escaparAtributo(bloque.id)}">Pie de foto opcional (figcaption)</label>
          <input
            type="text"
            id="pie-${escaparAtributo(bloque.id)}"
            data-campo="pie"
            value="${escaparAtributo(bloque.pie || "")}"
            placeholder="Pie de imagen opcional"
          />
        </div>
      `;

    case "cta":
      return `
        <div class="campo-bloque">
          <label for="texto-${escaparAtributo(bloque.id)}">Mensaje de llamada a la acción</label>
          <input
            type="text"
            id="texto-${escaparAtributo(bloque.id)}"
            data-campo="texto"
            value="${escaparAtributo(bloque.texto || "")}"
            placeholder="Ej. Apúntate al curso completo de Marketing Digital"
          />
        </div>
        <div class="campo-bloque">
          <label for="url-${escaparAtributo(bloque.id)}">URL del curso o destino</label>
          <input
            type="url"
            id="url-${escaparAtributo(bloque.id)}"
            data-campo="url"
            value="${escaparAtributo(bloque.url || "")}"
            placeholder="https://grupoaspasia.com/curso"
          />
        </div>
        <div class="campo-bloque">
          <label for="etiqueta-${escaparAtributo(bloque.id)}">Texto del enlace / botón</label>
          <input
            type="text"
            id="etiqueta-${escaparAtributo(bloque.id)}"
            data-campo="etiquetaBoton"
            value="${escaparAtributo(bloque.etiquetaBoton || "")}"
            placeholder="Ver curso"
          />
        </div>
      `;

    default:
      return "";
  }
}

function renderizarEditorBloques(listaBloques) {
  if (!listaBloquesEl) return;

  if (listaBloques.length === 0) {
    listaBloquesEl.innerHTML =
      '<p class="estado-vacio">No hay bloques todavía. Añade uno con los botones superiores.</p>';
    return;
  }

  listaBloquesEl.innerHTML = listaBloques
    .map((bloque, index) => {
      const esPrimero = index === 0;
      const esUltimo = index === listaBloques.length - 1;
      const esH1 = bloque.tipo === "h1";
      const mostrarBotonSubir = bloque.id === ultimoBloqueIdSubir;

      const botonSubirHTML = mostrarBotonSubir
        ? `
        <div class="accion-subir-bloque">
          <button
            type="button"
            class="btn-subir-bloque"
            data-accion-subir-bloques="true"
          >
            <span aria-hidden="true">↑</span>
            <span>Subir a añadir bloques</span>
          </button>
        </div>
      `
        : "";

      return `
        <article class="bloque-item" data-id-bloque="${escaparAtributo(bloque.id)}">
          <div class="bloque-cabecera">
            <span class="bloque-tipo">${escaparHTML(bloque.tipo.toUpperCase())}</span>
            <span class="bloque-orden">#${index + 1}</span>
            <div class="bloque-acciones" role="group" aria-label="Acciones del bloque ${index + 1}">
              <button
                type="button"
                class="btn-mini"
                data-accion-bloque="subir"
                ${esPrimero ? "disabled" : ""}
                aria-label="Subir bloque ${index + 1}"
              >
                Subir
              </button>
              <button
                type="button"
                class="btn-mini"
                data-accion-bloque="bajar"
                ${esUltimo ? "disabled" : ""}
                aria-label="Bajar bloque ${index + 1}"
              >
                Bajar
              </button>
              <button
                type="button"
                class="btn-mini btn-peligro"
                data-accion-bloque="eliminar"
                ${esH1 ? "disabled" : ""}
                aria-label="Eliminar bloque ${index + 1}"
              >
                Eliminar
              </button>
            </div>
          </div>
          <div class="bloque-cuerpo">
            ${renderizarCamposPorTipo(bloque)}
          </div>
        </article>
        ${botonSubirHTML}
      `;
    })
    .join("");
}

function ocultarEstadoAviso() {
  if (!estadoCopiaEl) return;
  estadoCopiaEl.textContent = "";
  estadoCopiaEl.classList.add("hidden");
  estadoCopiaEl.classList.remove("aviso-error", "aviso-exito");
}

function conectarBotonSubirABloques() {
  if (!listaBloquesEl || !barraBloquesEl) return;

  listaBloquesEl.addEventListener("click", (evento) => {
    const botonSubir = evento.target.closest(
      '[data-accion-subir-bloques="true"]',
    );
    if (!botonSubir) return;

    barraBloquesEl.scrollIntoView({ behavior: "smooth", block: "center" });
    const primerBoton = barraBloquesEl.querySelector("[data-tipo-bloque]");
    if (primerBoton) {
      primerBoton.focus({ preventScroll: true });
    }
  });
}

// Delegación de eventos para editar, reordenar y eliminar bloques
function conectarEventosEditorBloques() {
  if (!listaBloquesEl) return;

  listaBloquesEl.addEventListener("input", (evento) => {
    const objetivo = evento.target;
    const bloqueEl = objetivo.closest("[data-id-bloque]");
    if (!bloqueEl) return;

    const idBloque = bloqueEl.dataset.idBloque;

    if (objetivo.dataset.campo) {
      actualizarCampoBloque(idBloque, objetivo.dataset.campo, objetivo.value);
      return;
    }

    if (objetivo.dataset.accionLista === "editar") {
      const indiceItem = Number(objetivo.dataset.indiceItem);
      actualizarItemLista(idBloque, indiceItem, objetivo.value);
    }
  });

  listaBloquesEl.addEventListener("click", (evento) => {
    const boton = evento.target.closest("button");
    if (!boton) return;

    const bloqueEl = boton.closest("[data-id-bloque]");
    if (!bloqueEl) return;

    const idBloque = bloqueEl.dataset.idBloque;

    if (boton.dataset.accionBloque === "subir") {
      moverBloque(idBloque, "subir");
      return;
    }

    if (boton.dataset.accionBloque === "bajar") {
      moverBloque(idBloque, "bajar");
      return;
    }

    if (boton.dataset.accionBloque === "eliminar") {
      eliminarBloque(idBloque);
      return;
    }

    if (boton.dataset.accionLista === "agregar-item") {
      agregarItemLista(idBloque);
      return;
    }

    if (boton.dataset.accionLista === "eliminar-item") {
      const indiceItem = Number(boton.dataset.indiceItem);
      eliminarItemLista(idBloque, indiceItem);
    }
  });
}

// Conexión de eventos base
function conectarEventos() {
  botonesBloque.forEach((boton) => {
    boton.addEventListener("click", () => {
      const tipo = boton.dataset.tipoBloque;
      const nuevoBloque = crearPlantillaPorTipo(tipo);
      bloques.push(nuevoBloque);
      ultimoBloqueIdSubir = nuevoBloque.id;

      if (tipo === "imagen") {
        ultimoIdEnfocar = `src-${nuevoBloque.id}`;
      } else if (tipo === "lista") {
        ultimoIdEnfocar = `lista-${nuevoBloque.id}-item-0`;
      } else {
        ultimoIdEnfocar = `texto-${nuevoBloque.id}`;
      }
      ejecutarAlCambiarEstado();
    });
  });

  conectarBotonSubirABloques();

  if (toggleIndiceEl) {
    toggleIndiceEl.addEventListener("change", () => {
      incluirIndice = toggleIndiceEl.checked;
      sincronizarSalidaYPersistencia();
    });
  }

  // --- AQUÍ SE ACTUALIZA btnLimpiarBorradorEl ---
  if (btnLimpiarBorradorEl) {
    btnLimpiarBorradorEl.addEventListener("click", () => {
      bloques = [crearBloqueInicialH1()];
      incluirIndice = true;
      localStorage.removeItem(CLAVE_STORAGE);
      ultimoBloqueIdSubir = null;
      ejecutarAlCambiarEstado();
      mostrarEstadoCopia("Borrador eliminado y editor reiniciado.");
    });
  }

  if (btnCopiarHtmlEl) {
    btnCopiarHtmlEl.addEventListener("click", manejarClicCopiar);
  }

  conectarEventosEditorBloques();
}

function inicializarApp() {
  cargarDesdeLocalStorage();
  if (bloques.length === 0) {
    bloques = [crearBloqueInicialH1()];
  }
  conectarEventos();
  ejecutarAlCambiarEstado();
}

document.addEventListener("DOMContentLoaded", inicializarApp);
