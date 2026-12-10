const LINES = [
  { text: 'Find your next', accent: false },
  { text: 'favourite spot', accent: true },
  { text: 'in Abuja.', accent: false },
];

export default function HeroTitle() {
  return (
    <h1 className="hero-title">
      {LINES.map((l) => (
        <span key={l.text} className="hero-line">
          {l.accent ? <span className="accent-text">{l.text}</span> : l.text}
        </span>
      ))}
    </h1>
  );
}
