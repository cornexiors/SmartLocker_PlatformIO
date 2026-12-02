export default function BrandMark({ className = '' }) {
  return (
    <svg className={`brand-mark ${className}`.trim()} viewBox="0 0 80 66" aria-hidden="true">
      <path d="M42 5 71 12v42l-29 7z" fill="#10274D" />
      <path d="M8 11 42 5v56L8 56z" fill="#F36C18" />
      <path d="m14 17 22-4v37l-22-4z" fill="none" stroke="#FFF9F1" strokeWidth="2.8" />
      <circle cx="20" cy="31" r="2.8" fill="#10274D" />
      <path d="M20 34v4" stroke="#10274D" strokeWidth="2.8" strokeLinecap="round" />
      <rect x="48" y="32" width="16" height="15" rx="2.5" fill="none" stroke="#FFF9F1" strokeWidth="2.2" />
      <path d="M52 32v-3a4 4 0 0 1 8 0v3" fill="none" stroke="#FFF9F1" strokeWidth="2.2" strokeLinecap="round" />
      <path d="m30 33 10 11 24-28" fill="none" stroke="#FFF9F1" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m30 33 10 11 24-28" fill="none" stroke="#F36C18" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
