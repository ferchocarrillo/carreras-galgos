const channelVideo = new BroadcastChannel('sync-video-channel');
let videoSyncIgnoreNext = false;

function broadcastVideoEvent(action, payload = {}) {
  channelVideo.postMessage({ action, ...payload });
}

document.addEventListener('DOMContentLoaded', () => {
  const videoPlayer = document.getElementById('video-player');
  const videoContainer = document.getElementById('video-container');
  const esBanca = document.body.getAttribute('data-vista') === 'banca';

  channelVideo.onmessage = ({ data }) => {
    const { action, time, path } = data;

    if (action === 'play' && path) {
      if (videoSyncIgnoreNext) {
        // Omite la reacción si acabas de disparar tú mismo
        videoSyncIgnoreNext = false;
        return;
      }
      let cleanPath = path.trim();
      if (!cleanPath.startsWith('/videos/')) {
        cleanPath = `/videos/${cleanPath}`;
      }

      videoPlayer.pause();
      videoPlayer.removeAttribute('src');
      videoPlayer.load();

      videoPlayer.src = cleanPath;
      videoPlayer.currentTime = time ?? 0;
      videoPlayer.muted = true;
      videoPlayer.play()
        .catch(err => console.error('Error al reproducir (canal broadcast):', err));

      videoContainer.style.display = 'flex';
      videoContainer.classList.add('fullscreen-video-container');
    }
    else if (action === 'pause') {
      videoPlayer.pause();
    }
    else if (action === 'seek' && typeof time === 'number') {
      videoPlayer.currentTime = time;
    }
    else if (action === 'reset') {
      videoPlayer.pause();
      videoPlayer.src = '';
      videoContainer.classList.remove('fullscreen-video-container');
      videoContainer.style.display = 'none';
    }
  };
});

function sincronizarVideo(src) {
  const videoPlayer = document.getElementById('video-player');
  if (!videoPlayer) return;

  let cleanPath = src.trim();
  if (!cleanPath.startsWith('/videos/')) {
    cleanPath = `/videos/${cleanPath}`;
  }

  // Marca para ignorar el siguiente evento broadcast recibido (el propio)
  videoSyncIgnoreNext = true;

  videoPlayer.pause();
  videoPlayer.removeAttribute('src');
  videoPlayer.load();
  videoPlayer.src = cleanPath;
  videoPlayer.currentTime = 0;
  videoPlayer.muted = true;

  videoPlayer.play()
    .catch(err => {
      if (err.name === 'AbortError') {
        
      } else {
        console.error("Error reproduciendo video (sincronizarVideo):", err);
      }
    });

  // Difunde el evento a otras pestañas
  broadcastVideoEvent('play', { path: cleanPath, time: 0 });
}
window.sincronizarVideo = sincronizarVideo;

function mostrarVideoCarrera() {
  const carrera = window.carreraEnCurso;
  const videoPlayer = document.getElementById('video-player'); 
  const videoContainer = document.getElementById('video-container');

  if (!carrera || !carrera.video_path || !videoPlayer) {
    console.error("No hay video para esta carrera o el reproductor no está disponible.");
    return;
  }

  sincronizarVideo(carrera.video_path);

  document.getElementById('competidores-container').style.display = 'none';
  videoContainer.classList.add('fullscreen-video-container');
  videoContainer.style.display = 'flex';

  const circuito = document.querySelector('.circuito-container');
  const vehiculo = document.querySelector('.vehiculo');
  if (circuito) circuito.style.opacity = 1;
  if (vehiculo) vehiculo.style.opacity = 1;
  window.tiempoInicio = performance.now();
  if (typeof animarVehiculo === 'function') {
    requestAnimationFrame(animarVehiculo);
  }
  setTimeout(() => {
    if (circuito) circuito.style.opacity = 0;
    if (vehiculo) vehiculo.style.opacity = 0;
  }, 2500);

  // Para evitar añadir múltiples veces el listener, lo removemos primero
  videoPlayer.removeEventListener('ended', onVideoEnded);
  videoPlayer.addEventListener('ended', onVideoEnded);

  function onVideoEnded() {
    videoContainer.classList.remove('fullscreen-video-container');
    videoContainer.style.display = 'none';

    if (typeof mostrarGanadores === 'function') {
      mostrarGanadores();
    }

    if (window.TemporizadorCompartido) {
      console.log("Reiniciando temporizador...");
      window.TemporizadorCompartido.iniciarTemporizador();
    } else {
      console.warn("TemporizadorCompartido no está definido");
    }
  }

  videoPlayer.addEventListener('click', function () {
    if (document.fullscreenElement) {
      document.exitFullscreen();
      this.style.maxWidth = '640px';
    } else {
      if (this.requestFullscreen) this.requestFullscreen();
      this.style.maxWidth = 'none';
    }
  });

  videoPlayer.addEventListener('error', () => {
    console.error('Error al cargar el video. Código: ',
      videoPlayer.error && videoPlayer.error.code
    );
  });

  window.mostrarVideoCarrera = mostrarVideoCarrera;
}
