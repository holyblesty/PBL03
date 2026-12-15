import React from 'react';

const iconProps = {
  viewBox: '0 0 64 64', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
};

// Ikon placeholder sesuai kategori (pengganti foto barang)
export default function ItemIcon({ kategori }) {
  switch (kategori) {
    case 'Dompet':
      return (<svg {...iconProps}><rect x="6" y="16" width="52" height="34" rx="5" /><path d="M6 24h52" /><rect x="38" y="30" width="20" height="12" rx="3" /><circle cx="44" cy="36" r="1.5" /></svg>);
    case 'Laptop':
      return (<svg {...iconProps}><rect x="12" y="12" width="40" height="28" rx="3" /><path d="M4 46h56l-4 6H8l-4-6Z" /></svg>);
    case 'Payung':
      return (<svg {...iconProps}><path d="M6 34C6 18 18 8 32 8s26 10 26 26c-4-5-8-5-13 0-4-5-9-5-13 0-4-5-9-5-13 0-5-5-9-5-13 0Z" /><path d="M32 34v16a5 5 0 0 0 10 0" /></svg>);
    case 'Kartu':
      return (<svg {...iconProps}><rect x="8" y="16" width="48" height="32" rx="4" /><rect x="14" y="24" width="12" height="12" rx="2" /><path d="M32 26h18M32 33h18M14 42h18" /></svg>);
    case 'Botol':
      return (<svg {...iconProps}><rect x="24" y="6" width="16" height="8" rx="2" /><path d="M22 20c0-3 2-6 5-6h10c3 0 5 3 5 6v34a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4V20Z" /><path d="M22 30h20" /></svg>);
    case 'Jam':
      return (<svg {...iconProps}><path d="M24 6h16l2 10H22l2-10ZM24 58h16l2-10H22l2 10Z" /><circle cx="32" cy="32" r="14" /><path d="M32 24v8l5 3" /></svg>);
    case 'Pakaian':
      return (<svg {...iconProps}><path d="M22 8 8 18l6 10 6-3v31h24V25l6 3 6-10-14-10c-2 4-6 6-10 6s-8-2-10-6Z" /><path d="M32 14v42" /></svg>);
    case 'Kunci':
      return (<svg {...iconProps}><circle cx="18" cy="32" r="10" /><circle cx="18" cy="32" r="3" /><path d="M28 32h28M46 32v8M54 32v6" /></svg>);
    default:
      return (<svg {...iconProps}><path d="M32 6 56 18v28L32 58 8 46V18L32 6Z" /><path d="m8 18 24 12 24-12M32 30v28" /></svg>);
  }
}