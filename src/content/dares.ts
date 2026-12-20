import type { Dare } from '@/engine/types';

// Sample set from the foundation. Track 1 replaces this with the full ~120.
export const DARES: Dare[] = [
  {
    id: 'd001',
    text: 'Give an award speech for surviving December so far.',
    instructions: 'Thank at least three people. Tears optional, drama required.',
    category: 'performance', difficulty: 'chill',
    modes: ['solo', 'friends', 'family'], durationSec: 45, minPlayers: 1, tags: ['family_safe'],
  },
  {
    id: 'd002',
    text: 'Describe your year using only three Afrobeats song titles.',
    category: 'creativity', difficulty: 'chill',
    modes: ['solo', 'friends', 'couples'], durationSec: 30, minPlayers: 1, tags: [],
  },
  {
    id: 'd003',
    text: 'Pitch a ridiculous Christmas business in 20 seconds.',
    instructions: 'Name, price and why we need it. Investors are watching.',
    category: 'creativity', difficulty: 'spicy',
    modes: ['solo', 'friends', 'family'], durationSec: 20, minPlayers: 1, tags: ['family_safe'],
  },
  {
    id: 'd004',
    text: 'Sing a Christmas song in your worst voice.',
    instructions: 'Full chorus. No stopping because you are shy.',
    category: 'performance', difficulty: 'spicy',
    modes: ['solo', 'friends', 'couples'], durationSec: 30, minPlayers: 1, tags: [],
    whatsapp: { label: 'Send a voice note (optional)', message: 'I was dared to sing this for you. You are welcome 🎄' },
  },
  {
    id: 'd005',
    text: 'Narrate the trailer for your December plans like a Nollywood blockbuster.',
    category: 'performance', difficulty: 'chaos',
    modes: ['solo', 'friends'], durationSec: 45, minPlayers: 1, tags: [],
  },
  {
    id: 'd006',
    text: 'Give someone here a kind but funny award.',
    instructions: 'Example: "Most Likely to Arrive Late to Their Own Wedding".',
    category: 'kindness', difficulty: 'chill',
    modes: ['friends', 'family', 'couples'], durationSec: 30, minPlayers: 2, tags: ['family_safe'],
  },
  {
    id: 'd007',
    text: 'Dance for five seconds with no music. Commit fully.',
    category: 'mischief', difficulty: 'chaos',
    modes: ['solo', 'friends', 'family'], durationSec: 10, minPlayers: 1, tags: ['family_safe'],
  },
  {
    id: 'd008',
    text: 'Describe your Christmas meal like a football commentator.',
    category: 'festive', difficulty: 'spicy',
    modes: ['solo', 'friends', 'family'], durationSec: 30, minPlayers: 1, tags: ['family_safe'],
  },
  {
    id: 'd009',
    text: 'Give the person on your left a sincere compliment.',
    category: 'friendship', difficulty: 'chill',
    modes: ['friends', 'couples', 'family'], durationSec: 20, minPlayers: 2, tags: ['family_safe', 'two_player'],
  },
  {
    id: 'd010',
    text: 'Invent a new name and slogan for Father Christmas.',
    category: 'festive', difficulty: 'chaos',
    modes: ['solo', 'friends', 'family'], durationSec: 30, minPlayers: 1, tags: ['family_safe'],
  },
];
