# Heliostat Track Lab

A dependency-free interactive heliostat tracking simulator. Trace a bundle of
parallel sunlight rays, rotate the mirror on its azimuth and pitch axes, and
inspect the resulting specular reflections and receiver aim error.

## Run

Serve the project from its root directory:

```powershell
python -m http.server 8080
```

Then open `http://localhost:8080`. In manual mode, use the azimuth and
pitch sliders to rotate the mirror; choose **Re-align tracker** to return to
automatic sun tracking.

The solar-position and reflection model is a conceptual ray-tracing
demonstration, not a field-ready controller or structural design.
