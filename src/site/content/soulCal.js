// Lauren's posters and videos for Soul Cal, in the order you go through them: posters, then videos, then the jukebox.
// It goes round, so the last one sits to the left of the first.
// Files live in /public/garden/soul-cal, with a small copy of each in /small for the side walls.
// `size` is the picture's shape; `video: true` means there's an .mp4 next to the still.
const POSTER = [1080, 1350]
const TALL = [720, 1280]
export const SOUL_CAL = [
  { id: 'workshop-krump', size: POSTER, name: 'Krump workshop', note: 'Workshop poster.' },
  { id: 'workshop-hiphop', size: POSTER, name: 'Hip-hop workshop', note: 'Workshop poster.' },
  { id: 'session-summer', size: POSTER, name: 'Open session, summer 2026', note: 'Poster for our weekly sessions.' },
  { id: 'beach-social', size: POSTER, name: 'Beach social', note: 'Poster for a club beach day.' },
  { id: 'session-june', size: [844, 1500], name: 'Soul Cal Freestyle', note: 'Instagram story for a summer session.' },
  { id: 'session-fall', size: POSTER, name: 'Open session, fall 2026', note: 'Poster for our weekly sessions.' },
  { id: 'workshop-tutting', size: POSTER, name: 'Finger tutting workshop', note: 'Workshop poster.' },
  { id: 'board-all', size: POSTER, name: 'Meet the board', note: 'Cover for a series introducing the board.' },
  { id: 'board-lauren', size: POSTER, name: 'Meet the board: Lauren', note: 'Part of the board series.' },
  { id: 'board-michael', size: POSTER, name: 'Meet the board: Michael', note: 'Part of the board series.' },
  { id: 'board-daniel', size: POSTER, name: 'Meet the board: Daniel', note: 'Part of the board series.' },
  { id: 'board-jason', size: POSTER, name: 'Meet the board: Jason', note: 'Part of the board series.' },
  { id: 'board-jett', size: POSTER, name: 'Meet the board: Jett', note: 'Part of the board series.' },
  { id: 'board-hero', size: POSTER, name: 'Meet the board: Hero', note: 'Part of the board series.' },
  {
    id: 'video-minecraft',
    size: TALL,
    video: true,
    name: 'Music Mayhem, Minecraft edition',
    note: 'Video with the dancers in 3D.',
  },
  { id: 'video-birds', size: TALL, video: true, name: 'Bird dance', note: 'Video I filmed and edited.' },
  { id: 'video-promo', size: TALL, video: true, name: 'Music Mayhem promo', note: 'Promo video.' },
  { id: 'jukebox', size: [900, 450], name: 'Music Mayhem jukebox', note: 'Pixel art for a jukebox and its records.' },
  // last, so it's the one on the left of the Krump poster when you open it
  { id: 'music-mayhem', size: POSTER, name: 'Music Mayhem', note: 'Poster for our 2v2 open style event.' },
].map((p) => ({
  ...p,
  src: `/garden/soul-cal/${p.id}.webp`,
  small: `/garden/soul-cal/small/${p.id}.webp`,
  clip: p.video && `/garden/soul-cal/${p.id}.mp4`,
}))
