import type { Category, Dare, Difficulty, Mode } from '@/engine/types';

/**
 * The dare deck. Ids are stored in saved games: once launched, never renumber or reuse an id.
 * Retire a dare by removing its modes only after launch; before launch, edit freely.
 *
 * Content rules (master spec §14): original, warm Nigerian humour, no forced slang or stereotypes.
 * Never: danger, alcohol, sexual content, harassment, recording people without consent, private info,
 * illegal acts, strangers, public humiliation, spending money. WhatsApp actions are optional extras.
 *
 * Who can play each dare is set by its group (tags are derived from it):
 *   A  everyone, solo-able, family-safe       N  solo-able, not for family games
 *   SF solo-able, family-safe, not couples    P  needs a second player, family-safe
 *   PN needs a second player, not family      G  needs 3+, family-safe
 *   GF needs 3+, friends only                 C  couples only
 */
const GROUPS = {
  A: { modes: ['solo', 'friends', 'couples', 'family'], minPlayers: 1 },
  N: { modes: ['solo', 'friends', 'couples'], minPlayers: 1 },
  SF: { modes: ['solo', 'friends', 'family'], minPlayers: 1 },
  P: { modes: ['friends', 'couples', 'family'], minPlayers: 2 },
  PN: { modes: ['friends', 'couples'], minPlayers: 2 },
  G: { modes: ['friends', 'family'], minPlayers: 3 },
  GF: { modes: ['friends'], minPlayers: 3 },
  C: { modes: ['couples'], minPlayers: 2 },
} as const satisfies Record<string, { modes: readonly Mode[]; minPlayers: number }>;

type Group = keyof typeof GROUPS;
type WhatsApp = NonNullable<Dare['whatsapp']>;

function dare(
  id: string, category: Category, difficulty: Difficulty, group: Group, durationSec: number,
  text: string, instructions?: string, whatsapp?: WhatsApp,
): Dare {
  const { modes, minPlayers } = GROUPS[group];
  const m: readonly Mode[] = modes;
  const tags: string[] = [];
  if (m.includes('family')) tags.push('family_safe');
  if (m.includes('couples')) tags.push('two_player');
  if (minPlayers >= 3) tags.push('group');
  return {
    id, text, ...(instructions ? { instructions } : {}), category, difficulty,
    modes: [...m], durationSec, minPlayers, tags, ...(whatsapp ? { whatsapp } : {}),
  };
}

const wa = (label: string, message: string): WhatsApp => ({ label: `${label} (optional)`, message });

export const DARES: Dare[] = [
  // ── CHILL ──────────────────────────────────────────────────────────────
  dare('d001', 'performance', 'chill', 'A', 45, 'Give an award speech for surviving December so far.', 'Thank at least three people. Tears optional, drama required.'),
  dare('d002', 'creativity', 'chill', 'A', 30, 'Describe your year using only three Afrobeats song titles.', 'Real songs only. Defend every choice.'),
  dare('d003', 'festive', 'chill', 'A', 30, 'Give Father Christmas a new Nigerian name and a slogan.', 'Announce it like a radio jingle.'),
  dare('d004', 'performance', 'chill', 'A', 20, 'Do a five-second dance with no music.', 'Commit fully. Five seconds is longer than you think.'),
  dare('d005', 'festive', 'chill', 'A', 45, 'Commentate your Christmas meal like a football match.', 'From the first spoon of rice to the final whistle.'),
  dare('d006', 'kindness', 'chill', 'A', 30, "Give someone a sincere compliment they didn't see coming.", 'Playing alone? Say it out loud, then send it if you like.',
    wa('Send it on WhatsApp', 'Random compliment, no reason: you are a whole vibe and this December is better with you in it. 🎄')),
  dare('d007', 'family', 'chill', 'A', 40, "Do your best impression of an aunty asking when you're getting married.", 'Keep it loving. Every family has one.'),
  dare('d008', 'creativity', 'chill', 'A', 30, "Name three things you'd put in a Christmas hamper for your future self.", 'One of them must be useless but beautiful.'),
  dare('d009', 'festive', 'chill', 'A', 30, 'Sing the first line of a carol in the style of your favourite Afrobeats artist.', 'Say who it is before you start.'),
  dare('d010', 'kindness', 'chill', 'A', 30, 'Name one person who made your year better and say why.'),
  dare('d011', 'family', 'chill', 'A', 40, "Describe your family's December in three words, then explain each one."),
  dare('d012', 'performance', 'chill', 'A', 30, 'Announce what you ate today like breaking news on the evening bulletin.', 'Serious face. This is national news.'),
  dare('d013', 'creativity', 'chill', 'A', 30, 'Invent a Christmas dish from whatever is in your kitchen right now.', 'Give it a fancy restaurant name.'),
  dare('d014', 'festive', 'chill', 'A', 30, 'List five signs that December has truly started.', 'Harmattan haze counts. So does the first carol in traffic.'),
  dare('d015', 'mischief', 'chill', 'A', 30, 'Say everything in a whisper for the next 30 seconds.', 'Even if someone asks you a question. Especially then.'),
  dare('d016', 'friendship', 'chill', 'A', 30, 'Tell the story of how you met your closest friend in 30 seconds.'),
  dare('d017', 'kindness', 'chill', 'A', 30, 'Thank someone out loud for something small they did this year.', 'Playing alone? Say it like they can hear you.',
    wa('Send them a thank-you', 'Small thing, big thanks: I appreciated you this year. That is all. Merry Christmas! 🎁')),
  dare('d018', 'family', 'chill', 'A', 30, 'Share the funniest thing a family member said this December.', 'No names needed. Just the quote and the drama.'),
  dare('d019', 'creativity', 'chill', 'A', 30, 'Rename this December like it is a Nollywood film.', 'Title, tagline, and who would play you.'),
  dare('d020', 'performance', 'chill', 'A', 20, 'Strike your best Christmas card pose and hold it for ten seconds.'),
  dare('d021', 'festive', 'chill', 'A', 30, 'Rank your top three Christmas foods and defend number one.', 'Jollof versus fried rice debates are allowed.'),
  dare('d022', 'friendship', 'chill', 'A', 30, 'Describe your best friend using only emoji names, out loud.', 'Example: "fire, crown, sleeping face".'),
  dare('d023', 'kindness', 'chill', 'A', 30, 'Say one thing you are proud of yourself for this year.', 'No "but". Just the proud part.'),
  dare('d024', 'family', 'chill', 'A', 30, 'Do your best impression of a parent waking you up for church.'),
  dare('d025', 'mischief', 'chill', 'A', 30, 'Speak only in questions for the next 30 seconds.', 'Why would you answer normally? Who even does that?'),
  dare('d026', 'mischief', 'chill', 'A', 30, 'Narrate the next 30 seconds like a nature documentary about this room.'),
  dare('d027', 'creativity', 'chill', 'A', 30, 'Make up a two-line Christmas poem about rice.', 'It must rhyme. It must be emotional.'),
  dare('d028', 'performance', 'chill', 'A', 20, 'Laugh like a villain who just won December.'),
  dare('d029', 'friendship', 'chill', 'N', 30, 'Tell the plot of the most dramatic group chat moment of your year.', 'No screenshots, no names. Just the plot.'),
  dare('d030', 'mischief', 'chill', 'N', 30, 'Confess the most unserious excuse you have ever used to cancel plans.'),
  dare('d031', 'creativity', 'chill', 'N', 30, 'Describe your perfect Detty December night out in four words.', 'Then explain the four words like a professor.'),
  dare('d032', 'performance', 'chill', 'N', 30, 'Do your best "I just got back for Christmas" accent for 20 seconds.', 'Mention the weather at least twice.'),
  dare('d033', 'family', 'chill', 'SF', 30, 'Name every cousin you can remember in 20 seconds.', 'Nicknames count. Guessing does not.'),
  dare('d034', 'family', 'chill', 'SF', 40, "Act out your family's Christmas morning in 30 seconds, playing every role."),
  dare('d035', 'festive', 'chill', 'SF', 30, 'Explain Christmas to an alien who has never seen rice.'),
  dare('d036', 'kindness', 'chill', 'SF', 30, 'Make a Christmas wish out loud for the people you love.', 'Be specific. Vague wishes do not count.'),
  dare('d037', 'friendship', 'chill', 'P', 30, 'Teach another player a secret handshake in 30 seconds.', 'It needs at least four moves.'),
  dare('d038', 'kindness', 'chill', 'P', 30, 'Give the player on your right a sincere compliment.', 'Look them in the eye. No jokes allowed.'),
  dare('d039', 'performance', 'chill', 'P', 30, 'Mirror every move another player makes for 20 seconds.'),
  dare('d040', 'creativity', 'chill', 'P', 40, 'Make up a Christmas jingle with another player, one line each.', 'Four lines minimum. It must mention jollof.'),
  dare('d041', 'friendship', 'chill', 'P', 30, "Guess another player's favourite Christmas food. Three tries."),
  dare('d042', 'mischief', 'chill', 'P', 30, 'Hold a staring contest with another player. First to laugh loses.'),
  dare('d043', 'festive', 'chill', 'G', 45, 'Lead the group in one chorus of a Christmas carol.', 'You pick the song and you count everyone in.'),
  dare('d044', 'friendship', 'chill', 'G', 45, 'Give everyone here a Christmas superhero name.', 'Include their superpower.'),
  dare('d045', 'family', 'chill', 'G', 40, 'Cast everyone here in a family Christmas play.', 'Every role needs one line of description.'),
  dare('d046', 'mischief', 'chill', 'G', 30, 'Start a slow clap and get everyone to join without explaining why.'),
  dare('d047', 'couples', 'chill', 'C', 30, 'Describe the first time you noticed your partner.', 'Every detail you remember, even the outfit.'),
  dare('d048', 'couples', 'chill', 'C', 30, 'Name three small things your partner does that you love.'),
  dare('d049', 'couples', 'chill', 'C', 30, 'Plan your dream December date out loud in 30 seconds.', 'Your partner can add one thing.'),
  dare('d050', 'couples', 'chill', 'C', 30, "Guess your partner's favourite Christmas memory. They say if you're right."),
  dare('d051', 'couples', 'chill', 'C', 20, 'Agree on a matching couple nickname in 20 seconds.'),
  dare('d052', 'couples', 'chill', 'C', 30, 'Do your best impression of your partner getting ready to go out.', 'Your partner rates it out of ten.'),

  // ── SPICY ──────────────────────────────────────────────────────────────
  dare('d053', 'performance', 'spicy', 'A', 30, 'Sing a Christmas song in your worst voice.', 'Full chorus. No stopping because you are shy.',
    wa('Send a voice note', 'I was dared to sing this for you. You are welcome 🎄')),
  dare('d054', 'creativity', 'spicy', 'A', 20, 'Pitch a ridiculous Christmas business in 20 seconds.', 'Name, price and why we cannot live without it.'),
  dare('d055', 'performance', 'spicy', 'A', 45, 'Give a December weather forecast where the weather is all vibes.', 'Include harmattan, owambe storms and a chance of jollof.'),
  dare('d056', 'festive', 'spicy', 'A', 45, 'Sing a two-line carol you just made up about Lagos traffic.'),
  dare('d057', 'mischief', 'spicy', 'A', 20, 'Act as a very serious bodyguard protecting the rice pot for 20 seconds.', 'Nobody gets near it. Not even you.'),
  dare('d058', 'kindness', 'spicy', 'A', 30, 'Give a 10-second pep talk for a friend who needs it.', 'Playing alone? Say it out loud like they are here.',
    wa('Send it as a voice note', 'Quick pep talk, because you deserve one: you are doing better than you think. Merry Christmas.')),
  dare('d059', 'family', 'spicy', 'A', 45, 'Act out your family arriving late to a wedding, playing every person.'),
  dare('d060', 'creativity', 'spicy', 'A', 40, 'Invent a new dance move and teach it in 30 seconds.', 'It needs a name. Bonus if it involves a fake steering wheel.'),
  dare('d061', 'performance', 'spicy', 'A', 30, 'Deliver a dramatic movie monologue about losing your phone charger.'),
  dare('d062', 'friendship', 'spicy', 'A', 30, 'Tell the story of your funniest friendship fight and admit who was wrong.'),
  dare('d063', 'festive', 'spicy', 'A', 30, 'Sing "Jingle Bells" like the soundtrack of a Nollywood tragedy.'),
  dare('d064', 'mischief', 'spicy', 'A', 30, 'Describe your breakfast in your poshest fake accent.', 'Make the bread sound like fine dining.'),
  dare('d065', 'creativity', 'spicy', 'A', 45, 'Design an outfit for Father Christmas to attend an owambe.', 'Describe the aso-ebi, the cap and the entrance.'),
  dare('d066', 'kindness', 'spicy', 'A', 30, 'Name three people you owe a thank-you and say it as if they are here.'),
  dare('d067', 'family', 'spicy', 'A', 45, 'Do an impression of the relative who gives a speech at every family event.', 'Keep it loving. Start with "I will not take much of your time".'),
  dare('d068', 'performance', 'spicy', 'A', 20, 'Make your most dramatic slow-motion entrance into the room.'),
  dare('d069', 'mischief', 'spicy', 'N', 20, 'Say "It is done" in your most mysterious voice. Explain nothing.', 'Nobody gets to ask what is done.',
    wa('Send it to a willing friend', 'It is done. (The jollof plan, obviously 🎄)')),
  dare('d070', 'friendship', 'spicy', 'N', 30, 'Name the friend most likely to be late to a December party, and why.', 'Lovingly. They will hear about this.'),
  dare('d071', 'performance', 'spicy', 'N', 45, 'Rap a four-line verse about your December so far.'),
  dare('d072', 'creativity', 'spicy', 'N', 30, 'Describe yourself the way a Lagos estate agent would advertise a house.', '"Spacious personality, constant light, close to the shops."'),
  dare('d073', 'mischief', 'spicy', 'N', 30, 'Do your best impression of a group chat admin removing people.'),
  dare('d074', 'friendship', 'spicy', 'N', 30, 'Act out the "we should hang out soon" chat you never followed up on.'),
  dare('d075', 'performance', 'spicy', 'N', 30, 'Give a passionate TED talk on why you deserve a December holiday.'),
  dare('d076', 'kindness', 'spicy', 'N', 30, 'Read out a three-line, five-star review of your best friend.',
    undefined, wa('Send them the review', 'Five stars. Would be friends with again. Reliable, funny, top tier. Merry Christmas ⭐⭐⭐⭐⭐')),
  dare('d077', 'family', 'spicy', 'SF', 45, 'Act out the moment the family finds out someone counted the meat in the pot.'),
  dare('d078', 'festive', 'spicy', 'SF', 45, 'Lead an imaginary carol service: welcome, one song and the announcements.'),
  dare('d079', 'creativity', 'spicy', 'SF', 30, 'Teach jollof to someone who has only ever seen it on TV, step by step.'),
  dare('d080', 'performance', 'spicy', 'P', 30, 'Swap names with another player and act as them for 30 seconds.', 'Kind impressions only.'),
  dare('d081', 'friendship', 'spicy', 'P', 30, 'Tell another player one thing you would love to do with them this December.'),
  dare('d082', 'mischief', 'spicy', 'P', 30, "Commentate another player's next 30 seconds like a live football match."),
  dare('d083', 'kindness', 'spicy', 'P', 30, 'Hype up another player like they just won an award.', 'Thirty seconds. Standing ovation at the end.'),
  dare('d084', 'creativity', 'spicy', 'P', 45, 'Tell a Christmas story with another player, one sentence each.', 'Six sentences. It must have a twist.'),
  dare('d085', 'friendship', 'spicy', 'PN', 30, 'Reveal your honest first impression of another player.', 'Honest, but kind.'),
  dare('d086', 'mischief', 'spicy', 'PN', 30, 'Let another player write a pretend status for you, then read it out loud.', 'Nothing gets posted. Ever.'),
  dare('d087', 'performance', 'spicy', 'PN', 45, 'Re-enact a Nollywood break-up scene with another player.'),
  dare('d088', 'festive', 'spicy', 'G', 45, 'Direct the group into the perfect Christmas card pose.', 'Take a photo only if everyone agrees.'),
  dare('d089', 'friendship', 'spicy', 'G', 45, 'Give each player a superlative, like "most likely to finish the rice".'),
  dare('d090', 'family', 'spicy', 'G', 45, 'Chair a 30-second family meeting about who finished the chin chin.'),
  dare('d091', 'mischief', 'spicy', 'G', 30, 'Get everyone to do a wave around the room without saying a word.'),
  dare('d092', 'mischief', 'spicy', 'GF', 45, 'Hold a fake press conference about your December plans.', 'Everyone else is the press. Answer every question.'),
  dare('d093', 'friendship', 'spicy', 'GF', 45, 'Rank everyone by who would survive longest in Lagos traffic, and defend it.'),
  dare('d094', 'couples', 'spicy', 'C', 45, 'Serenade your partner with a love song, full chorus.', 'Any genre. Eye contact required.'),
  dare('d095', 'couples', 'spicy', 'C', 30, 'Tell your partner the moment you knew they were special.'),
  dare('d096', 'couples', 'spicy', 'C', 45, 'Re-enact your first date, playing both of you.'),
  dare('d097', 'couples', 'spicy', 'C', 30, 'Slow dance with your partner for 30 seconds with no music.', 'Hum if you must.'),

  // ── CHAOS ──────────────────────────────────────────────────────────────
  dare('d098', 'performance', 'chaos', 'A', 45, 'Narrate the trailer for your December plans like a Nollywood blockbuster.', '"In a city where the traffic never ends…"'),
  dare('d099', 'festive', 'chaos', 'A', 60, 'Perform a one-person Christmas nativity play in 60 seconds.', 'Every role. Including the donkey.'),
  dare('d100', 'mischief', 'spicy', 'A', 30, 'Fake-cry dramatically about December ending for ten seconds.'),
  dare('d101', 'creativity', 'chaos', 'A', 60, 'Invent a new public holiday and give the speech announcing it.'),
  dare('d102', 'family', 'chaos', 'A', 60, 'Act out a whole family Christmas lunch, playing every relative.'),
  dare('d103', 'kindness', 'chaos', 'A', 45, 'Say out loud exactly why someone in your life matters to you.', 'Then send it as a voice note, only if you want to.',
    wa('Send the voice note', 'I was dared to tell you why you matter to me. Listen to the voice note. 💛')),
  dare('d104', 'performance', 'chaos', 'A', 45, 'Perform a Christmas carol of your choice as an opera.'),
  dare('d105', 'festive', 'chaos', 'A', 45, 'Give a passionate speech defending Christmas rice from people who say "it is just rice".'),
  dare('d106', 'mischief', 'chaos', 'N', 30, 'Sing a full carol chorus like the closing act of an awards night.', 'A voice note of it for a friend is optional. And legendary.',
    wa('Send the voice note', '🎶 You have received a Christmas performance. No refunds.')),
  dare('d107', 'friendship', 'chaos', 'N', 45, 'Act out your friend group planning a trip that never happens.'),
  dare('d108', 'performance', 'chaos', 'N', 45, 'Accept the award for "Most Unserious Person of the Year".', 'Thank your enemies too.'),
  dare('d109', 'creativity', 'chaos', 'N', 45, 'Run a campaign speech for yourself as President of December.', 'Three promises. At least one impossible.'),
  dare('d110', 'mischief', 'spicy', 'N', 30, 'Talk in slow motion for the next 30 seconds.'),
  dare('d111', 'kindness', 'chaos', 'N', 60, 'Write a heartfelt message to someone you have not spoken to in a while.', 'Read it out. Sending is optional, but brave.',
    wa('Send the message', 'Hey, it has been too long. I was thinking about you this December and wanted to say hi. 💛')),
  dare('d112', 'friendship', 'chaos', 'N', 45, 'Name the friend you would call at 3am and tell them why, out loud.',
    undefined, wa('Tell them on WhatsApp', 'You are my 3am friend. I was dared to tell you. Merry Christmas.')),
  dare('d113', 'performance', 'chaos', 'N', 60, 'Do a one-minute stand-up set about December in Lagos.'),
  dare('d114', 'family', 'chaos', 'SF', 60, 'Re-enact your parents reading your school report card.', 'Play both parents. And yourself, aged ten.'),
  dare('d115', 'festive', 'chaos', 'SF', 60, 'Act out Father Christmas stuck in Lagos traffic on Christmas Eve.'),
  dare('d116', 'performance', 'chaos', 'P', 60, 'Perform a dramatic duet of a Christmas song with another player.'),
  dare('d117', 'mischief', 'chaos', 'P', 30, 'Swap a hat, scarf or jacket with a willing player until your next turn.'),
  dare('d118', 'kindness', 'chaos', 'P', 45, 'Host a full award ceremony for another player: intro, award name, applause.'),
  dare('d119', 'friendship', 'chaos', 'PN', 45, 'Tell another player one kind thing you have never said to them.'),
  dare('d120', 'mischief', 'chaos', 'PN', 30, 'Let another player choose an accent you must use until your next turn.', 'A film or cartoon accent, never a real group of people.'),
  dare('d121', 'creativity', 'chaos', 'PN', 60, 'Write and perform a four-line love poem to Christmas rice with another player.'),
  dare('d122', 'festive', 'chaos', 'G', 60, 'Conduct the group as a choir singing a carol, with dramatic hand movements.'),
  dare('d123', 'family', 'chaos', 'G', 60, 'Stage the in-laws arriving for Christmas lunch, casting the group.'),
  dare('d124', 'mischief', 'chaos', 'G', 45, 'Everyone must call you "Your Excellency" until your next turn. Enforce it.'),
  dare('d125', 'mischief', 'chaos', 'GF', 60, 'Host a one-minute roast of December itself, with the group as hecklers.'),
  dare('d126', 'friendship', 'chaos', 'GF', 60, 'Organise a one-minute group dance battle and judge it.'),
  dare('d127', 'performance', 'chaos', 'GF', 60, 'Direct the group in a music video for a song you make up on the spot.'),
  dare('d128', 'friendship', 'chaos', 'GF', 45, "Predict, dramatically, where everyone here will be at midnight on New Year's Eve."),
  dare('d129', 'creativity', 'chaos', 'GF', 60, 'Turn the group into a band: name, genre and a 20-second debut song.'),
  dare('d130', 'couples', 'chaos', 'C', 60, 'Tell your love story as a Nollywood trailer in 60 seconds.'),
  dare('d131', 'couples', 'chaos', 'C', 45, 'Make up a love song for your partner on the spot and perform it.'),
  dare('d132', 'couples', 'chaos', 'C', 45, "Act out your partner's most dramatic December habit until they guess it."),
];
