const elementos = {
  inputImagen: document.querySelector('#og-image'),
  imgPreview: document.querySelector('#preview-imagen'),
  placeholder: document.querySelector('#preview-placeholder'),
  errorMsg: document.querySelector('#image-error'),
};

const esArchivoImagen = (archivo) =>
  Boolean(archivo) && archivo.type.startsWith('image/');

const mostrarErrorImagen = (mensaje) => {
  elementos.errorMsg.textContent = mensaje;
  elementos.errorMsg.classList.remove('hidden');
  elementos.imgPreview.removeAttribute('src');
  elementos.imgPreview.classList.add('hidden');
  elementos.placeholder.classList.remove('hidden');
};

const limpiarErrorImagen = () => {
  elementos.errorMsg.textContent = '';
  elementos.errorMsg.classList.add('hidden');
};

const renderizarVistaPrevia = (dataUrl) => {
  limpiarErrorImagen();
  elementos.imgPreview.src = dataUrl;
  elementos.imgPreview.classList.remove('hidden');
  elementos.placeholder.classList.add('hidden');
};

const leerImagenConFileReader = (archivo) => {
  const lector = new FileReader();

  lector.addEventListener('load', () => {
    if (typeof lector.result === 'string') {
      renderizarVistaPrevia(lector.result);
    }
  });

  lector.addEventListener('error', () => {
    mostrarErrorImagen('No se pudo leer el archivo seleccionado. Inténtalo de nuevo.');
  });

  lector.readAsDataURL(archivo);
};

const manejarCambioImagen = (evento) => {
  const archivo = evento.target.files?.[0];

  if (!archivo) {
    limpiarErrorImagen();
    elementos.imgPreview.removeAttribute('src');
    elementos.imgPreview.classList.add('hidden');
    elementos.placeholder.classList.remove('hidden');
    return;
  }

  if (!esArchivoImagen(archivo)) {
    mostrarErrorImagen('Por favor, selecciona un archivo de imagen válido.');
    return;
  }

  leerImagenConFileReader(archivo);
};

elementos.inputImagen.addEventListener('change', manejarCambioImagen);