import { useState } from 'react';
import Smooth3DSlideshow from './Smooth3DSlideshow';

const u = (id) => `https://images.unsplash.com/${id}?q=80&w=800&auto=format&fit=crop`;

const FALLBACK = [
  { image: { src: u('photo-1513104890138-7c749659a591') }, title: "Nephew's Pizza\nWuse 2 · 7.0/10" },
  { image: { src: u('photo-1601050690597-df0568f70950') }, title: 'Viral Akara Spot\nWuye · 8.5/10' },
  { image: { src: u('photo-1555939594-58d7cb561ad1') }, title: 'Suya Night\nGarki · 9.0/10' },
  { image: { src: u('photo-1568901346375-23c9450c58cd') }, title: 'Smash Burgers\nWuse 2 · 8.0/10' },
  { image: { src: u('photo-1544551763-46a013bb70d5') }, title: 'Jabi Lake\nJabi · 9.0/10' },
];

export default function HeroCoverflow({ spots }) {
  const [reduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  const slides =
    spots && spots.length >= 3
      ? spots
          .slice(0, 6)
          .map((s) => ({ image: { src: s.image }, title: `${s.name}\n${s.area} · ${Number(s.rating).toFixed(1)}/10` }))
      : FALLBACK;

  return (
    <Smooth3DSlideshow
      slides={slides}
      cardWidth={360}
      cardHeight={260}
      radius={6}
      tilt={12}
      sideTilt={8}
      gap={7}
      opacity={60}
      autoplay={!reduced}
      showTitle
      titleColor="#ffffff"
      titleFont={{ fontFamily: "'Bricolage Grotesque', Inter, sans-serif" }}
      transition={{ duration: 0.7, delay: 3 }}
    />
  );
}
