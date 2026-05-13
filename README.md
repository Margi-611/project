# Face Recognition Website

A small local website that opens your camera, detects faces, and registers new faces by name.

## How it works

- Opens camera in browser
- Uses face-api.js to detect faces and compute face descriptors
- If a saved face is recognized, the page shows the registered name
- If a new face is seen, the site asks for a name and saves the face data

## Run locally

1. Open a terminal in `c:\Users\Hp\OneDrive\Desktop\project`
2. Run:
   ```bash
   npm start
   ```
3. Open `http://localhost:3000` in your browser
4. Allow camera access when prompted

## Notes

- Registered face data is saved in `data/faces.json`
- Captured reference images are saved in `data/images/`
- The website currently uses remote face-api.js model files from GitHub
