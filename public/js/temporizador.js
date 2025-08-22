(function (global) {
  const TIEMPO_TOTAL = 120;      // segundos totales (2 minutos)
  const HITO_OCULTAR = 15;       // ejemplo: evento especial a los 15s
  const HITO_MOSTRAR = 90;       // ejemplo: evento especial a los 90s
  const STORAGE_KEY = 'horaObjetivo';

  let intervalo = null;

  function iniciarTemporizador() {
    // Evitar intervalos duplicados
    if (intervalo) {
      clearInterval(intervalo);
      intervalo = null;
    }

    // Nueva hora objetivo (ahora + 120s)
    const horaObjetivo = Date.now() + TIEMPO_TOTAL * 1000;
    localStorage.setItem(STORAGE_KEY, horaObjetivo);

    function actualizar() {
      const ahora = Date.now();
      const segundosRestantes = Math.max(0, Math.ceil((horaObjetivo - ahora) / 1000));

      // Emitir tick para que otros scripts actualicen UI
      global.dispatchEvent(new CustomEvent('tick-temporizador', {
        detail: { segundosRestantes }
      }));

      // Lanzar eventos especiales
      if (segundosRestantes === HITO_MOSTRAR) global.dispatchEvent(new Event('hito-90s'));
      if (segundosRestantes === HITO_OCULTAR) global.dispatchEvent(new Event('hito-15s'));

      // Si llega a cero → fin del temporizador
      if (segundosRestantes <= 0) {
        clearInterval(intervalo);
        intervalo = null;
        localStorage.removeItem(STORAGE_KEY);
        global.dispatchEvent(new Event('hito-0s'));
      }
    }

    // Ejecutar de inmediato la primera vez
    actualizar();

    // Actualizar cada segundo
    intervalo = setInterval(actualizar, 1000);
  }

  // Si otra pestaña cambia la hora objetivo → sincronizar
  window.addEventListener('storage', e => {
    if (e.key === STORAGE_KEY && e.newValue) {
      clearInterval(intervalo);
      intervalo = null;
      sincronizarConHora(Number(e.newValue));
    }
  });

  // Iniciar con una hora objetivo existente (ej. otra pestaña ya corriendo)
  function sincronizarConHora(horaObjetivo) {
    if (intervalo) {
      clearInterval(intervalo);
      intervalo = null;
    }

    function actualizar() {
      const ahora = Date.now();
      const segundosRestantes = Math.max(0, Math.ceil((horaObjetivo - ahora) / 1000));

      global.dispatchEvent(new CustomEvent('tick-temporizador', {
        detail: { segundosRestantes }
      }));

      if (segundosRestantes <= 0) {
        clearInterval(intervalo);
        intervalo = null;
        localStorage.removeItem(STORAGE_KEY);
        global.dispatchEvent(new Event('hito-0s'));
      }
    }

    actualizar();
    intervalo = setInterval(actualizar, 1000);
  }

  // Al cargar la página: si ya hay un temporizador en otra pestaña → seguirlo
  const horaGuardada = localStorage.getItem(STORAGE_KEY);
  if (horaGuardada) {
    sincronizarConHora(Number(horaGuardada));
  }

  // Exponer API global
  global.TemporizadorCompartido = { iniciarTemporizador };
})(window);
