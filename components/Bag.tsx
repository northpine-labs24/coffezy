/** Drawn coffee bag used until real product photos are uploaded. */
export default function Bag({ bag, top, w = 120, image, alt = '' }: { bag: string; top: string; w?: number; image?: string | null; alt?: string }) {
  if (image) return <img src={image} alt={alt} style={{ width: '80%', height: '80%', objectFit: 'contain', mixBlendMode: 'multiply' }} />
  const h = Math.round(w * 1.31)
  return (
    <svg viewBox="0 0 160 210" width={w} height={h} aria-hidden="true">
      <path d="M20 18h120l8 178a8 8 0 0 1-8 8H20a8 8 0 0 1-8-8Z" fill={bag} />
      <rect x="16" y="8" width="128" height="16" rx="3" fill={top} />
      <rect x="38" y="66" width="84" height="92" rx="6" fill="#FFFFFF" />
      <circle cx="80" cy="92" r="12" fill={top} />
      <rect x="56" y="114" width="48" height="6" rx="3" fill={top} />
      <rect x="62" y="128" width="36" height="4" rx="2" fill="#CEC2B6" />
    </svg>
  )
}
