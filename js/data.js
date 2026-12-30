/* =========================================================
   SUPER SANTA: ORBIT PROTOCOL — UNIVERSE DATA
   Abilities, Planets, Joy Cores, 15 Quiz Questions, Heroes
   ========================================================= */

export const ABILITIES = [
  {
    id: 'starflare',
    name: 'Starflare Blast',
    shortPower: 'Cosmic Beam',
    description: 'Santa fires focused solar-cyan energy beams that pierce asteroids and crack void armor.',
    special: 'Unlocks rapid laser fire in Sleigh Run and high single-target damage in Final Battle.',
    color: '#39E7FF',
    stat: '+42 Beam Power',
    svg: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="24" stroke="#39E7FF" stroke-width="2" stroke-opacity="0.35"/>
      <path d="M32 6L37 25L56 32L37 39L32 58L27 39L8 32L27 25L32 6Z" fill="#39E7FF" fill-opacity="0.2" stroke="#39E7FF" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="32" cy="32" r="6" fill="#FFD879"/>
    </svg>`
  },
  {
    id: 'shield',
    name: 'Quantum Shield',
    shortPower: 'Energy Barrier',
    description: 'Creates an adaptive hexagonal barrier woven from aurora harmonics and starlight.',
    special: 'Starts Sleigh Run with an extra shield charge and blocks 65% of Void Grinch damage.',
    color: '#368BFF',
    stat: '+65% Barrier',
    svg: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M32 8L52 16V31C52 43.5 43.2 52.8 32 56C20.8 52.8 12 43.5 12 31V16L32 8Z" fill="#368BFF" fill-opacity="0.2" stroke="#368BFF" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M32 16L44 21V31C44 39.2 38.5 45.4 32 48C25.5 45.4 20 39.2 20 31V21L32 16Z" stroke="#39E7FF" stroke-width="2"/>
      <circle cx="32" cy="31" r="4" fill="#F7F9FF"/>
    </svg>`
  },
  {
    id: 'sleigh',
    name: 'Hyper Sleigh',
    shortPower: 'Warp Drive',
    description: 'Twin repulsor thrusters push the cyber-sleigh past lightspeed between distant planets.',
    special: 'Increases handling speed in Sleigh Run and enables critical strike combos in Battle.',
    color: '#FF315D',
    stat: '+35% Velocity',
    svg: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M10 38L26 20H46L56 28L40 38H10Z" fill="#FF315D" fill-opacity="0.22" stroke="#FF315D" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M16 46H50C53 46 55 43 54 40" stroke="#FFD879" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M6 31H18M4 37H14" stroke="#39E7FF" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: 'frost',
    name: 'Frost Nova',
    shortPower: 'Cryo Wave',
    description: 'Freezes hostile drones and meteor fields using calibrated zero-kelvin crystals.',
    special: 'Triggers a screen-clearing freeze blast in Sleigh Run and chills the Void Grinch for 1 turn.',
    color: '#8BE9FF',
    stat: 'Freeze Pulse',
    svg: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M32 8V56M8 32H56M15 15L49 49M49 15L15 49" stroke="#8BE9FF" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="32" cy="32" r="10" fill="#09162B" stroke="#39E7FF" stroke-width="2.5"/>
      <path d="M32 25L35 32L32 39L29 32L32 25Z" fill="#F7F9FF"/>
    </svg>`
  },
  {
    id: 'joy',
    name: 'Joy Pulse',
    shortPower: 'Christmas Wave',
    description: 'Releases a luminous golden wave of Christmas energy that restores hope and mends armor.',
    special: 'Activates a gift magnet in Sleigh Run and heals Santa while empowering the Core meter.',
    color: '#FFD879',
    stat: '+35 Hull Heal',
    svg: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="22" stroke="#FFD879" stroke-width="2" stroke-dasharray="6 5"/>
      <circle cx="32" cy="32" r="13" fill="#FFD879" fill-opacity="0.2" stroke="#FFD879" stroke-width="2.5"/>
      <path d="M32 22L34.8 29.2L42 32L34.8 34.8L32 42L29.2 34.8L22 32L29.2 29.2L32 22Z" fill="#F7F9FF"/>
    </svg>`
  }
];

export const PLANETS = [
  {
    id: 'frostara',
    name: 'Frostara',
    coreName: 'Crystal Joy Core',
    environment: 'Frozen ice planet orbiting twin pale stars',
    mission: 'Restore the Crystal Joy Core sealed beneath Frostara’s silent aurora ridges.',
    color: '#6CE8FF',
    secondary: '#1B5E9A',
    mapX: 165,
    mapY: 310,
    radius: 40,
    questions: [
      {
        type: 'Science',
        question: 'On Earth, what geometric symmetry gives natural snowflakes their classic intricate shape?',
        options: ['4-sided square symmetry', '6-sided hexagonal symmetry', '5-sided pentagonal symmetry', '8-sided octagonal symmetry'],
        correct: 1,
        explanation: 'Water molecules bond in hexagonal lattices as they freeze, giving snowflakes six-fold symmetry.'
      },
      {
        type: 'Christmas',
        question: 'Which famous poem first introduced Santa Claus riding a sleigh pulled by eight named reindeer?',
        options: ['A Christmas Carol', 'A Visit from St. Nicholas', 'The Polar Express', 'Frosty the Snowman'],
        correct: 1,
        explanation: 'Published in 1823, “A Visit from St. Nicholas” (’Twas the Night Before Christmas) named all eight classic reindeer.'
      },
      {
        type: 'Logic',
        question: 'If Frostara’s ice beacon flashes every 4 minutes and its aurora chime rings every 6 minutes, how often do they happen together?',
        options: ['Every 8 minutes', 'Every 10 minutes', 'Every 12 minutes', 'Every 24 minutes'],
        correct: 2,
        explanation: 'The least common multiple of 4 and 6 is 12 minutes.'
      }
    ]
  },
  {
    id: 'nebulon',
    name: 'Nebulon',
    coreName: 'Quantum Joy Core',
    environment: 'Violet and sapphire nebula cloud world',
    mission: 'Recover the Quantum Joy Core drifting inside Nebulon’s electric starlight storms.',
    color: '#A57CFF',
    secondary: '#368BFF',
    mapX: 345,
    mapY: 165,
    radius: 44,
    questions: [
      {
        type: 'Science',
        question: 'What is a cosmic nebula primarily made of?',
        options: ['Solid frozen iron rings', 'Giant clouds of interstellar gas and dust', 'Reflective liquid mercury', 'Clusters of burned-out satellites'],
        correct: 1,
        explanation: 'Nebulae are immense clouds of hydrogen, helium, and cosmic dust where new stars often form.'
      },
      {
        type: 'Technology',
        question: 'Unlike a classical bit that is strictly 0 or 1, what is the basic unit of quantum computing?',
        options: ['Photon packet', 'Qubit', 'Hex byte', 'Core vector'],
        correct: 1,
        explanation: 'A qubit can exist in a superposition of 0 and 1, enabling quantum systems to explore many states simultaneously.'
      },
      {
        type: 'Logic',
        question: 'In a relay around Nebulon, Ship A is faster than Ship B, and Ship C is slower than Ship B. Which ship arrives first?',
        options: ['Ship A', 'Ship B', 'Ship C', 'All arrive together'],
        correct: 0,
        explanation: 'Since A > B and B > C, Ship A is the fastest of the three.'
      }
    ]
  },
  {
    id: 'solaris',
    name: 'Solaris',
    coreName: 'Solar Joy Core',
    environment: 'Fiery amber and golden desert star-world',
    mission: 'Retrieve the Solar Joy Core before Solaris’s coronal flares silence its orbital lanterns.',
    color: '#FFB44C',
    secondary: '#FF315D',
    mapX: 525,
    mapY: 325,
    radius: 48,
    questions: [
      {
        type: 'Science',
        question: 'Approximately how long does sunlight take to travel from the Sun to Earth?',
        options: ['About 8 seconds', 'About 8 minutes', 'About 45 minutes', 'About 2 hours'],
        correct: 1,
        explanation: 'At roughly 300,000 km per second, sunlight reaches Earth in about 8 minutes and 20 seconds.'
      },
      {
        type: 'Christmas',
        question: 'What celestial phenomenon guided travelers toward Bethlehem in the traditional Christmas story?',
        options: ['A golden lunar eclipse', 'The Star of Bethlehem', 'A passing ice ring', 'The Northern Aurora'],
        correct: 1,
        explanation: 'The Star of Bethlehem has symbolized guidance, light, and hope for centuries.'
      },
      {
        type: 'Logic',
        question: 'Complete the sequence of solar flare intervals: 3, 6, 12, 24, __?',
        options: ['30', '36', '42', '48'],
        correct: 3,
        explanation: 'Each interval doubles the previous number, so 24 × 2 = 48.'
      }
    ]
  },
  {
    id: 'mechanica',
    name: 'Mechanica',
    coreName: 'Cyber Joy Core',
    environment: 'Futuristic clockwork and orbital alloy planet',
    mission: 'Restore the Cyber Joy Core locked inside Mechanica’s central gift-sorting citadel.',
    color: '#39E7FF',
    secondary: '#FFD879',
    mapX: 690,
    mapY: 175,
    radius: 42,
    questions: [
      {
        type: 'Technology',
        question: 'What does the acronym CPU stand for in a starship navigation computer?',
        options: ['Cosmic Propulsion Unit', 'Central Processing Unit', 'Cyber Power Utility', 'Core Pilot Upgrade'],
        correct: 1,
        explanation: 'The Central Processing Unit executes instructions and calculations inside a computer.'
      },
      {
        type: 'Science',
        question: 'In binary code, how is the decimal number 5 written?',
        options: ['100', '101', '110', '011'],
        correct: 1,
        explanation: '101 in binary equals (1×4) + (0×2) + (1×1) = 5.'
      },
      {
        type: 'Logic',
        question: 'Three robots pack 3 gifts in 3 minutes at the same constant pace. How long does it take 10 robots to pack 10 gifts?',
        options: ['1 minute', '3 minutes', '6 minutes', '10 minutes'],
        correct: 1,
        explanation: 'Each robot packs 1 gift in 3 minutes, so 10 robots working simultaneously pack 10 gifts in 3 minutes.'
      }
    ]
  },
  {
    id: 'evergreen',
    name: 'Evergreen',
    coreName: 'Eternal Joy Core',
    environment: 'Bioluminescent Christmas forest sanctuary planet',
    mission: 'Recover the Eternal Joy Core suspended above Evergreen’s towering starlight pines.',
    color: '#34F5B1',
    secondary: '#FFD879',
    mapX: 835,
    mapY: 325,
    radius: 46,
    questions: [
      {
        type: 'Science',
        question: 'Why do evergreen trees stay green through freezing winters?',
        options: ['Their needles absorb snow directly for light', 'Their waxy needles lose less water and stay attached year-round', 'They grow inside underground warm caves', 'They shed leaves only every December'],
        correct: 1,
        explanation: 'A waxy coating and narrow needle shape reduce water loss, allowing evergreens to keep foliage all winter.'
      },
      {
        type: 'Christmas',
        question: 'In which country did the modern tradition of decorating an evergreen Christmas tree first flourish in the 16th century?',
        options: ['Germany', 'Australia', 'Brazil', 'Egypt'],
        correct: 0,
        explanation: 'Sixteenth-century Germany popularized decorated evergreen trees brought indoors during winter celebrations.'
      },
      {
        type: 'Logic',
        question: 'Evergreen’s Great Star shines brightest when hope is shared. If 1 beacon lights 2 more, and those 2 each light 2 more, how many beacons shine in total?',
        options: ['5 beacons', '6 beacons', '7 beacons', '8 beacons'],
        correct: 2,
        explanation: '1 + 2 + 4 = 7 shining beacons across three waves.'
      }
    ]
  }
];

export const LEGACY_HEROES = [
  {
    name: 'Captain Lyra Vance',
    role: 'Pilot',
    era: 'Year 2894',
    planet: 'Frostara',
    achievement: 'Charted the first ion-safe polar corridor through Frostara’s magnetic blizzard, cutting winter supply flights in half.'
  },
  {
    name: 'Commander Orin Hale',
    role: 'Defender',
    era: 'Year 2940',
    planet: 'Nebulon',
    achievement: 'Held the Nebulon Relay for 18 hours during the Great Static Eclipse, keeping galactic holiday broadcasts alive.'
  },
  {
    name: 'Dr. Mina Takahashi',
    role: 'Pioneer',
    era: 'Year 2982',
    planet: 'Mechanica',
    achievement: 'Designed the harmonic Joy Core capacitor that powers the cybernetic sleigh across five star systems.'
  },
  {
    name: 'Scout Mateo Cruz',
    role: 'Pilot',
    era: 'Year 3001',
    planet: 'Solaris',
    achievement: 'Delivered 40,000 emergency warmth beacons to Solaris colonies while surfing a live coronal flare.'
  },
  {
    name: 'Guardian Freya Lind',
    role: 'Defender',
    era: 'Year 3015',
    planet: 'Evergreen',
    achievement: 'Restored the Eternal Canopy seed vault after an orbital hailstorm threatened the galaxy’s oldest winter forest.'
  },
  {
    name: 'Engineer Tariq Al-Mansoor',
    role: 'Pioneer',
    era: 'Year 3022',
    planet: 'Mechanica',
    achievement: 'Built the adaptive Quantum Shield lattice worn in Super Santa’s crimson-and-gold Orbit Protocol suit.'
  }
];
