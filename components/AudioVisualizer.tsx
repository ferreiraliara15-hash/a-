
import React, { useEffect, useRef } from 'react';

interface AudioVisualizerProps {
  volume: number;
  isActive: boolean;
  colorClass: string;
}

const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ volume, isActive, colorClass }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Array<{ x: number, y: number, r: number, vx: number, vy: number, alpha: number }>>([]);

  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrame: number;

    const initParticles = () => {
      particles.current = Array.from({ length: 40 }, () => ({
        x: canvas.width / 2,
        y: canvas.height / 2,
        r: Math.random() * 5 + 2,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        alpha: Math.random(),
      }));
    };

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const baseRadius = 100;
      const pulseRadius = baseRadius + (isActive ? volume * 200 : 0);

      // Draw glowing core
      const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, pulseRadius);
      gradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
      gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
      gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, pulseRadius, 0, Math.PI * 2);
      ctx.fill();

      // Draw particles
      particles.current.forEach(p => {
        p.x += p.vx * (1 + volume * 5);
        p.y += p.vy * (1 + volume * 5);
        p.alpha -= 0.01;

        if (p.alpha <= 0 || p.x < 0 || p.x > canvas.width || p.y < 0 || p.y > canvas.height) {
          p.x = centerX;
          p.y = centerY;
          p.alpha = Math.random();
          p.vx = (Math.random() - 0.5) * 4;
          p.vy = (Math.random() - 0.5) * 4;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha * 0.5})`;
        ctx.fill();
      });

      animationFrame = requestAnimationFrame(render);
    };

    canvas.width = 600;
    canvas.height = 600;
    initParticles();
    render();

    return () => cancelAnimationFrame(animationFrame);
  }, [isActive, volume]);

  return (
    <div className="relative flex items-center justify-center w-full h-[400px]">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
      <div className={`z-10 w-48 h-48 rounded-full bg-gradient-to-br ${colorClass} shadow-2xl flex items-center justify-center overflow-hidden border-4 border-white/20 transition-all duration-300 ${isActive ? 'scale-110' : 'scale-100'}`}>
        <div className="absolute inset-0 bg-black/10 animate-pulse" />
      </div>
    </div>
  );
};

export default AudioVisualizer;
