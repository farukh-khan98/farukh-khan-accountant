"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Modal } from "./overlay";
import { Btn } from "./ui";

const RATIO = 16 / 9;
const OUT_W = 1280;

/** Crop an image to YouTube's 16:9 thumbnail shape: drag to move, slider to zoom. Returns a JPEG. */
export default function CropDialog({ file, onCancel, onDone }: { file: File; onCancel: () => void; onDone: (jpeg: Blob) => void }) {
  const [src] = useState(() => URL.createObjectURL(file));
  useEffect(() => () => URL.revokeObjectURL(src), [src]);

  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState({ u: 0.5, v: 0.5 });
  const [busy, setBusy] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const drag = useRef<{ x: number; y: number; u: number; v: number } | null>(null);

  const a = size ? size.w / size.h : RATIO;
  const f = Math.max(1, RATIO / a) * zoom; // displayed image width as a fraction of the frame width
  const g = (f * RATIO) / a; // displayed image height as a fraction of the frame height
  const clamp = (u: number, v: number) => ({
    u: Math.min(1 - 0.5 / f, Math.max(0.5 / f, u)),
    v: Math.min(1 - 0.5 / g, Math.max(0.5 / g, v)),
  });
  const at = clamp(center.u, center.v);

  function down(e: PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, u: at.u, v: at.v };
  }
  function move(e: PointerEvent) {
    const d = drag.current;
    const box = frame.current;
    if (!d || !box) return;
    const w = box.clientWidth;
    const h = box.clientHeight;
    setCenter(clamp(d.u - (e.clientX - d.x) / (w * f), d.v - (e.clientY - d.y) / (h * g)));
  }

  function apply() {
    const el = img.current;
    if (!el || !size) return;
    setBusy(true);
    const canvas = document.createElement("canvas");
    canvas.width = OUT_W;
    canvas.height = Math.round(OUT_W / RATIO);
    const ctx = canvas.getContext("2d");
    if (!ctx) return setBusy(false);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(el, (at.u - 0.5 / f) * size.w, (at.v - 0.5 / g) * size.h, size.w / f, size.h / g, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        setBusy(false);
        if (blob) onDone(blob);
      },
      "image/jpeg",
      0.9,
    );
  }

  return (
    <Modal onClose={onCancel} label="Crop thumbnail" layer="z-[70]" panelClassName="max-w-xl p-5 sm:p-7">
      <h2 className="font-heading text-2xl font-semibold text-ink-black">Crop thumbnail</h2>
      <p className="mt-1 text-[15px] text-muted">YouTube thumbnails are wide (16:9). Drag the picture to move it and use the slider to zoom.</p>

      <div
        ref={frame}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        className="relative mt-5 aspect-video w-full cursor-grab touch-none overflow-hidden rounded-2xl bg-ink-black select-none active:cursor-grabbing"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the chosen file */}
        <img
          ref={img}
          src={src}
          alt=""
          draggable={false}
          onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          className="pointer-events-none absolute max-w-none"
          style={{ width: `${f * 100}%`, height: `${g * 100}%`, left: `${(0.5 - at.u * f) * 100}%`, top: `${(0.5 - at.v * g) * 100}%` }}
        />
        <div className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-white/70 ring-inset" aria-hidden />
      </div>

      <label className="mt-5 flex items-center gap-3 text-sm text-muted">
        <span>Zoom</span>
        <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="h-2 flex-1 accent-[var(--color-brand)]" aria-label="Zoom" />
      </label>

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Btn variant="soft" onClick={onCancel}>
          Cancel
        </Btn>
        <Btn onClick={apply} loading={busy} disabled={!size}>
          Use this crop
        </Btn>
      </div>
    </Modal>
  );
}
