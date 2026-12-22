// Angles are in radians. Set the introduction edition for new Studio models.
const motion = [
  {
    id: 'dji-rs-4', brand: 'DJI', label: 'RS 4', family: 'Ronin · Three-axis gimbal', edition: 7,
    aliases: ['DJI Ronin 4', 'DJI Ronin RS 4', 'Ronin RS 4', 'Ronin 4', 'DGI Ronin 4'],
    text: 'Follow a couple down the aisle or move around a product while keeping the horizon level. The RS 4 steadies the camera as you walk and switches between horizontal and vertical shooting.',
    specs: [['Tested payload', '3 kg'], ['Stabilisation', 'Pan, tilt and roll'], ['Touchscreen', '1.8-inch OLED']],
    source: 'https://www.dji.com/rs-4/specs',
    view: [-.83, .39],
  },
]

const sound = [
  {
    id: 'digitek-dwm-101', brand: 'Digitek', label: 'DWM-101', family: 'Wireless microphone',
    text: 'Clip the mic to a presenter for walk-throughs and interviews. It keeps their voice close while the camera moves between wide shots and close-ups.',
    specs: [['Pickup', 'Omnidirectional'], ['Audio', 'Noise reduction'], ['Use with', 'Cameras and phones']],
    source: 'https://www.digitek.net.in/products/wireless-microphone-system-for-dslr-dwm101',
    view: [.39, .28],
  },
  {
    id: 'rode-videomic-go-ii', brand: 'RØDE', label: 'VideoMic GO II', family: 'Directional microphone',
    aliases: ['Rode VideoMic GO II', 'Rode VideoMic Go 2'],
    text: 'Point the microphone at a speaker to pick out dialogue from the sounds around them. The suspension mount helps isolate bumps when filming handheld.',
    specs: [['Pickup', 'Supercardioid'], ['Connections', '3.5 mm and USB-C'], ['Mount', 'Shock mount']],
    source: 'https://rode.com/en/user-guides/videomic-go-ii', sourceLabel: 'RØDE user guide',
    view: [1.06, .32],
  },
  {
    id: 'comica-cvm-wm300', brand: 'Comica', label: 'CVM-WM300', family: 'Dual wireless microphone system',
    text: 'Give each guest a separate mic for a two-person interview. The camera operator can monitor both voices from one receiver and adjust their levels independently.',
    specs: [['Radio', 'UHF · 96 channels'], ['Kit shown', '2 transmitters + 1 receiver'], ['Output', 'Mono or stereo']],
    source: 'https://ikancorp.com/Downloads/CVM-WM300-Manual.pdf', sourceLabel: 'Comica user manual (PDF)',
    view: [.31, .21],
  },
]

function wonder(watts, text, slug) {
  const label = 'HF-' + watts + 'PRO'
  return {
    id: 'hiffin-' + label.toLowerCase(), brand: 'Hiffin', label, family: 'Bi-colour studio light', text,
    aliases: ['Hiffin ' + label + ' (' + watts + 'W)'],
    specs: [['Power', watts + ' W'], ['Colour temperature', '2700–6500 K'], ['Modifier mount', 'Bowens']],
    source: 'https://www.hiffin.in/products/' + slug,
    view: [1.02, .23],
  }
}

const lighting = [
  wonder(250, 'Light a seated interview or a product table with a softbox. Adjust the colour temperature to blend with daylight or the lamps in the room.',
    'hiffin-250w-wonder-series-led-light'),
  wonder(350, 'Use the extra output to light a wider frame. Bounce the beam off a white surface for a softer look across a group of people.',
    'hiffin-350w-pro-wonder-series-video-light'),
  {
    id: 'digitek-dcl-150w', brand: 'Digitek', label: 'DCL-150W', family: 'Bi-colour studio light',
    text: 'Add a gentle fill on the shadow side of a portrait or light a small tabletop set. The continuous beam lets you check reflections before filming.',
    specs: [['Power', '150 W'], ['Colour temperature', '2700–6500 K'], ['Modifier mount', 'Bowens']],
    source: 'https://www.digitek.net.in/products/digitek-dcl-150-w-bi-color-cob-led-video-light',
    view: [.96, .26],
  },
  {
    id: 'digitek-dcl-300w', brand: 'Digitek', label: 'DCL-300W', family: 'Continuous studio light',
    text: 'Use a broad wash of light for a full-length portrait or a large product. Move the lamp behind the subject to draw a bright edge against a dark backdrop.',
    specs: [['Lighting', 'Continuous'], ['Use', 'Key or rim light'], ['3D view', 'Illustrative studio head']],
    source: 'https://www.digitek.net.in/collections/continuous-light', sourceLabel: 'Digitek lighting range',
    view: [1.04, .25],
  },
  {
    id: 'godox-tt520ii', brand: 'Godox', label: 'TT520II', family: 'Manual camera flash',
    text: 'Set the flash output by hand for consistent light across a series of product photos. Tilt the head to bounce light off a low ceiling for portraits.',
    specs: [['Control', 'Manual'], ['Power settings', '8 levels'], ['Head', 'Tilt and swivel']],
    source: 'https://www.godox.com/product-d/TT520II-560II.html', view: [.6, .2],
  },
  {
    id: 'godox-tt350ii', brand: 'Godox', label: 'TT350II', family: 'Compact TTL flash',
    text: 'A small flash for mobile event coverage. On a compatible camera, TTL metering adjusts flash output as the distance to a guest changes.',
    specs: [['Control', 'TTL or manual'], ['Display', 'HD colour'], ['Preview', 'LED modelling light']],
    source: 'https://www.godox.com/product-e/TT350II.html', view: [.64, .24],
  },
  {
    id: 'godox-ad200', brand: 'Godox', label: 'AD200', family: 'Pocket studio flash',
    text: 'Place this battery flash off camera for location portraits. Swap the rectangular head for the bare bulb to spread light into a softbox.',
    specs: [['Energy', '200 Ws'], ['Heads', 'Speedlight and bare bulb'], ['Power', 'Rechargeable battery']],
    source: 'https://www.bhphotovideo.com/lit_files/588690.pdf', sourceLabel: 'Godox user manual (PDF)',
    view: [1.03, .29],
  },
  {
    id: 'godox-v100', brand: 'Godox', label: 'V100', family: 'Round-head TTL flash',
    text: 'Use the round head to spread light evenly across a portrait. Bounce it off a wall for softer group photos at an indoor event.',
    specs: [['Energy', '100 Ws'], ['Head', 'Round'], ['Controls', 'Touchscreen and dial']],
    source: 'https://www.godox.com/product-b/Flash/V100.html', view: [.61, .19],
  },
  {
    id: 'godox-lc30bi', brand: 'Godox', label: 'Litemons LC30Bi', family: 'Tabletop LED light',
    aliases: ['Godox LC30Bi', 'Godox Litemons LC30Bi (30W)'],
    text: 'Tuck this compact light beside a tabletop set to pick out surface texture. Adjust the white balance of the light to match the rest of the scene.',
    specs: [['Power', '30 W'], ['Colour', 'Bi-colour'], ['Use', 'Tabletop and close-ups']],
    source: 'https://www.godox.com/product-b/LC30D-LC30Bi.html', view: [.87, .28],
  },
  {
    id: 'hiffin-hf-550', brand: 'Hiffin', label: 'HF-550', family: 'RGB light stick',
    aliases: ['Hiffin HF-550 (30W)'],
    text: 'Place the stick just outside the frame for a strip of colour along a subject’s shoulder, or sweep it through a long exposure to paint a trail of light.',
    specs: [['Power', '30 W'], ['White light', '2500–9900 K'], ['Colour', 'RGB']],
    source: 'https://www.hiffin.in/products/hiffin-hf-550-rgb-led-light-stick', view: [.38, .22],
  },
  {
    id: 'digitek-dsl-25w', brand: 'Digitek', label: 'DSL-25W', family: 'RGB light wand',
    aliases: ['Digitek DSL-25W RGB'],
    text: 'Shape a narrow band of coloured light with the barn doors. This helps light a background or create a clean highlight on glass without spilling onto the subject.',
    specs: [['Power', '25 W'], ['Colour', 'RGB'], ['Light control', 'Barn doors']],
    source: 'https://www.digitek.net.in/products/portable-handheld-rgb-led-light-wand-with-barn-door-dsl-25wrgb',
    view: [.42, .21],
  },
]

const drones = [
  {
    id: 'dji-air-3', brand: 'DJI', label: 'Air 3', family: 'Dual-camera drone',
    text: 'Start with a wide aerial view of the location, then switch to the medium telephoto camera to bring a subject and the landscape behind them closer together.',
    specs: [['Cameras', 'Wide and medium tele'], ['Equivalent focal lengths', '24 mm and 70 mm'], ['Stabilisation', '3-axis gimbal']],
    source: 'https://www.dji.com/air-3/specs', view: [.52, .46],
  },
  {
    id: 'dji-mini-3', brand: 'DJI', label: 'Mini 3', family: 'Compact camera drone',
    text: 'Use this lightweight drone for overhead details and wide establishing shots. The camera turns upright to film vertical clips for social media.',
    specs: [['Camera', '1/1.3-inch CMOS'], ['Video', '4K up to 30 fps'], ['Orientation', 'Landscape or portrait']],
    source: 'https://www.dji.com/mini-3/specs', view: [.46, .49],
  },
]

export const equipment = Object.entries({ Sound: sound, Lighting: lighting, Drones: drones, Motion: motion })
  .flatMap(([type, entries]) => entries.map(item => ({
    edition: 6, ...item, type, title: item.brand + ' ' + item.label,
  })))
