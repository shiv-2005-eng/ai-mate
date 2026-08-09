'use client';

import { useEffect, useRef, useCallback } from 'react';

interface EyeCanvasProps {
  src: string;
  width?: number;
  height?: number;
  className?: string;
  threshold?: number;
}

/**
 * Canvas-based eye renderer that removes light gray/white backgrounds
 * by making pixels above a luminance threshold transparent.
 * Forces a 1:1 square aspect ratio for a perfectly round eye.
 */
export default function EyeCanvas({
  src,
  width = 900,
  height = 506,
  className = '',
  threshold = 180
}: EyeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);

  const processFrame = useCallback((img: HTMLImageElement) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // 1. Force a PERFECT SQUARE based on the height (the smaller dimension of a 16:9 video)
    const size = img.naturalHeight || height;
    canvas.width = size;
    canvas.height = size;

    // 2. Center crop the 16:9 image to fit our new square canvas
    const sourceWidth = img.naturalWidth || width;
    const sourceX = (sourceWidth - size) / 2;
    ctx.drawImage(img, sourceX, 0, size, size, 0, 0, size, size);

    // Get pixel data
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    const center = size / 2;

    // 3. Adjusted radii scaled perfectly to the square canvas
    const innerRadius = size * 0.44;
    const sphereRadius = size * 0.485;
    const outerRadius = size * 0.50; // Reaches exactly the edge of the square

    // Process each pixel
    for (let i = 0; i < data.length; i += 4) {
      const pixelIndex = i / 4;
      const px = pixelIndex % size;
      const py = Math.floor(pixelIndex / size);

      // Watermark elimination (adjusted for the new cropped square boundaries)
      if (px > size * 0.85 && py > size * 0.75) {
        data[i + 3] = 0;
        continue;
      }

      const dx = px - center;
      const dy = py - center;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Outer boundary cutoff - Guarantees a perfectly round shape
      if (dist > outerRadius) {
        data[i + 3] = 0;
        continue;
      }

      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const luminance = 0.299 * r + 0.587 * g + 0.114 * b;

      // Eyeball interior: preserve reflections and specular plates
      if (dist < innerRadius) {
        data[i + 3] = 255;
        if (luminance < 190) {
          data[i] = Math.round(data[i] * 0.85);
          data[i + 1] = Math.round(data[i + 1] * 0.92);
          data[i + 2] = Math.min(255, Math.round(data[i + 2] * 1.1));
        }
        continue;
      }

      let alpha = 255;
      if (dist > sphereRadius) {
        const edgeFade = 1 - (dist - sphereRadius) / (outerRadius - sphereRadius);
        alpha = Math.floor(255 * Math.max(0, Math.min(1, edgeFade)));
      }

      if (luminance > threshold) {
        data[i + 3] = 0;
      } else if (luminance > 145) {
        const factor = (luminance - 145) / 55;
        data[i + 3] = Math.floor(alpha * Math.max(0, 1 - factor * 0.98));
      } else {
        data[i + 3] = alpha;
        data[i] = Math.round(data[i] * 0.85);
        data[i + 1] = Math.round(data[i + 1] * 0.92);
        data[i + 2] = Math.min(255, Math.round(data[i + 2] * 1.1));
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }, [width, height, threshold]);

  useEffect(() => {
    if (!src) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageRef.current = img;
      processFrame(img);
    };
    img.src = src;
  }, [src, processFrame]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{
        width: '100%',
        maxWidth: `${Math.min(width, height)}px`, // Ensures the container stays square
        aspectRatio: '1 / 1', // Enforces the square shape in the CSS layout
        height: 'auto',
      }}
    />
  );
}