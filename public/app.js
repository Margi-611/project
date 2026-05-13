const video = document.getElementById('video');
const statusEl = document.getElementById('status');
const labelEl = document.getElementById('label');
const newFaceForm = document.getElementById('new-face-form');
const nameInput = document.getElementById('nameInput');
const saveButton = document.getElementById('saveButton');

const MODEL_URL = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights';
const MATCH_THRESHOLD = 0.55;
let faceMatcher = null;
let pendingDescriptor = null;
let pendingImageData = null;
let lastRecognizedName = null;

async function loadModels() {
  statusEl.textContent = 'Loading face recognition models...';
  try {
    await faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL);
    await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
    await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
    statusEl.textContent = 'Models loaded. Starting camera...';cd your-project-folder
  } catch (error) {
    statusEl.textContent = 'Failed to load face recognition models.';
    console.error('Model load error:', error);
    throw error;
  }
}

async function startVideo() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
    video.srcObject = stream;
    await new Promise((resolve) => {
      video.onloadedmetadata = () => {
        video.play();
        resolve();
      };
    });
    statusEl.textContent = 'Camera is ready. Detecting faces...';
  } catch (error) {
    statusEl.textContent = 'Camera access denied or not available.';
    console.error('Video start error:', error);
  }
}

async function loadSavedFaces() {
  const response = await fetch('/api/faces');
  const faces = await response.json();
  if (!Array.isArray(faces) || faces.length === 0) {
    faceMatcher = null;
    return;
  }

  const labeledDescriptors = faces.map((face) => {
    return new faceapi.LabeledFaceDescriptors(face.name, [new Float32Array(face.descriptor)]);
  });
  faceMatcher = new faceapi.FaceMatcher(labeledDescriptors, MATCH_THRESHOLD);
}

function setLabel(text) {
  labelEl.textContent = text;
}

function showNewFaceForm(show) {
  newFaceForm.classList.toggle('hidden', !show);
  if (!show) {
    nameInput.value = '';
  }
}

function captureImage() {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}

async function registerFace() {
  const name = nameInput.value.trim();
  if (!name || !pendingDescriptor) {
    return;
  }

  const imageData = captureImage();
  const payload = {
    name,
    descriptor: Array.from(pendingDescriptor),
    imageData,
  };

  const response = await fetch('/api/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    statusEl.textContent = 'Failed to save face. Try again.';
    return;
  }

  statusEl.textContent = `Saved face as ${name}.`; 
  pendingDescriptor = null;
  pendingImageData = null;
  showNewFaceForm(false);
  await loadSavedFaces();
}

async function detectLoop() {
  if (video.readyState < 2) {
    requestAnimationFrame(detectLoop);
    return;
  }

  const detection = await faceapi
    .detectSingleFace(video, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.3 }))
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!detection) {
    setLabel('No face detected. Please move closer and center your face.');
    showNewFaceForm(false);
    lastRecognizedName = null;
    requestAnimationFrame(detectLoop);
    return;
  }

  if (faceMatcher) {
    const bestMatch = faceMatcher.findBestMatch(detection.descriptor);
    if (bestMatch.label !== 'unknown') {
      if (bestMatch.label !== lastRecognizedName) {
        statusEl.textContent = `Recognized: ${bestMatch.label}`;
        lastRecognizedName = bestMatch.label;
      }
      setLabel(`Hello, ${bestMatch.label}!`);
      showNewFaceForm(false);
      requestAnimationFrame(detectLoop);
      return;
    }
  }

  setLabel('Face recognition done. Enter a name to save.');
  statusEl.textContent = 'Face recognition complete. Please enter a name to save this face.';
  pendingDescriptor = detection.descriptor;
  pendingImageData = captureImage();
  showNewFaceForm(true);
  requestAnimationFrame(detectLoop);
}

saveButton.addEventListener('click', registerFace);

(async () => {
  await loadModels();
  await startVideo();
  await loadSavedFaces();
  detectLoop();
})();
