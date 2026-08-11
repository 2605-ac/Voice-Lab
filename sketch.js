let speechRec;

let transcripcion = "";
let ultimaFrase = "";


// =====================================================
// AUDIO
// =====================================================

let audioCtx;
let analyser;
let source;

let dataArray;
let freqArray;

let isAudioActive = false;


// =====================================================
// DATOS PARA LOS GRÁFICOS
// =====================================================

let historialVolumen = [];
let historialFrecuencia = [];
let historialDesnivel = [];

const MAX_DATOS = 180;


// =====================================================
// ESTADO
// =====================================================

let escuchando = false;


// =====================================================
// SETUP
// =====================================================

function setup() {

  createCanvas(1100, 750);

  textFont("Arial");

  // Inicializar historial

  for (let i = 0; i < MAX_DATOS; i++) {

    historialVolumen.push(0);
    historialFrecuencia.push(0);
    historialDesnivel.push(0);

  }

  // Reconocimiento de voz

  configurarReconocimiento();

}


// =====================================================
// RECONOCIMIENTO DE VOZ
// =====================================================

function configurarReconocimiento() {

  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;


  if (!SpeechRecognition) {

    transcripcion =
      "Tu navegador no soporta reconocimiento de voz.";

    return;

  }


  speechRec = new SpeechRecognition();

  speechRec.continuous = true;

  speechRec.interimResults = true;

  speechRec.lang = "es-ES";


  speechRec.onresult = function(event) {

    let textoActual = "";

    for (
      let i = event.resultIndex;
      i < event.results.length;
      i++
    ) {

      textoActual +=
        event.results[i][0].transcript;

    }

    transcripcion =
      textoActual;

  };


  speechRec.onend = function() {

    if (escuchando) {

      try {

        speechRec.start();

      } catch (e) {

        console.log(e);

      }

    }

  };


  speechRec.onerror = function(event) {

    console.log(
      "Speech recognition:",
      event.error
    );

  };

}


// =====================================================
// INICIAR AUDIO
// =====================================================

async function iniciarAudio() {

  try {

    const stream =
      await navigator.mediaDevices.getUserMedia({
        audio: true
      });


    audioCtx =
      new (
        window.AudioContext ||
        window.webkitAudioContext
      )();


    source =
      audioCtx.createMediaStreamSource(
        stream
      );


    analyser =
      audioCtx.createAnalyser();


    // IMPORTANTE:
    // Debe ser un número válido entre
    // 32 y 32768.

    analyser.fftSize = 1024;


    analyser.smoothingTimeConstant = 0.8;


    source.connect(analyser);


    dataArray =
      new Uint8Array(
        analyser.fftSize
      );


    freqArray =
      new Uint8Array(
        analyser.frequencyBinCount
      );


    isAudioActive = true;


    console.log(
      "Micrófono activado"
    );


  } catch (error) {

    console.error(
      "Error al acceder al micrófono:",
      error
    );

    transcripcion =
      "No se pudo acceder al micrófono.";

  }

}


// =====================================================
// DRAW
// =====================================================

function draw() {

  background(15, 18, 25);


  let nivel = 0;


  if (
    isAudioActive &&
    analyser
  ) {

    analyser.getByteFrequencyData(
      freqArray
    );


    analyser.getByteTimeDomainData(
      dataArray
    );


    // -----------------------------------------------
    // CALCULAR VOLUMEN RMS
    // -----------------------------------------------

    let suma = 0;

    for (
      let i = 0;
      i < dataArray.length;
      i++
    ) {

      let valor =
        (dataArray[i] - 128) / 128;

      suma +=
        valor * valor;

    }


    nivel =
      sqrt(
        suma /
        dataArray.length
      );


    // -----------------------------------------------
    // FRECUENCIA DOMINANTE
    // -----------------------------------------------

    let indiceMaximo = 0;

    let amplitudMaxima = 0;


    for (
      let i = 0;
      i < freqArray.length;
      i++
    ) {

      if (
        freqArray[i] >
        amplitudMaxima
      ) {

        amplitudMaxima =
          freqArray[i];

        indiceMaximo =
          i;

      }

    }


    let frecuenciaDominante =
      0;


    if (
      amplitudMaxima > 20
    ) {

      frecuenciaDominante =
        indiceMaximo *
        audioCtx.sampleRate /
        analyser.fftSize;

    }


    // -----------------------------------------------
    // DESNIVEL
    // -----------------------------------------------

    let volumenAnterior =
      historialVolumen[
        historialVolumen.length - 1
      ] || 0;


    let desnivel =
      nivel -
      volumenAnterior;


    // -----------------------------------------------
    // GUARDAR DATOS
    // -----------------------------------------------

    historialVolumen.push(
      nivel
    );

    historialFrecuencia.push(
      frecuenciaDominante
    );

    historialDesnivel.push(
      desnivel
    );


    // -----------------------------------------------
    // LIMITAR HISTORIAL
    // -----------------------------------------------

    if (
      historialVolumen.length >
      MAX_DATOS
    ) {

      historialVolumen.shift();

    }


    if (
      historialFrecuencia.length >
      MAX_DATOS
    ) {

      historialFrecuencia.shift();

    }


    if (
      historialDesnivel.length >
      MAX_DATOS
    ) {

      historialDesnivel.shift();

    }

  }


  // =================================================
  // INTERFAZ
  // =================================================

  dibujarTitulo();

  dibujarIndicadores(
    nivel
  );

  dibujarEspectro();

  dibujarVolumen();

  dibujarFrecuencia();

  dibujarDesniveles();

  dibujarTranscripcion();

  dibujarBoton();

}


// =====================================================
// TITULO
// =====================================================

function dibujarTitulo() {

  fill(255);

  noStroke();

  textAlign(
    LEFT,
    CENTER
  );

  textSize(28);

  text(
    "MONITOR DE VOZ",
    30,
    35
  );


  fill(140);

  textSize(13);

  text(
    "Análisis de volumen, frecuencia y transcripción",
    30,
    62
  );

}


// =====================================================
// INDICADORES
// =====================================================

function dibujarIndicadores(
  nivel
) {

  // Volumen

  panel(
    30,
    90,
    300,
    100
  );


  fill(140);

  textSize(13);

  text(
    "VOLUMEN",
    50,
    110
  );


  fill(255);

  textSize(30);

  text(
    nf(
      nivel * 100,
      1,
      1
    ) + "%",
    50,
    140
  );


  // Frecuencia

  panel(
    350,
    90,
    300,
    100
  );


  fill(140);

  textSize(13);

  text(
    "FRECUENCIA",
    370,
    110
  );


  fill(255);

  textSize(30);

  let freqActual =
    historialFrecuencia[
      historialFrecuencia.length - 1
    ] || 0;


  text(
    nf(
      freqActual,
      0,
      0
    ) + " Hz",
    370,
    140
  );


  // Estado

  panel(
    670,
    90,
    400,
    100
  );


  fill(140);

  textSize(13);

  text(
    "ESTADO DEL SISTEMA",
    690,
    110
  );


  if (isAudioActive) {

    fill(80, 220, 150);

    circle(
      700,
      150,
      14
    );


    fill(255);

    textSize(20);

    text(
      "MICRÓFONO ACTIVO",
      720,
      140
    );

  } else {

    fill(220, 80, 80);

    circle(
      700,
      150,
      14
    );


    fill(255);

    textSize(20);

    text(
      "MICRÓFONO DETENIDO",
      720,
      140
    );

  }

}


// =====================================================
// PANEL
// =====================================================

function panel(
  x,
  y,
  w,
  h
) {

  fill(28, 33, 42);

  noStroke();

  rect(
    x,
    y,
    w,
    h,
    10
  );

}


// =====================================================
// ESPECTRO
// =====================================================

function dibujarEspectro() {

  let x = 30;
  let y = 215;
  let w = 1040;
  let h = 120;


  panel(
    x,
    y,
    w,
    h
  );


  fill(140);

  textSize(13);

  text(
    "ESPECTRO DE FRECUENCIAS",
    x + 15,
    y + 15
  );


  if (!isAudioActive) {
    return;
  }


  noStroke();

  fill(
    0,
    200,
    255,
    180
  );


  let ancho =
    w /
    freqArray.length;


  for (
    let i = 0;
    i < freqArray.length;
    i++
  ) {

    let altura =
      map(
        freqArray[i],
        0,
        255,
        0,
        h - 35
      );


    rect(
      x + i * ancho,
      y + h - altura - 10,
      max(
        ancho - 1,
        1
      ),
      altura
    );

  }

}


// =====================================================
// VOLUMEN
// =====================================================

function dibujarVolumen() {

  let x = 30;
  let y = 355;
  let w = 520;
  let h = 150;


  panel(
    x,
    y,
    w,
    h
  );


  fill(140);

  textSize(13);

  text(
    "VOLUMEN EN EL TIEMPO",
    x + 15,
    y + 15
  );


  noFill();

  stroke(
    80,
    220,
    160
  );

  strokeWeight(2);


  beginShape();


  for (
    let i = 0;
    i < historialVolumen.length;
    i++
  ) {

    let px =
      map(
        i,
        0,
        MAX_DATOS - 1,
        x + 10,
        x + w - 10
      );


    let py =
      map(
        historialVolumen[i],
        0,
        0.5,
        y + h - 15,
        y + 35
      );


    py =
      constrain(
        py,
        y + 35,
        y + h - 15
      );


    vertex(
      px,
      py
    );

  }


  endShape();

}


// =====================================================
// FRECUENCIA
// =====================================================

function dibujarFrecuencia() {

  let x = 570;
  let y = 355;
  let w = 500;
  let h = 150;


  panel(
    x,
    y,
    w,
    h
  );


  fill(140);

  textSize(13);

  text(
    "FRECUENCIA DOMINANTE",
    x + 15,
    y + 15
  );


  noFill();

  stroke(
    100,
    170,
    240
  );

  strokeWeight(2);


  beginShape();


  for (
    let i = 0;
    i < historialFrecuencia.length;
    i++
  ) {

    let px =
      map(
        i,
        0,
        MAX_DATOS - 1,
        x + 10,
        x + w - 10
      );


    let py =
      map(
        historialFrecuencia[i],
        0,
        2000,
        y + h - 15,
        y + 35
      );


    py =
      constrain(
        py,
        y + 35,
        y + h - 15
      );


    vertex(
      px,
      py
    );

  }


  endShape();

}


// =====================================================
// DESNIVELES
// =====================================================

function dibujarDesniveles() {

  let x = 30;
  let y = 525;
  let w = 1040;
  let h = 80;


  panel(
    x,
    y,
    w,
    h
  );


  fill(140);

  textSize(13);

  text(
    "DESNIVELES DE INTENSIDAD",
    x + 15,
    y + 15
  );


  stroke(70);

  line(
    x + 10,
    y + h / 2,
    x + w - 10,
    y + h / 2
  );


  noStroke();


  for (
    let i = 0;
    i < historialDesnivel.length;
    i++
  ) {

    let px =
      map(
        i,
        0,
        MAX_DATOS - 1,
        x + 10,
        x + w - 10
      );


    let altura =
      constrain(
        historialDesnivel[i] * 2500,
        -25,
        25
      );


    if (
      altura >= 0
    ) {

      fill(
        80,
        220,
        160
      );

    } else {

      fill(
        220,
        90,
        90
      );

    }


    rect(
      px,
      y + h / 2,
      3,
      -altura
    );

  }

}


// =====================================================
// TRANSCRIPCIÓN
// =====================================================

function dibujarTranscripcion() {

  let x = 30;
  let y = 625;
  let w = 760;
  let h = 100;


  panel(
    x,
    y,
    w,
    h
  );


  fill(140);

  textSize(13);

  text(
    "TRANSCRIPCIÓN",
    x + 15,
    y + 15
  );


  fill(255);

  textSize(17);

  text(
    transcripcion ||
    "Presiona COMENZAR y habla...",
    x + 15,
    y + 40,
    w - 30,
    50
  );

}


// =====================================================
// BOTÓN
// =====================================================

function dibujarBoton() {

  let x = 820;
  let y = 640;
  let w = 250;
  let h = 60;


  if (escuchando) {

    fill(
      200,
      70,
      70
    );

  } else {

    fill(
      50,
      170,
      110
    );

  }


  rect(
    x,
    y,
    w,
    h,
    10
  );


  fill(255);

  textAlign(
    CENTER,
    CENTER
  );

  textSize(18);


  text(
    escuchando
      ? "DETENER"
      : "COMENZAR",
    x + w / 2,
    y + h / 2
  );

}


// =====================================================
// CLICK
// =====================================================

function mousePressed() {

  if (
    mouseX >= 820 &&
    mouseX <= 1070 &&
    mouseY >= 640 &&
    mouseY <= 700
  ) {

    if (!isAudioActive) {

      iniciarAudio();

    }


    if (!escuchando) {

      escuchando = true;

      if (speechRec) {

        try {

          speechRec.start();

        } catch (e) {

          console.log(e);

        }

      }

    } else {

      escuchando = false;

      if (speechRec) {

        speechRec.stop();

      }

    }

  }


  // Reactivar AudioContext

  if (
    audioCtx &&
    audioCtx.state === "suspended"
  ) {

    audioCtx.resume();

  }

}