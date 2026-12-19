// Dimensions describe the proportions of the illustration in viewer units.
// System is the studio's kit grouping, not a promise of direct mount compatibility.
function lens(id, system, brand, focal, aperture, series, length, radius, glass, text) {
  const zoom = focal.includes('–')
  const label = focal + 'mm f/' + aperture
  const name = brand + ' ' + label
  const title = name + (series ? ' ' + series : '')
  const aliases = [name, name.replace('f/', ''), name.replace('NIKKOR', 'Nikon')]
  if (series) aliases.push(brand + ' ' + focal + 'mm ' + series + ' f/' + aperture)
  if (id === 'n18140') aliases.push('NIKKOR 18–140mm f/3.5', 'Nikon 18–140mm f/3.5')
  return {
    id, system, brand, label, title, aliases, text, type: 'Lenses',
    family: system + ' kit · ' + (zoom ? 'Zoom lens' : 'Prime lens'),
    specs: [
      ['Focal length', focal + ' mm'],
      ['Max aperture', 'f/' + aperture],
      ['Lens type', zoom ? 'Zoom' : 'Prime'],
    ],
    optic: { length, radius, glass, zoom, series, brand, focal, aperture,
      size: Math.ceil(Math.hypot(length, radius * 2) * 1.27) },
  }
}

export const extraLenses = [
  lens('s35gm', 'Sony', 'Sony', '35', '1.4', 'GM', 96, 38, 26,
    'Keep the setting in a portrait. A 35mm view can show a musician and the room they play in, while the wide aperture softens a busy background.'),
  lens('s50', 'Sony', 'Sony', '50', '1.8', '', 60, 34, 19,
    'A compact choice for everyday portraits and details. Use it for a natural-looking head-and-shoulders shot or a close view of hands at work.'),
  lens('sg85', 'Sony', 'Sigma', '85', '1.4', '', 98, 42, 32,
    'For close portraits with soft backgrounds. Stand back from the subject to capture a candid expression without crowding them.'),
  lens('sg2470', 'Sony', 'Sigma', '24–70', '2.8', '', 124, 44, 32,
    'Cover a live event with one lens. Start wide for the venue and zoom in to frame individual speakers without changing your position.'),
  lens('s2470gm', 'Sony', 'Sony', '24–70', '2.8', 'GM', 136, 45, 33,
    'For interviews and branded films. Frame the presenter and their surroundings at 24mm, then zoom to 70mm for a tighter shot without changing the maximum aperture.'),
  lens('s70200gm', 'Sony', 'Sony', '70–200', '2.8', 'GM', 202, 44, 34,
    'Bring distant action closer at concerts, ceremonies and sporting events. Track a performer from the back of the room without stepping into the audience’s view.'),

  lens('n35', 'Nikon', 'NIKKOR', '35', '1.4', '', 87, 37, 23,
    'For street scenes and indoor portraits in available light. Include the surroundings while drawing attention to the subject with selective focus.'),
  lens('n85', 'Nikon', 'NIKKOR', '85', '1.8', '', 101, 38, 26,
    'For headshots and portraits. The longer focal length lets you fill the frame with a face from a comfortable distance.'),
  lens('n2470f4', 'Nikon', 'NIKKOR', '24–70', '4', '', 89, 39, 27,
    'A versatile zoom for travel and daylight coverage. Move from a wide landscape to a tighter portrait without stopping to swap lenses.'),
  lens('n2470f28', 'Nikon', 'NIKKOR', '24–70', '2.8', '', 128, 45, 33,
    'For indoor events and wedding coverage. Keep the aperture at f/2.8 as you move from a group shot to a close view of a guest.'),
  lens('t2470', 'Nikon', 'Tamron', '24–70', '2.8', '', 113, 44, 31,
    'For documentary photography and interviews. Show the whole workspace at the wide end, then pick out tools, hands and expressions at the long end.'),
  lens('n18140', 'Nikon', 'NIKKOR', '18–140', '3.5–5.6', '', 99, 39, 26,
    'A wide-ranging travel zoom for landscapes, street scenes and distant details. The widest available aperture changes from f/3.5 to f/5.6 as you zoom in.'),

  lens('c2470', 'Canon', 'Canon', '24–70', '4', '', 94, 42, 30,
    'For location shoots and product stories. Establish the room with a wide shot, then tighten the framing to highlight the product.'),
  lens('c50', 'Canon', 'Canon', '50', '1.8', '', 42, 35, 18,
    'For simple portraits and tabletop details. Open the aperture to isolate one subject against a softly blurred background.'),
  lens('c85', 'Canon', 'Canon', '85', '1.8', '', 73, 38, 25,
    'For candid portraits and stage photography. Work from the sidelines and frame a speaker or performer without distracting them.'),
  lens('c35', 'Canon', 'Canon', '35', '1.8', '', 64, 37, 21,
    'For lifestyle photography and indoor video. The wider view makes room for a subject and their surroundings in a small space.'),
]
