import { SOUL_CAL } from './soulCal'

// Side projects for the Garden page and the homepage's preview of it. `pic` is what hangs in the
// project's opening. With `pictures` (and `about`, its story), clicking it opens garden/Inside.jsx;
// without, it goes to its own page. A new project also needs a spot in garden/windows.js and a title in
// pages.js. Pictures live in /public/garden/<folder>, with a small copy of each in /small.
const from = (folder) => (id, size, name, note, more) => ({
  id,
  size,
  name,
  note,
  src: `/garden/${folder}/${id}.webp`,
  small: `/garden/${folder}/small/${id}.webp`,
  ...more,
})
const robot = from('robot-game')
const oc = from('original-characters')
const frag = from('fragmentation')
const album = from('kendrick-lamar')
const tea = from('teadrops')
const polo = from('water-polo')
const gnome = from('gnoceipt')
const pizza = from('fire-it-up')
const paint = from('paintings')
const motion = from('motion')
const chars = from('character-art')
const SCREEN = { round: true } // phone screens keep their rounded corners

export const GARDEN_ITEMS = [
  {
    name: 'Soul Cal',
    note: 'Posters and videos for my hip-hop dance club.',
    tag: 'graphics',
    href: '/garden/soul-cal',
    about: 'Posters, videos, and pixel art I made for Soul Cal, my hip-hop dance club at USC.',
    pictures: SOUL_CAL,
  },
  {
    name: 'Robot Game',
    note: 'Concept art for a world with one robot left.',
    tag: 'concept art',
    href: '/garden/robot-game',
    about:
      'Every human is extinct, and one little robot was left behind. You play a traveler who gets launched onto its world. This is my world building and concept art for the game.',
    pictures: [
      robot('valley', [1182, 665], 'The valley', 'Final concept art.'),
      robot('shop', [1024, 768], 'The abandoned shop', 'Final concept art.'),
      robot('falls', [459, 289], 'Waterfall', 'Early idea for the valley.'),
      robot('arch', [460, 288], 'Ruins', 'Early idea for the valley.'),
      robot('jungle', [460, 288], 'Jungle', 'Early idea.'),
      robot('cliffs', [472, 331], 'Floating rocks', 'Early idea.'),
      robot('canyon', [473, 331], 'Canyon', 'Early idea.'),
      robot('wreck', [473, 333], 'Wreckage', 'Early idea.'),
    ],
  },
  {
    name: 'Gnoceipt',
    note: 'A gnome that scores your grocery receipts.',
    tag: 'app',
    href: '/garden/gnoceipt',
    pic: '/garden/doors/gnoceipt.webp',
    picSize: [652, 1020], // the window shows its own crop, not the first picture
    about:
      'Upload a grocery receipt, and a gnome scores how sustainable it was. Your points grow a plant. I did all the UI and UX and coded the frontend by hand, without AI. Another designer made the graphics, and my teammates built the backend.',
    pictures: [
      gnome('garden', [386, 784], 'Try the app', 'Tap the orange button, then the box, to add a sample receipt.', {
        app: { src: '/garden/gnoceipt/app/index.html', page: [1440, 820], show: [527, 18, 386, 784] },
      }),
      gnome('plant', [386, 784], 'Your plant', 'It grows as you earn points.'),
      gnome('history', [386, 784], 'History', 'Every receipt and its score.'),
      gnome('chat', [386, 784], 'Chat', 'Ask the gnome for greener swaps.'),
      gnome('weekly', [386, 784], 'Weekly check-in', 'How you did this week.'),
      gnome('splash', [722, 1500], 'Splash screen', 'The gnome with a fully grown plant.', SCREEN),
      gnome('sketch', [550, 630], 'First sketch', 'The gnome before color.'),
    ],
  },
  {
    name: 'Original characters',
    note: 'A magical girl in LA, and a bunny girl.',
    tag: 'illustration',
    href: '/garden/original-characters',
    about: "Characters I made up. The magical girl is full of whimsy, and she's facing the realities of living in LA.",
    pictures: [
      oc(
        'magical-girl',
        [1172, 1500],
        'Magical girl in LA',
        "She's full of whimsy, but magic doesn't make living in a city like LA any less real.",
      ),
      oc('bunny-girl', [768, 1024], 'Bunny girl', 'A bunny girl and an explosion, just for fun.'),
    ],
  },
  {
    name: 'Kendrick Lamar album cover',
    note: 'My version of good kid, m.A.A.d city.',
    tag: 'graphics',
    href: '/garden/kendrick-lamar',
    about:
      'My own cover for good kid, m.A.A.d city. I printed a photo of a baby, cut it out, swished it around in a plastic basin, and took a picture. Then I colored it in Photoshop and laid it out in InDesign.',
    pictures: [
      album('front', [1500, 938], 'Front', 'Cover and record.'),
      album('cover', [1500, 1500], 'Cover art', 'The baby is a paper cutout in a basin.'),
      album('back', [1500, 938], 'Back', 'Track list and record.'),
      album('reverse', [1500, 1500], 'Back cover', 'Laid out in InDesign.'),
      album('records', [1500, 1063], 'Records', 'Both labels.'),
      album('both', [1500, 1063], 'Front and back', 'The full sleeve.'),
    ],
  },
  {
    name: 'West Valley Water Polo',
    note: 'A website redesign for a youth club.',
    tag: 'web',
    href: '/garden/water-polo',
    about:
      'A website redesign for West Valley Water Polo, a nonprofit club in the Bay Area. The homepage opens with registration, and the session schedule comes right after.',
    pictures: [
      polo('home', [1445, 903], 'Homepage', 'Registration first, then the schedule.'),
      polo('program', [1438, 899], 'Water polo', 'The main program page.'),
      polo('groups', [1438, 899], 'Age groups', 'What each age group does.'),
      polo('donate', [1445, 903], 'Tournaments and donations', 'Further down the homepage.'),
    ],
  },
  {
    name: 'Teadrops',
    note: 'A tea ordering app for a design challenge.',
    tag: 'app',
    href: '/garden/teadrops',
    about:
      'A mobile app for ordering tea, made for the Innod design challenge. I kept the look dark and earthy, with yellow for anything you can tap. The product photos are AI-generated.',
    pictures: [
      tea('home', [690, 1500], 'Home', 'The first screen.', SCREEN),
      tea('menu', [690, 1500], 'Menu', 'Sets first, then single teas.', SCREEN),
      tea('item', [690, 1500], 'Tea details', 'Where it comes from and how it tastes.', SCREEN),
      tea('cart', [690, 1500], 'Cart', 'Add two more teas and save $10.', SCREEN),
      tea('wireframes', [1500, 592], 'Wireframes', 'The first layouts.'),
    ],
  },
  {
    name: 'Fragmentation',
    note: 'A drawing about how you see yourself.',
    tag: 'drawing',
    href: '/garden/fragmentation',
    about:
      "You can see yourself in so many different ways and still fixate on the parts you don't like. I broke one face into pieces to show that.",
    pictures: [frag('fragmentation', [768, 1024], 'Fragmentation', 'Drawing.')],
  },
  {
    name: 'Fire It Up',
    note: 'An illustration of a pizza taking over a city.',
    tag: 'illustration',
    href: '/garden/fire-it-up',
    about: 'A pizza takes over a city while tiny people parachute in for a slice.',
    pictures: [
      pizza('full', [1500, 500], 'Fire It Up', 'The full illustration.'),
      pizza('detail-1', [1500, 1500], 'The parachutes', 'Detail from the left side.'),
      pizza('detail-2', [1500, 1500], 'The cheese pull', 'Detail from the middle.'),
      pizza('detail-3', [1500, 1500], 'The lettering', 'Detail from the right side.'),
    ],
  },
  {
    name: 'Paintings and drawings',
    note: 'Work I made by hand.',
    tag: 'traditional art',
    href: '/garden/paintings',
    about: 'Paintings and drawings I made by hand over the years.',
    pictures: [
      paint('river', [1500, 1105], 'River in the snow', 'Painting.'),
      paint('squirrel', [1064, 1500], 'Squirrel and bird', 'Watercolor.'),
      paint('sunflowers', [1144, 1500], 'Sunflowers', 'Painting.'),
      paint('lightbulb', [1500, 1125], 'Lightbulb', 'Drawing.'),
      paint('portrait', [1080, 1440], 'Portrait', 'Watercolor.'),
      paint('dancer', [1125, 1500], 'Dancer', 'Drawing.'),
    ],
  },
  {
    name: 'Motion graphics',
    note: 'Moving type and a looping animation.',
    tag: 'motion',
    href: '/garden/motion',
    about: 'Two motion pieces: type that moves with a song, and an animation that loops forever.',
    pictures: [
      motion('loop', [1080, 1080], 'Looping animation', 'It ends where it starts.', {
        clip: '/garden/motion/loop.mp4',
      }),
      motion('kinetic', [1500, 844], 'Kinetic typography', 'Type that moves with the lyrics.', {
        clip: '/garden/motion/kinetic.mp4',
      }),
    ],
  },
  {
    name: 'Character art',
    note: 'Characters I painted digitally.',
    tag: 'illustration',
    href: '/garden/character-art',
    about: 'Characters I painted digitally.',
    pictures: [
      chars('sky', [1500, 1032], 'In the air', 'Digital painting.'),
      chars('horns', [1125, 1500], 'Horns and wings', 'Digital painting.'),
      chars('smoke', [541, 721], 'Purple smoke', 'Digital painting.'),
    ],
  },
].map((it) => ({ pic: it.pictures?.[0].small, ...it }))
