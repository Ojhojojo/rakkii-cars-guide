export interface GuideVideo {
  key: '01' | '02' | '03' | '04' | '05' | '06'
  title: string
  role: string
  duration: string
  aspect: '16:9' | '9:16'
  youtubeId: string
  watchUrl: string
}

export const GUIDE_VIDEOS: Record<GuideVideo['key'], GuideVideo> = {
  '01': {
    key: '01',
    title: '01 · How a Car Moves Through the Shop',
    role: 'All Staff · Overview',
    duration: '2:30',
    aspect: '16:9',
    youtubeId: 'Hnurm0lQgsI',
    watchUrl: 'https://youtu.be/Hnurm0lQgsI',
  },
  '02': {
    key: '02',
    title: '02 · Sign In, Dashboard & Time Clock',
    role: 'All Staff · Mobile',
    duration: '1:18',
    aspect: '9:16',
    youtubeId: 'l61CYHTBhFM',
    watchUrl: 'https://youtube.com/shorts/l61CYHTBhFM',
  },
  '03': {
    key: '03',
    title: '03 · Sales Advisor — Jobs, Estimates, LOA & Billing',
    role: 'Sales Advisor · Desktop',
    duration: '1:40',
    aspect: '16:9',
    youtubeId: 'ssGBfCm2LZc',
    watchUrl: 'https://youtu.be/ssGBfCm2LZc',
  },
  '04': {
    key: '04',
    title: '04 · Purchaser — Canvass, Stock & Suppliers',
    role: 'Purchaser / Partsman · Desktop',
    duration: '1:23',
    aspect: '16:9',
    youtubeId: 'oDrUdVEgRSU',
    watchUrl: 'https://youtu.be/oDrUdVEgRSU',
  },
  '05': {
    key: '05',
    title: '05 · Workshop — Gatekeeper, Technician, QC & Release',
    role: 'Gatekeeper · Technician · Job Controller',
    duration: '1:48',
    aspect: '16:9',
    youtubeId: 'wU3Hz0YdOX0',
    watchUrl: 'https://youtu.be/wU3Hz0YdOX0',
  },
  '06': {
    key: '06',
    title: '06 · Owner / GM — Approvals, Job Rules & Contractors',
    role: 'Owner / General Manager · Desktop',
    duration: '1:29',
    aspect: '16:9',
    youtubeId: 'Spbc3AOxAGk',
    watchUrl: 'https://youtu.be/Spbc3AOxAGk',
  },
}
