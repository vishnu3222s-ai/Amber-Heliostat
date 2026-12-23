# Heliostat Track Lab

A dependency-free interactive solar-collector simulator. Trace parallel
sunlight rays, rotate the collector mirror on its azimuth and pitch axes, and
inspect the reflected beam, receiver aim error, and estimated solar power
received by the collector.

## Run

Serve the project from its root directory:

```powershell
python -m http.server 8080
```

Then open `http://localhost:8080`. In manual mode, use the azimuth and
pitch sliders to rotate the mirror; choose **Re-align tracker** to return to
automatic sun tracking.

In auto mode, the sunlight sensor activates the collector above 3° solar
elevation and parks it below that threshold. Move the solar-time control from
04:00 through 20:00 to observe detection, tracking, and standby.

The solar-position, irradiance, and reflection models are conceptual
demonstrations, not a field-ready controller or structural design.
