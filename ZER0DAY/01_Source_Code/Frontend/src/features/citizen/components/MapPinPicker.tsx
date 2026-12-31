import { useState } from "react";
import type { DeviceLocation } from "../api/contracts";
import type { Language } from "../i18n/labels";

type Point = { latitude: number; longitude: number };
const defaultCenter: Point = { latitude: 19.15, longitude: 77.32 };
const width = 320;
const height = 260;

function world(point: Point, zoom: number) {
  const size = 256 * 2 ** zoom;
  const latitude = Math.max(-85, Math.min(85, point.latitude));
  const radians = (latitude * Math.PI) / 180;
  return {
    x: ((point.longitude + 180) / 360) * size,
    y: ((1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2) * size,
  };
}

function coordinates(x: number, y: number, zoom: number): Point {
  const size = 256 * 2 ** zoom;
  return {
    latitude: (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / size))) * 180) / Math.PI,
    longitude: (x / size) * 360 - 180,
  };
}

export function MapPinPicker({
  language,
  initial,
  onSelect,
}: {
  language: Language;
  initial?: DeviceLocation;
  onSelect: (value: DeviceLocation) => void;
}) {
  const [center, setCenter] = useState<Point>(initial ?? defaultCenter);
  const [zoom, setZoom] = useState(13);
  const [pin, setPin] = useState<Point>();
  const [tileLoaded, setTileLoaded] = useState(false);
  const size = 2 ** zoom;
  const current = world(center, zoom);
  const left = current.x - width / 2;
  const top = current.y - height / 2;
  const tiles = [];
  for (let x = Math.floor(left / 256); x <= Math.floor((left + width) / 256); x++) {
    for (let y = Math.floor(top / 256); y <= Math.floor((top + height) / 256); y++) {
      if (y < 0 || y >= size) continue;
      tiles.push({ x, y });
    }
  }
  const labels = {
    en: ["Tap the map to place the issue pin", "Use this pin", "Map unavailable. Type a landmark instead."],
    hi: ["समस्या का पिन लगाने के लिए नक्शे पर टैप करें", "यह पिन चुनें", "नक्शा उपलब्ध नहीं है। पास की पहचान लिखें।"],
    mr: ["समस्येची खूण करण्यासाठी नकाशावर टॅप करा", "ही खूण वापरा", "नकाशा उपलब्ध नाही. जवळची खूण लिहा."],
  }[language];
  function move(dx: number, dy: number) {
    setCenter(coordinates(current.x + dx, current.y + dy, zoom));
    setPin(undefined);
    setTileLoaded(false);
  }
  return (
    <div className="cc-map-picker">
      <p>{labels[0]}</p>
      <div className="flex flex-wrap gap-2" aria-label={labels[0]}>
        <button type="button" onClick={() => move(0, -110)}>↑</button>
        <button type="button" onClick={() => move(-110, 0)}>←</button>
        <button type="button" onClick={() => move(110, 0)}>→</button>
        <button type="button" onClick={() => move(0, 110)}>↓</button>
        <button type="button" onClick={() => { setZoom((value) => Math.min(18, value + 1)); setTileLoaded(false); }}>+</button>
        <button type="button" onClick={() => { setZoom((value) => Math.max(8, value - 1)); setTileLoaded(false); }}>−</button>
      </div>
      <div
        role="button"
        tabIndex={0}
        aria-label={labels[0]}
        style={{ position: "relative", width: "100%", maxWidth: width, height, overflow: "hidden", cursor: "crosshair", background: "#e6eef2" }}
        onClick={(event) => {
          if (!tileLoaded) return;
          const box = event.currentTarget.getBoundingClientRect();
          setPin(coordinates(left + ((event.clientX - box.left) / box.width) * width, top + event.clientY - box.top, zoom));
        }}
        onKeyDown={(event) => {
          if (tileLoaded && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            setPin(center);
          }
        }}
      >
        {tiles.map(({ x, y }) => (
          <img
            key={`${zoom}-${x}-${y}`}
            src={`https://tile.openstreetmap.org/${zoom}/${((x % size) + size) % size}/${y}.png`}
            alt=""
            draggable={false}
            onLoad={() => setTileLoaded(true)}
            style={{ position: "absolute", width: 256, height: 256, left: x * 256 - left, top: y * 256 - top }}
          />
        ))}
        {pin && <span aria-hidden="true" style={{ position: "absolute", left: world(pin, zoom).x - left - 10, top: world(pin, zoom).y - top - 28, fontSize: 24 }}>📍</span>}
      </div>
      {!tileLoaded && <p>{labels[2]}</p>}
      <small><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a></small>
      <button
        type="button"
        disabled={!pin || !tileLoaded}
        onClick={() => pin && onSelect({ ...pin, accuracy_m: 10, device_timestamp: new Date().toISOString() })}
      >
        {labels[1]}
      </button>
    </div>
  );
}
