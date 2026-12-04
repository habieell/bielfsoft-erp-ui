'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

type Props = {
  value?: string | null; // dataURL png
  onChange: (dataUrl: string | null) => void;
  height?: number; // logical px (tanpa DPR)
};

export default function SignaturePad({ value, onChange, height = 140 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawing, setDrawing] = useState(false);

  // setup DPR scaling biar tajam
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(height * dpr);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#111827';
      // background putih biar aman saat print
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, rect.width, height);
    }
  }, [height]);

  const xy = (e: PointerEvent | React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const rect = c.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const start = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const ctx = c.getContext('2d')!;
    const { x, y } = xy(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setDrawing(true);
    c.setPointerCapture(e.pointerId);
  };

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const c = canvasRef.current!;
    const ctx = c.getContext('2d')!;
    const { x, y } = xy(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const end = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    setDrawing(false);
    const c = canvasRef.current!;
    c.releasePointerCapture(e.pointerId);
    onChange(c.toDataURL('image/png'));
  };

  const clear = () => {
    const c = canvasRef.current!;
    const ctx = c.getContext('2d')!;
    const rect = c.getBoundingClientRect();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.restore();
    // refill putih
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, rect.width, height);
    onChange(null);
  };

  // jika ada value awal → render sebagai image
  useEffect(() => {
    if (!value) return;
    const c = canvasRef.current!;
    const ctx = c.getContext('2d')!;
    const rect = c.getBoundingClientRect();
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, rect.width, height);
    };
    img.src = value;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className="rounded-lg border p-2">
      <div className="text-muted-foreground mb-1 text-[11px]">Tanda Tangan (opsional)</div>
      <div className="rounded-md border bg-white">
        <canvas
          ref={canvasRef}
          style={{ width: '100%', height }}
          className="touch-none"
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerLeave={end}
        />
      </div>
      <div className="mt-2 flex items-center justify-end gap-2">
        <Button type="button" variant="outline" size="small" onClick={clear}>
          Clear
        </Button>
      </div>
    </div>
  );
}
