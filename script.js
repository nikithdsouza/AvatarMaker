/*
 * 8‑bit Avatar Maker
 *
 * This script powers a simple 8‑bit avatar maker. It defines a set of pixel
 * drawing routines for different facial features (eyes, brows, noses, etc.)
 * and manages a state object that tracks the current selections. The UI is
 * built declaratively in the HTML/CSS and manipulated here to display
 * options relevant to the active category. Whenever the user changes a
 * selection, the canvas updates immediately.
 */

(() => {
  // --- Canvas configuration
  const PX = 64; // base grid size
  const SCALE = 10; // scale factor for preview
  const canvas = document.getElementById('avatar-canvas');
  const ctx = canvas.getContext('2d');
  // Enable smoothing to avoid harsh pixelation when drawing scaled vector shapes.
  ctx.imageSmoothingEnabled = true;

  // --- Colour palette
  const COLORS = {
    ink: '#0E1822',
    skin1: '#E6C49A',
    skin2: '#F6D19B',
    skin3: '#D8A16F',
    skin4: '#B87A4E',
    skin5: '#8D5633',
    hair1: '#151B26',
    hair2: '#362D24',
    hair3: '#5B3B2E',
    hair4: '#7A3E2E',
    hair5: '#1F1F1F',
    white: '#FFFFFF',
    gold: '#F5C15C',
    bg0: '#FFFFFF'
  };

  // Helper to draw a list of rectangles: [x,y,w,h,color]
  function drawRects(ctx, rects) {
    rects.forEach(([x, y, w, h, c]) => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    });
  }

  // Face shapes (square, round, oval, squoval)
  const FACE_SHAPES = {
    Square: tone => ctx => {
      ctx.fillStyle = tone;
      ctx.fillRect(20, 20, 24, 24);
    },
    Round: tone => ctx => {
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.arc(32, 32, 14, 0, Math.PI * 2);
      ctx.fill();
    },
    Oval: tone => ctx => {
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.ellipse(32, 32, 12, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const FACE_KEYS = Object.keys(FACE_SHAPES);

  // Optional freckles. Draws a sprinkling of dots across the cheeks. We use a
  // warmer tone to better resemble freckles and vary positions for a natural
  // look. Feel free to adjust positions or colour to taste.
  function drawFreckles(ctx, c = '#D09A6B') {
    const spots = [
      [26, 33], [28, 32], [30, 34],
      [34, 34], [36, 32], [38, 33]
    ];
    spots.forEach(([x, y]) => {
      drawRects(ctx, [[x, y, 1, 1, c]]);
    });
  }

  // Define feature drawing functions. Each entry is a function that accepts the
  // drawing context and optional colour and draws the feature relative to the
  // 64×64 grid.
  const EYES = [
    // 0: Small eyes
    ctx => drawRects(ctx, [
      [27, 30, 2, 2, COLORS.ink],
      [35, 30, 2, 2, COLORS.ink]
    ]),
    // 1: Big eyes
    ctx => drawRects(ctx, [
      [26, 29, 4, 4, COLORS.ink],
      [34, 29, 4, 4, COLORS.ink],
      [30, 31, 2, 1, COLORS.ink]
    ]),
    // 2: Sleepy eyes
    ctx => drawRects(ctx, [
      [26, 31, 4, 1, COLORS.ink],
      [34, 31, 4, 1, COLORS.ink]
    ]),
    // 3: Wink
    ctx => drawRects(ctx, [
      [26, 31, 4, 1, COLORS.ink],
      [35, 30, 2, 2, COLORS.ink]
    ]),
    // 4: Tall narrow eyes
    ctx => drawRects(ctx, [
      [27, 29, 2, 3, COLORS.ink],
      [35, 29, 2, 3, COLORS.ink]
    ]),
    // 5: Wide eyes
    ctx => drawRects(ctx, [
      [27, 30, 4, 2, COLORS.ink],
      [35, 30, 4, 2, COLORS.ink]
    ]),
    // 6: Tiny eyes
    ctx => drawRects(ctx, [
      [27, 30, 1, 1, COLORS.ink],
      [36, 30, 1, 1, COLORS.ink]
    ]),
    // 7: Blocky glasses-like eyes
    ctx => drawRects(ctx, [
      [26, 30, 4, 3, COLORS.ink],
      [34, 30, 4, 3, COLORS.ink],
      [30, 31, 4, 1, COLORS.ink]
    ])
  ];

  const BROWS = [
    // 0: Straight
    ctx => drawRects(ctx, [
      [25, 26, 6, 1, COLORS.ink],
      [33, 26, 6, 1, COLORS.ink]
    ]),
    // 1: Tilted
    ctx => drawRects(ctx, [
      [25, 26, 5, 1, COLORS.ink],
      [34, 25, 5, 1, COLORS.ink]
    ]),
    // 2: Short
    ctx => drawRects(ctx, [
      [25, 26, 3, 1, COLORS.ink],
      [35, 26, 3, 1, COLORS.ink]
    ]),
    // 3: Unibrow
    ctx => drawRects(ctx, [
      [24, 26, 16, 1, COLORS.ink]
    ]),
    // 4: Thick
    ctx => drawRects(ctx, [
      [26, 26, 4, 1, COLORS.ink],
      [35, 26, 4, 1, COLORS.ink]
    ])
  ];

  const EYEWEAR = [
    null, // 0: None
    // 1: Square frames
    ctx => {
      drawRects(ctx, [
        [24, 28, 6, 6, COLORS.ink],
        [34, 28, 6, 6, COLORS.ink],
        [30, 31, 4, 1, COLORS.ink]
      ]);
    },
    // 2: Round frames
    ctx => {
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(27, 31, 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(37, 31, 3, 0, Math.PI * 2);
      ctx.stroke();
      drawRects(ctx, [[30, 31, 4, 1, COLORS.ink]]);
    },
    // 3: Thick frames
    ctx => {
      drawRects(ctx, [
        [23, 28, 7, 7, COLORS.ink],
        [34, 28, 7, 7, COLORS.ink],
        [30, 31, 4, 1, COLORS.ink]
      ]);
    },
    // 4: Sunglasses
    ctx => {
      drawRects(ctx, [
        [24, 29, 16, 4, COLORS.ink],
        [20, 31, 4, 1, COLORS.ink],
        [44, 31, 4, 1, COLORS.ink]
      ]);
    },
    // 5: Monocle
    ctx => {
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(27, 31, 4, 0, Math.PI * 2);
      ctx.stroke();
      // bridge
      drawRects(ctx, [[31, 31, 3, 1, COLORS.ink]]);
      // chain down
      drawRects(ctx, [[26, 35, 1, 3, COLORS.ink]]);
    }
  ];

  const NOSES = [
    // 0: Square
    ctx => drawRects(ctx, [[31, 32, 2, 2, COLORS.ink]]),
    // 1: Long
    ctx => drawRects(ctx, [[32, 30, 1, 4, COLORS.ink]]),
    // 2: Hook
    ctx => drawRects(ctx, [[31, 31, 3, 1, COLORS.ink], [32, 32, 1, 2, COLORS.ink]]),
    // 3: T-shape
    ctx => drawRects(ctx, [[31, 31, 1, 3, COLORS.ink], [32, 34, 1, 1, COLORS.ink]]),
    // 4: Wide
    ctx => drawRects(ctx, [[31, 31, 3, 1, COLORS.ink], [31, 32, 1, 2, COLORS.ink], [33, 32, 1, 2, COLORS.ink]]),
    // 5: Dot
    ctx => drawRects(ctx, [[32, 32, 1, 1, COLORS.ink]])
  ];

  const MOUTHS = [
    // 0: Neutral (flat)
    ctx => drawRects(ctx, [[28, 37, 8, 1, COLORS.ink]]),
    // 1: Smile – gentle upward curve
    ctx => {
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1;
      ctx.beginPath();
      // Draw the bottom half of a circle to form a smile (∪)
      ctx.arc(32, 39, 4, 0, Math.PI);
      ctx.stroke();
    },
    // 2: Sad – gentle downward curve
    ctx => {
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1;
      ctx.beginPath();
      // Draw the top half of a circle to form a frown (∩)
      ctx.arc(32, 37, 4, 0, Math.PI, true);
      ctx.stroke();
    },
    // 3: Surprise – open oval representing a gasp
    ctx => {
      ctx.fillStyle = COLORS.ink;
      ctx.beginPath();
      ctx.ellipse(32, 38, 2, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    // 4: Angry – V shaped mouth
    ctx => {
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(28, 36);
      ctx.lineTo(32, 38);
      ctx.lineTo(36, 36);
      ctx.stroke();
    }
  ];

  const HAIR = [
    // 0: Short
    (ctx, c) => drawRects(ctx, [
      [22, 20, 20, 3, c],
      [24, 23, 16, 2, c]
    ]),
    // 1: Sides
    (ctx, c) => drawRects(ctx, [
      [20, 20, 24, 4, c],
      [20, 24, 4, 6, c],
      [40, 24, 4, 6, c]
    ]),
    // 2: Fringe
    (ctx, c) => drawRects(ctx, [
      [22, 19, 20, 5, c],
      [22, 24, 6, 2, c],
      [36, 24, 6, 2, c]
    ]),
    // 3: Bob
    (ctx, c) => drawRects(ctx, [[20, 20, 24, 8, c]]),
    // 4: Mohawk
    (ctx, c) => drawRects(ctx, [
      [29, 19, 6, 9, c],
      [28, 28, 8, 1, c]
    ]),
    // 5: Curly
    (ctx, c) => drawRects(ctx, [
      [22, 19, 20, 4, c],
      [22, 23, 4, 2, c],
      [38, 23, 4, 2, c]
    ]),
    // 6: Spiky
    (ctx, c) => drawRects(ctx, [
      [20, 20, 24, 4, c],
      [22, 16, 3, 4, c],
      [29, 18, 3, 2, c],
      [36, 16, 3, 4, c]
    ]),
    // 7: Bald
    (ctx, c) => {}
  ];

  // ---------------------------------------------------------------------------
  // Friendly names corresponding to each feature array. These names are used in
  // the options panel instead of numeric labels. Ensure the order matches the
  // drawing functions above.
  const EYE_NAMES = [
    'Small',    // 0
    'Large',    // 1
    'Sleepy',   // 2
    'Wink',     // 3
    'Tall',     // 4
    'Wide',     // 5
    'Tiny',     // 6
    'Blocky'    // 7
  ];

  const BROW_NAMES = [
    'Straight', // 0
    'Tilted',   // 1
    'Short',    // 2
    'Unibrow',  // 3
    'Thick'     // 4
  ];

  const EYEWEAR_NAMES = [
    'None',       // 0
    'Square',     // 1
    'Round',      // 2
    'Thick',      // 3
    'Sunglasses', // 4
    'Monocle'     // 5
  ];

  const NOSE_NAMES = [
    'Square',  // 0
    'Long',    // 1
    'Hook',    // 2
    'T‑shape', // 3
    'Wide',    // 4
    'Dot'      // 5
  ];

  const MOUTH_NAMES = [
    'Neutral',   // 0
    'Smile',     // 1
    'Sad',       // 2
    'Surprise',  // 3
    'Angry'      // 4
  ];

  const HAIR_NAMES = [
    'Short',    // 0
    'Sides',    // 1
    'Fringe',   // 2
    'Bob',      // 3
    'Mohawk',   // 4
    'Curly',    // 5
    'Spiky',    // 6
    'Bald'      // 7
  ];

  const ACC_NAMES = [
    'None',       // 0
    'Earrings',   // 1
    'Scarf',      // 2
    'Hat',        // 3
    'Headphones'  // 4
  ];

  const ACCESSORIES = [
    null, // 0: None
    // 1: Earrings
    ctx => drawRects(ctx, [
      [22, 33, 1, 1, COLORS.gold],
      [42, 33, 1, 1, COLORS.gold]
    ]),
    // 2: Scarf (triangular)
    ctx => {
      ctx.fillStyle = '#7aa2ff';
      ctx.beginPath();
      ctx.moveTo(28, 39);
      ctx.lineTo(36, 39);
      ctx.lineTo(32, 45);
      ctx.closePath();
      ctx.fill();
    },
    // 3: Hat
    (ctx, c) => {
      const col = c || COLORS.hair3;
      drawRects(ctx, [
        [20, 14, 24, 4, col],
        [22, 18, 20, 3, col]
      ]);
    },
    // 4: Headphones
    (ctx, c) => {
      const col = c || COLORS.ink;
      drawRects(ctx, [
        [20, 26, 4, 10, col],
        [44, 26, 4, 10, col],
        [24, 28, 16, 4, col]
      ]);
    }
  ];

  const BACKGROUNDS = [
    '#FFFFFF',
    '#F7F7F7',
    '#E8F2FF',
    '#FFF5E0',
    '#E9FFE8'
  ];

  const SKIN_TONES = [
    COLORS.skin1,
    COLORS.skin2,
    COLORS.skin3,
    COLORS.skin4,
    COLORS.skin5
  ];

  const HAIR_COLORS = [
    COLORS.hair1,
    COLORS.hair2,
    COLORS.hair3,
    COLORS.hair4,
    COLORS.hair5
  ];

  // --- State of current selections
  const defaults = {
    faceShape: 0,
    skinTone: 0,
    eyes: 0,
    brows: 0,
    eyewear: 0, // default to none (index 0 in EYEWEAR)
    nose: 0,
    mouth: 0,
    hair: 0,
    hairColor: 0,
    acc: 0,
    bg: 0,
    freckles: false
  };

  const state = { ...defaults };

  // --- Drawing the avatar based on current state
  function drawAvatar() {
    // clear the entire canvas (scaled dimensions)
    ctx.clearRect(0, 0, PX * SCALE, PX * SCALE);
    ctx.save();
    // scale all subsequent drawing operations so our 64×64 coordinates map
    // directly to the final resolution. This avoids pixelation by drawing
    // vector shapes at the appropriate size.
    ctx.scale(SCALE, SCALE);
    // background: fill the scaled area
    ctx.fillStyle = BACKGROUNDS[state.bg];
    ctx.fillRect(0, 0, PX, PX);
    // face shape
    const tone = SKIN_TONES[state.skinTone];
    const shapeKey = FACE_KEYS[state.faceShape];
    FACE_SHAPES[shapeKey](tone)(ctx);
    // freckles
    if (state.freckles) drawFreckles(ctx);
    // hair
    const hairFn = HAIR[state.hair];
    if (hairFn) hairFn(ctx, HAIR_COLORS[state.hairColor]);
    // brows, eyes, eyewear, nose, mouth
    const drawIf = (arr, idx) => {
      const fn = arr[idx];
      if (typeof fn === 'function') fn(ctx);
    };
    drawIf(BROWS, state.brows);
    drawIf(EYES, state.eyes);
    drawIf(EYEWEAR, state.eyewear);
    drawIf(NOSES, state.nose);
    drawIf(MOUTHS, state.mouth);
    // accessories
    const accFn = ACCESSORIES[state.acc];
    if (typeof accFn === 'function') accFn(ctx);
    ctx.restore();
  }

  // --- UI helpers for options rendering
  function makeChip(label, active, onClick) {
    const btn = document.createElement('button');
    btn.className = 'chip' + (active ? ' active' : '');
    btn.textContent = label;
    btn.addEventListener('click', onClick);
    return btn;
  }

  function makeSwatches(list, valueIndex, onPick) {
    const container = document.createElement('div');
    container.className = 'swatches';
    list.forEach((color, i) => {
      const sw = document.createElement('button');
      sw.className = 'swatch' + (valueIndex === i ? ' active' : '');
      sw.style.background = color;
      sw.addEventListener('click', () => onPick(i));
      container.appendChild(sw);
    });
    return container;
  }

  function makeGrid(count, activeIndex, onPick) {
    const container = document.createElement('div');
    container.className = 'grid';
    for (let i = 0; i < count; i++) {
      const btn = document.createElement('button');
      btn.className = 'grid-item' + (activeIndex === i ? ' active' : '');
      btn.textContent = i + 1;
      btn.addEventListener('click', () => onPick(i));
      container.appendChild(btn);
    }
    return container;
  }

  // A variant of makeGrid that displays a custom label for each item instead
  // of just a sequential number. Use this when a feature has descriptive
  // names (e.g. "Small", "Wink") to make the UI more understandable.
  function makeLabelGrid(labels, activeIndex, onPick) {
    const container = document.createElement('div');
    container.className = 'grid';
    labels.forEach((label, i) => {
      const btn = document.createElement('button');
      btn.className = 'grid-item' + (activeIndex === i ? ' active' : '');
      btn.textContent = label;
      btn.addEventListener('click', () => onPick(i));
      container.appendChild(btn);
    });
    return container;
  }

  function clearPanel() {
    const panel = document.getElementById('options-panel');
    panel.innerHTML = '';
    return panel;
  }

  // Render the options panel based on current category
  let currentCategory = 'face';

  function renderPanel() {
    const panel = clearPanel();
    // Panel title
    const title = document.createElement('div');
    title.className = 'panel-title';
    // Build contents based on currentCategory
    switch (currentCategory) {
      case 'face': {
        title.textContent = 'Face';
        panel.appendChild(title);
        // Face shape section
        const sec1 = document.createElement('div');
        sec1.className = 'section';
        const stitle1 = document.createElement('div');
        stitle1.className = 'section-title';
        stitle1.textContent = 'Shape';
        sec1.appendChild(stitle1);
        const chips = document.createElement('div');
        FACE_KEYS.forEach((name, idx) => {
          chips.appendChild(
            makeChip(name, state.faceShape === idx, () => {
              state.faceShape = idx;
              drawAvatar();
              renderPanel();
            })
          );
        });
        sec1.appendChild(chips);
        panel.appendChild(sec1);
        // Freckles section
        const sec2 = document.createElement('div');
        sec2.className = 'section';
        const stitle2 = document.createElement('div');
        stitle2.className = 'section-title';
        stitle2.textContent = 'Freckles';
        sec2.appendChild(stitle2);
        sec2.appendChild(
          makeChip(state.freckles ? 'On' : 'Off', state.freckles, () => {
            state.freckles = !state.freckles;
            drawAvatar();
            renderPanel();
          })
        );
        panel.appendChild(sec2);
        break;
      }
      case 'skin': {
        title.textContent = 'Skin tone';
        panel.appendChild(title);
        panel.appendChild(
          makeSwatches(SKIN_TONES, state.skinTone, i => {
            state.skinTone = i;
            drawAvatar();
            renderPanel();
          })
        );
        break;
      }
      case 'eyes': {
        title.textContent = 'Eyes';
        panel.appendChild(title);
        panel.appendChild(
          makeLabelGrid(EYE_NAMES, state.eyes, i => {
            state.eyes = i;
            drawAvatar();
            renderPanel();
          })
        );
        break;
      }
      case 'brows': {
        title.textContent = 'Brows';
        panel.appendChild(title);
        panel.appendChild(
          makeLabelGrid(BROW_NAMES, state.brows, i => {
            state.brows = i;
            drawAvatar();
            renderPanel();
          })
        );
        break;
      }
      case 'eyewear': {
        title.textContent = 'Eyewear';
        panel.appendChild(title);
        panel.appendChild(
          makeLabelGrid(EYEWEAR_NAMES, state.eyewear, i => {
            state.eyewear = i;
            drawAvatar();
            renderPanel();
          })
        );
        break;
      }
      case 'nose': {
        title.textContent = 'Nose';
        panel.appendChild(title);
        panel.appendChild(
          makeLabelGrid(NOSE_NAMES, state.nose, i => {
            state.nose = i;
            drawAvatar();
            renderPanel();
          })
        );
        break;
      }
      case 'mouth': {
        title.textContent = 'Mouth';
        panel.appendChild(title);
        panel.appendChild(
          makeLabelGrid(MOUTH_NAMES, state.mouth, i => {
            state.mouth = i;
            drawAvatar();
            renderPanel();
          })
        );
        break;
      }
      case 'hair': {
        title.textContent = 'Hair';
        panel.appendChild(title);
        // Hair style
        const sec1 = document.createElement('div');
        sec1.className = 'section';
        const st1 = document.createElement('div');
        st1.className = 'section-title';
        st1.textContent = 'Style';
        sec1.appendChild(st1);
        sec1.appendChild(
          makeLabelGrid(HAIR_NAMES, state.hair, i => {
            state.hair = i;
            drawAvatar();
            renderPanel();
          })
        );
        panel.appendChild(sec1);
        // Hair colour
        const sec2 = document.createElement('div');
        sec2.className = 'section';
        const st2 = document.createElement('div');
        st2.className = 'section-title';
        st2.textContent = 'Colour';
        sec2.appendChild(st2);
        sec2.appendChild(
          makeSwatches(HAIR_COLORS, state.hairColor, i => {
            state.hairColor = i;
            drawAvatar();
            renderPanel();
          })
        );
        panel.appendChild(sec2);
        break;
      }
      case 'acc': {
        title.textContent = 'Accessories';
        panel.appendChild(title);
        panel.appendChild(
          makeLabelGrid(ACC_NAMES, state.acc, i => {
            state.acc = i;
            drawAvatar();
            renderPanel();
          })
        );
        break;
      }
      case 'bg': {
        title.textContent = 'Background';
        panel.appendChild(title);
        panel.appendChild(
          makeSwatches(BACKGROUNDS, state.bg, i => {
            state.bg = i;
            drawAvatar();
            renderPanel();
          })
        );
        break;
      }
    }
  }

  // --- Navigation: switching categories
  const navButtons = document.querySelectorAll('.side-item');
  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-cat');
      if (currentCategory === cat) return;
      // update active class
      navButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = cat;
      renderPanel();
    });
  });

  // --- Controls: Randomize, Reset, Save
  document.getElementById('random-btn').addEventListener('click', () => {
    // random selection for each attribute
    state.faceShape = Math.floor(Math.random() * FACE_KEYS.length);
    state.skinTone = Math.floor(Math.random() * SKIN_TONES.length);
    state.eyes = Math.floor(Math.random() * EYES.length);
    state.brows = Math.floor(Math.random() * BROWS.length);
    state.eyewear = Math.floor(Math.random() * EYEWEAR.length);
    state.nose = Math.floor(Math.random() * NOSES.length);
    state.mouth = Math.floor(Math.random() * MOUTHS.length);
    state.hair = Math.floor(Math.random() * HAIR.length);
    state.hairColor = Math.floor(Math.random() * HAIR_COLORS.length);
    state.acc = Math.floor(Math.random() * ACCESSORIES.length);
    state.bg = Math.floor(Math.random() * BACKGROUNDS.length);
    state.freckles = Math.random() < 0.5;
    drawAvatar();
    renderPanel();
  });

  document.getElementById('reset-btn').addEventListener('click', () => {
    Object.assign(state, defaults);
    drawAvatar();
    renderPanel();
  });

  document.getElementById('save-btn').addEventListener('click', () => {
    // create a larger canvas for export
    const size = PX * 8;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = size;
    exportCanvas.height = size;
    const ectx = exportCanvas.getContext('2d');
    ectx.imageSmoothingEnabled = false;
    // draw the current pixel canvas scaled up
    ectx.drawImage(canvas, 0, 0, size, size);
    const dataURL = exportCanvas.toDataURL('image/png');
    // trigger download
    const link = document.createElement('a');
    link.href = dataURL;
    link.download = 'avatar-8bit.png';
    link.click();
  });

  // --- Initial draw and panel
  drawAvatar();
  renderPanel();
})();