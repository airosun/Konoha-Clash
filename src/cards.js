// Every card, Summon, location and starter Bingo Book. Edit numbers and text here; behaviour lives in engine.js.
'use strict';

const RULES = { places: 3, deckSize: 12, openingHand: 3, handLimit: 7, slots: 4, turns: 6, turnSeconds: 0 /* 0 = no turn timer */ };
// Ninja Rank is a label for a card's current Combat Power. min = lowest Combat Power for that rank.
const RANKS = [{ id: 'kage', name: 'Kage', min: 10 }, { id: 'jonin', name: 'Jonin', min: 7 }, { id: 'chunin', name: 'Chunin', min: 4 }, { id: 'genin', name: 'Genin', min: 2 }, { id: 'academy', name: 'Academy Student', min: -99 }];
// Chakra natures and their card colours. To add one: add a line here, then upload its symbol to public/img under the same name (yin.png for Yin).
const NATURES = { Fire: '#c2452b', Wind: '#34794d', Lightning: '#8c6810', Earth: '#8a6238', Water: '#2f6fae' };
// Team symbols: the picture in public/img for each team, without its ending. fill = the picture is already round, so it fills the badge. wide = a wide picture that needs less space around it.
const TEAMS = {
  'Team 7': { art: 'team-7' }, 'Team 8': { art: 'team-8' }, 'Team 10': { art: 'team-10' }, 'Team Guy': { art: 'team-guy' },
  Hyuga: { art: 'Byakugan', fill: 1 }, Uchiha: { art: 'Uchiha' }, Hokage: { art: 'Konohagakure' }, Sannin: { art: 'sannin' },
  'Sand Siblings': { art: 'Sunagakure' }, 'Sound Five': { art: 'Sound Five', fill: 1 }, Cloud: { art: 'Kumogakure', wide: 1 },
  Mist: { art: 'Kirigakure' }, Stone: { art: 'Iwagakure' }, Taka: { art: 'team-taka', wide: 1 }, Jinchuriki: { art: 'Jinchuriki', wide: 1 },
  'Itachi and Kisame': { art: 'Akatsuki', wide: 1 }, 'Hidan and Kakuzu': { art: 'Akatsuki', wide: 1 }, 'Sasori and Deidara': { art: 'Akatsuki', wide: 1 }, 'Pain and Konan': { art: 'Akatsuki', wide: 1 },
};
const TEAM_BONUS = [0, 0, 1, 2, 2];   // by number of different teammates at one location

// kw: reveal | ongoing | activate | end | destroyed | discarded | transform | genjutsu | move | null
const C = (id, name, style, cost, power, nature, team, kw, text, extra) => ({ id, name, char: id, style, cost, power, nature, team, kw, text, ...extra });
const CARDS = [
  C('zetsu', 'White Zetsu', 'Destroy', 1, 1, 'Earth', null, 'destroyed', 'When Destroyed: add a 2-Combat Power Zetsu Clone to another location.'),
  C('hidan', 'Hidan', 'Destroy', 2, 1, null, 'Hidan and Kakuzu', 'destroyed', 'When Destroyed: return to your hand with +2 Combat Power.'),
  C('konan', 'Konan', 'Destroy', 2, 2, 'Wind', 'Pain and Konan', 'ongoing', 'Ongoing: the first time each turn one of your other cards here is destroyed, put a 2-Combat Power Paper Clone in its place.'),
  C('kakuzu', 'Kakuzu', 'Destroy', 3, 3, 'Earth', 'Hidan and Kakuzu', 'reveal', 'On Reveal: destroy your weakest other card here and gain its Combat Power.'),
  C('deidara', 'Deidara', 'Destroy', 3, 2, 'Earth', 'Sasori and Deidara', 'reveal', 'On Reveal: destroy your weakest other card here. If you do, enemy cards here get -2 Combat Power.'),
  C('pain', 'Pain', 'Destroy', 6, 7, 'Wind', 'Pain and Konan', 'reveal', 'On Reveal: destroy all other cards here, on both sides.'),

  C('kidomaru', 'Kidomaru', 'Discard', 2, 1, null, 'Sound Five', 'ongoing', 'Ongoing: whenever you discard a card, this gets +2 Combat Power.'),
  C('kabuto', 'Kabuto', 'Discard', 2, 3, 'Water', null, 'reveal', 'On Reveal: discard the lowest-Cost card in your hand.'),
  C('tayuya', 'Tayuya', 'Discard', 3, 4, null, 'Sound Five', 'reveal', 'On Reveal: discard a random card from your hand. Enemy cards here get -1 Combat Power.'),
  C('jirobo', 'Jirobo', 'Discard', 3, 3, 'Earth', 'Sound Five', 'reveal', 'On Reveal: discard the highest-Cost card in your hand and gain Combat Power equal to its Cost.'),
  C('kimimaro', 'Kimimaro', 'Discard', 4, 5, null, 'Sound Five', 'transform', 'Transform: the first time this is discarded, return to your hand as Curse Mark Kimimaro, with 9 Combat Power.'),
  C('orochimaru', 'Orochimaru', 'Discard', 6, 7, 'Wind', 'Sannin', 'reveal', 'On Reveal: put the strongest card you’ve discarded into play here.'),

  C('hanabi', 'Hanabi', 'Ongoing', 1, 1, null, 'Hyuga', 'ongoing', 'Ongoing: +2 Combat Power if you have another Ongoing card here.'),
  C('hinata', 'Hinata', 'Ongoing', 2, 2, null, 'Team 8', 'ongoing', 'Ongoing: +1 Combat Power for each of your other cards here.'),
  C('neji', 'Neji', 'Ongoing', 3, 3, null, 'Team Guy', 'ongoing', 'Ongoing: your other Ongoing cards here have +2 Combat Power.'),
  C('sasuke', 'Sasuke', 'Ongoing', 4, 3, 'Lightning', 'Team 7', 'ongoing', 'Ongoing: +2 Combat Power for each enemy card here.'),
  C('hiashi', 'Hiashi', 'Ongoing', 5, 7, null, 'Hyuga', 'ongoing', 'Ongoing: your Ongoing cards can’t be destroyed, weakened or switched off.'),
  C('madara', 'Madara', 'Ongoing', 6, 6, 'Fire', 'Uchiha', 'ongoing', 'Ongoing: +2 Combat Power for each of your other Ongoing cards in play.'),

  C('tenten', 'Tenten', 'On Reveal', 1, 1, null, 'Team Guy', 'reveal', 'On Reveal: the next On Reveal card you play gets +2 Combat Power.'),
  C('sakura', 'Sakura', 'On Reveal', 3, 3, 'Earth', 'Team 7', 'reveal', 'On Reveal: your other cards here get +1 Combat Power, or +2 if they’re Team 7.'),
  C('kakashi', 'Kakashi', 'On Reveal', 4, 4, 'Lightning', 'Team 7', 'reveal', 'On Reveal: copy the last On Reveal Jutsu either player used.'),
  C('jiraiya', 'Jiraiya', 'On Reveal', 4, 4, 'Fire', 'Sannin', 'reveal', 'On Reveal: add a 4-Combat Power Toad to another location.'),
  C('hiruzen', 'Hiruzen', 'On Reveal', 5, 4, 'Fire', 'Hokage', 'reveal', 'On Reveal: +2 Combat Power for each different Chakra Nature among your cards in play.'),
  C('tsunade', 'Tsunade', 'On Reveal', 6, 9, null, 'Sannin', 'reveal', 'On Reveal: restore your weakened cards to their printed Combat Power, then your other cards here get +1 Combat Power.'),

  C('konohamaru', 'Konohamaru', 'Swarm', 1, 1, 'Fire', null, 'ongoing', 'Ongoing: +1 Combat Power for each Summon you have in play.'),
  C('naruto1', 'Naruto (Part 1)', 'Swarm', 2, 1, 'Wind', 'Team 7', 'reveal', 'On Reveal: add a 1-Combat Power Shadow Clone to each other location.', { char: 'naruto', short: 'Naruto P1' }),
  C('shino', 'Shino', 'Swarm', 2, 1, null, 'Team 8', 'end', 'End of Turn: add a 1-Combat Power Insect here if there’s room.'),
  C('kiba', 'Kiba', 'Swarm', 3, 3, 'Earth', 'Team 8', 'reveal', 'On Reveal: add Akamaru here with the same Combat Power as Kiba.'),
  C('kankuro', 'Kankuro', 'Swarm', 3, 2, null, 'Sand Siblings', 'reveal', 'On Reveal: add two puppets to your hand, Crow and Black Ant. They cost 1 and have 2 Combat Power.'),
  C('tobirama', 'Tobirama', 'Swarm', 4, 3, 'Water', 'Hokage', 'ongoing', 'Ongoing: your cards with 2 or less printed Combat Power have +1 Combat Power.'),

  C('shizune', 'Shizune', 'Weaken', 1, 1, null, null, 'reveal', 'On Reveal: two random enemy cards here get -1 Combat Power.'),
  C('kurenai', 'Kurenai', 'Weaken', 2, 3, null, 'Team 8', 'genjutsu', 'Genjutsu: your opponent sees false Combat Power on your cards here until the match ends.'),
  C('sasori', 'Sasori', 'Weaken', 3, 3, null, 'Sasori and Deidara', 'end', 'End of Turn: a random enemy card here gets -1 Combat Power.'),
  C('itachi', 'Itachi', 'Weaken', 4, 4, 'Fire', 'Itachi and Kisame', 'activate', 'Genjutsu: your opponent sees this as a different 4-Cost card. Activate: drop the disguise, and enemy cards here get -2 Combat Power.'),
  C('kisame', 'Kisame', 'Weaken', 4, 4, 'Water', 'Itachi and Kisame', 'reveal', 'On Reveal: steal 1 Combat Power from each enemy card here.'),
  C('hanzo', 'Hanzo', 'Weaken', 5, 7, 'Fire', null, 'reveal', 'On Reveal: destroy enemy cards here with 1 or less Combat Power.'),

  C('ino', 'Ino', 'Control', 2, 2, null, 'Team 10', 'reveal', 'On Reveal: swap sides with the weakest enemy card here.'),
  C('shikamaru', 'Shikamaru', 'Control', 3, 2, null, 'Team 10', 'reveal', 'On Reveal: your opponent can’t play cards here next turn.'),
  C('yamato', 'Yamato', 'Control', 3, 3, 'Earth', null, 'reveal', 'On Reveal: add a 0-Combat Power Wood Wall to your opponent’s side here. Add a second if you have another Earth or Water card here.'),
  C('temari', 'Temari', 'Control', 3, 4, 'Wind', 'Sand Siblings', 'reveal', 'On Reveal: move a random enemy card here to another location.'),
  C('gaara', 'Gaara', 'Control', 4, 5, 'Wind', 'Sand Siblings', 'ongoing', 'Ongoing: your opponent can’t destroy, move or weaken your cards here.'),
  C('danzo', 'Danzo', 'Control', 4, 5, 'Wind', null, 'reveal', 'On Reveal: switch off the Jutsu of the highest-Cost enemy card here.'),

  C('yugito', 'Yugito', 'Ramp', 2, 2, 'Fire', null, 'reveal', 'On Reveal: +1 Chakra next turn.'),
  C('bee', 'Killer Bee', 'Ramp', 3, 3, 'Lightning', 'Cloud', 'reveal', 'On Reveal: +2 Chakra next turn.'),
  C('choji', 'Choji', 'Ramp', 4, 4, 'Earth', 'Team 10', 'transform', 'Transform: if you end a turn with unspent Chakra, become Butterfly Choji, with 8 Combat Power.'),
  C('gaara1', 'Gaara (Part 1)', 'Ramp', 4, 4, 'Wind', 'Sand Siblings', 'transform', 'Transform: after you play a 6-Cost card, become One-Tail Shukaku, with 10 Combat Power.', { char: 'gaara', short: 'Gaara P1' }),
  C('raikage', 'Fourth Raikage', 'Ramp', 5, 9, 'Lightning', 'Cloud', null, '', { short: '4th Raikage' }),
  C('narutok', 'Naruto (Kurama Mode)', 'Ramp', 6, 9, 'Wind', 'Team 7', 'reveal', 'On Reveal: your cards at each other location get +1 Combat Power.', { char: 'naruto', short: 'Naruto KM' }),

  C('shisui', 'Shisui', 'Move', 2, 2, 'Fire', 'Uchiha', 'move', 'Move: you can move this once. Substitution: the first time this would be destroyed, it moves to another location with +2 Combat Power instead.'),
  C('lee', 'Rock Lee', 'Move', 2, 2, null, 'Team Guy', 'transform', 'Transform: the first time this moves, become Gates Open Lee, with 6 Combat Power.'),
  C('haku', 'Haku', 'Move', 2, 2, 'Water', 'Mist', 'reveal', 'On Reveal: move the last card you played at another location to here and give it +1 Combat Power.'),
  C('minato', 'Minato', 'Move', 4, 5, 'Lightning', 'Hokage', 'move', 'Move: you can move this once each turn. When it moves, it gets +1 Combat Power.'),
  C('guy', 'Might Guy', 'Move', 5, 7, null, 'Team Guy', 'activate', 'Activate: move to another location and get +4 Combat Power.'),
  C('obito', 'Obito', 'Move', 5, 6, 'Fire', 'Uchiha', 'reveal', 'On Reveal: move your other cards here to other locations with room and give each +2 Combat Power.'),

  // second set
  C('chiyo', 'Chiyo', 'Destroy', 2, 1, null, null, 'destroyed', 'When Destroyed: your other cards here get +2 Combat Power.'),
  C('nagato', 'Nagato', 'Destroy', 5, 3, 'Wind', 'Pain and Konan', 'reveal', 'On Reveal: bring your two strongest destroyed cards back at other locations.'),
  C('sakon', 'Sakon and Ukon', 'Discard', 1, 1, null, 'Sound Five', 'reveal', 'On Reveal: discard a random card from your hand, then draw a card.', { short: 'Sakon, Ukon' }),
  C('suigetsu', 'Suigetsu', 'Discard', 3, 3, 'Water', 'Taka', 'discarded', 'When Discarded: join a random location with room.'),
  C('asuma', 'Asuma', 'Ongoing', 3, 3, 'Wind', 'Team 10', 'ongoing', 'Ongoing: your cards here with a team bonus get +1 more Combat Power.'),
  C('hashirama', 'Hashirama', 'Ongoing', 5, 5, 'Earth', 'Hokage', 'ongoing', 'Ongoing: your other cards in play have +1 Combat Power.'),
  C('iruka', 'Iruka', 'On Reveal', 2, 3, 'Fire', null, 'reveal', 'On Reveal: draw a card.'),
  C('kakashim', 'Kakashi (Mangekyo)', 'On Reveal', 6, 7, 'Lightning', 'Team 7', 'reveal', 'On Reveal: the On Reveal Jutsu of your other cards here happen again, except another Kakashi’s.', { char: 'kakashi', short: 'Kakashi MS' }),
  C('sai', 'Sai', 'Swarm', 3, 3, 'Earth', 'Team 7', 'reveal', 'On Reveal: add two 2-Combat Power Ink Birds here.'),
  C('narutos', 'Naruto (Shippuden)', 'Swarm', 4, 4, 'Wind', 'Team 7', 'reveal', 'On Reveal: fill your side here with 1-Combat Power Shadow Clones.', { char: 'naruto', short: 'Naruto SP' }),
  C('sasukem', 'Sasuke (Mangekyo)', 'Weaken', 4, 3, 'Fire', 'Taka', 'reveal', 'On Reveal: the strongest enemy card here gets -4 Combat Power.', { char: 'sasuke', short: 'Sasuke MS' }),
  C('mei', 'Mei Terumi', 'Weaken', 5, 5, 'Water', 'Mist', 'end', 'End of Turn: enemy cards here get -1 Combat Power.', { short: 'Mei' }),
  C('zabuza', 'Zabuza', 'Control', 3, 3, 'Water', 'Mist', 'ongoing', 'Ongoing: your opponent’s On Reveal Jutsu don’t happen here.'),
  C('kushina', 'Kushina', 'Control', 4, 4, null, null, 'reveal', 'On Reveal: switch off all enemy Ongoing Jutsu here.'),
  C('darui', 'Darui', 'Ramp', 3, 3, 'Lightning', 'Cloud', 'end', 'End of Turn: if you have unspent Chakra, this gets +2 Combat Power.'),
  C('onoki', 'Onoki', 'Ramp', 6, 6, 'Earth', 'Stone', 'reveal', 'On Reveal: destroy the strongest enemy card here.'),
  C('karin', 'Karin', 'Move', 2, 2, null, 'Taka', 'ongoing', 'Ongoing: whenever another of your cards moves here, this gets +2 Combat Power.'),
  C('mu', 'Mu', 'Move', 3, 3, 'Earth', 'Stone', 'move', 'Move: you can move this once. When this moves, it leaves a Mu Clone behind with the same Combat Power.'),

  // third set
  C('blackz', 'Black Zetsu', 'Destroy', 3, 3, 'Earth', null, 'ongoing', 'Ongoing: whenever another of your cards is destroyed, this gets +1 Combat Power.'),
  C('roshi', 'Roshi', 'Destroy', 4, 3, 'Fire', 'Jinchuriki', 'transform', 'Transform: when another of your cards here is destroyed, become Four-Tails Son Goku, with 7 Combat Power.'),
  C('anko', 'Anko', 'Discard', 3, 2, 'Fire', null, 'reveal', 'On Reveal: discard a random card from your hand and add a 3-Combat Power Giant Snake here.'),
  C('sasuke1', 'Sasuke (Part 1)', 'Discard', 3, 3, 'Fire', 'Team 7', 'transform', 'Transform: the first time you discard a card while this is in play, become Curse Mark Sasuke, with 7 Combat Power.', { char: 'sasuke', short: 'Sasuke P1' }),
  C('han', 'Han', 'Ongoing', 3, 2, 'Water', 'Jinchuriki', 'ongoing', 'Ongoing: +3 Combat Power if this is your only card here.'),
  C('utakata', 'Utakata', 'Ongoing', 4, 1, 'Water', 'Jinchuriki', 'ongoing', 'Ongoing: +1 Combat Power for each card in your hand.'),
  C('kurotsuchi', 'Kurotsuchi', 'On Reveal', 2, 2, 'Earth', 'Stone', 'reveal', 'On Reveal: +3 Combat Power if your opponent played a card here this turn.'),
  C('yagura', 'Yagura', 'On Reveal', 4, 1, 'Water', 'Jinchuriki', 'reveal', 'On Reveal: match the Combat Power of the strongest enemy card here.'),
  C('jiraiyas', 'Jiraiya (Sage Mode)', 'Swarm', 5, 6, 'Fire', 'Sannin', 'reveal', 'On Reveal: your Summons in play get +2 Combat Power.', { char: 'jiraiya', short: 'Jiraiya SM' }),
  C('kabutos', 'Kabuto (Sage Mode)', 'Swarm', 6, 6, 'Water', null, 'reveal', 'On Reveal: add a 4-Combat Power Reanimated Kage to each other location.', { char: 'kabuto', short: 'Kabuto SM' }),
  C('chojuro', 'Chojuro', 'Weaken', 2, 2, 'Water', 'Mist', 'reveal', 'On Reveal: the last card your opponent played here gets -2 Combat Power.'),
  C('itachis', 'Itachi (Susanoo)', 'Weaken', 6, 6, 'Fire', 'Itachi and Kisame', 'ongoing', 'Ongoing: enemy cards here have -2 Combat Power.', { char: 'itachi', short: 'Itachi SU' }),
  C('mifune', 'Mifune', 'Control', 3, 4, null, null, 'ongoing', 'Ongoing: your opponent gets no team bonuses here.'),
  C('masked', 'Masked Man', 'Control', 4, 4, 'Fire', 'Uchiha', 'reveal', 'On Reveal: return the last card your opponent played here to their hand, if it costs 4 or less.', { char: 'obito' }),
  C('karui', 'Karui', 'Ramp', 3, 3, 'Lightning', 'Cloud', 'ongoing', 'Ongoing: your 6-Cost cards cost 1 less.'),
  C('narutosage', 'Naruto (Sage Mode)', 'Ramp', 5, 6, 'Wind', 'Team 7', 'reveal', 'On Reveal: +6 Combat Power if you played no cards last turn.', { char: 'naruto', short: 'Naruto SM' }),
  C('fu', 'Fu', 'Move', 3, 2, 'Wind', 'Jinchuriki', 'move', 'Move: you can move this once. When this moves, your other cards at the new location get +1 Combat Power.'),
  C('minaton', 'Minato (Nine-Tails)', 'Move', 6, 6, 'Lightning', 'Hokage', 'reveal', 'On Reveal: +2 Combat Power for each time your cards have moved this match.', { char: 'minato', short: 'Minato NT' }),

  // fourth set
  C('tobi', 'Tobi', 'Destroy', 2, 2, null, null, 'destroyed', 'When Destroyed: draw two cards.', { char: 'obito' }),
  C('obitot', 'Obito (Ten-Tails)', 'Destroy', 5, 4, null, 'Uchiha', 'reveal', 'On Reveal: destroy your other cards here and gain their total Combat Power.', { char: 'obito', short: 'Obito TT' }),
  C('jugo', 'Jugo', 'Discard', 4, 4, 'Earth', 'Taka', 'end', 'End of Turn: discard a random card from your hand. If you do, this gets +3 Combat Power.'),
  C('orochi8', 'Orochimaru (Eight Heads)', 'Discard', 6, 4, 'Wind', 'Sannin', 'reveal', 'On Reveal: +2 Combat Power for each card you’ve discarded this match.', { char: 'orochimaru', short: 'Orochi EH' }),
  C('akatsuchi', 'Akatsuchi', 'Ongoing', 2, 3, 'Earth', 'Stone', 'ongoing', 'Ongoing: +3 Combat Power if your side here is full.'),
  C('gengetsu', 'Gengetsu', 'Ongoing', 4, 4, 'Water', 'Mist', 'ongoing', 'Ongoing: your other Water cards here have +2 Combat Power.'),
  C('ao', 'Ao', 'On Reveal', 3, 1, 'Water', 'Mist', 'reveal', 'On Reveal: +1 Combat Power for each card in your opponent’s hand.'),
  C('sakuras', 'Sakura (Great War)', 'On Reveal', 5, 5, 'Earth', 'Team 7', 'reveal', 'On Reveal: your other On Reveal cards in play get +2 Combat Power.', { char: 'sakura', short: 'Sakura W' }),
  C('konana', 'Konan (Paper Angel)', 'Swarm', 4, 4, 'Wind', 'Pain and Konan', 'reveal', 'On Reveal: add a 2-Combat Power Paper Clone to each location.', { char: 'konan', short: 'Konan PA' }),
  C('sasorip', 'Sasori (Puppet Body)', 'Swarm', 4, 4, null, 'Sasori and Deidara', 'reveal', 'On Reveal: add a 5-Combat Power Third Kazekage puppet here.', { char: 'sasori', short: 'Sasori PB' }),
  C('shinos', 'Shino (Part 1)', 'Weaken', 3, 3, null, 'Team 8', 'reveal', 'On Reveal: add a -2-Combat Power Parasite to your opponent’s side here.', { char: 'shino', short: 'Shino P1' }),
  C('kisamef', 'Kisame (Fused)', 'Weaken', 5, 5, 'Water', 'Itachi and Kisame', 'reveal', 'On Reveal: +2 Combat Power for each enemy card in play that has been weakened.', { char: 'kisame', short: 'Kisame FU' }),
  C('shikamarus', 'Shikamaru (Part 1)', 'Control', 3, 3, null, 'Team 10', 'reveal', 'On Reveal: your opponent gets 1 less Chakra next turn.', { char: 'shikamaru', short: 'Shika P1' }),
  C('kaguya', 'Kaguya', 'Control', 6, 9, null, null, 'reveal', 'On Reveal: turn this location into a different one, never a mission.'),
  C('choji1', 'Choji (Part 1)', 'Ramp', 2, 2, 'Earth', 'Team 10', 'end', 'End of Turn: save up to 2 unspent Chakra for next turn.', { char: 'choji', short: 'Choji P1' }),
  C('naruto6', 'Naruto (Six Paths)', 'Ramp', 6, 8, 'Wind', 'Team 7', 'reveal', 'On Reveal: your other cards in play that cost 5 or more get +2 Combat Power.', { char: 'naruto', short: 'Naruto 6P' }),
  C('sasuker', 'Sasuke (Rinnegan)', 'Move', 4, 4, 'Lightning', 'Uchiha', 'move', 'Move: you can move this once each turn. When it moves, the strongest enemy card at the new location gets -1 Combat Power.', { char: 'sasuke', short: 'Sasuke RI' }),
  C('shisuis', 'Shisui (Susanoo)', 'Move', 5, 5, 'Fire', 'Uchiha', 'reveal', 'On Reveal: each of your cards in play that has moved this match gets +2 Combat Power.', { char: 'shisui', short: 'Shisui SU' }),

  // fifth set
  C('hidanb', 'Hidan (Death Possession)', 'Destroy', 4, 2, null, 'Hidan and Kakuzu', 'destroyed', 'When Destroyed: destroy the strongest enemy card here too.', { char: 'hidan', short: 'Hidan DP' }),
  C('kakuzug', 'Kakuzu (Earth Grudge)', 'Destroy', 5, 4, 'Earth', 'Hidan and Kakuzu', 'destroyed', 'When Destroyed: survive with +2 Combat Power instead, up to 3 times.', { char: 'kakuzu', short: 'Kakuzu EG' }),
  C('kidomaruc', 'Kidomaru (Curse Mark)', 'Discard', 3, 3, null, 'Sound Five', 'discarded', 'When Discarded: the strongest enemy card in play gets -3 Combat Power.', { char: 'kidomaru', short: 'Kido CM' }),
  C('tayuyac', 'Tayuya (Curse Mark)', 'Discard', 4, 6, null, 'Sound Five', 'reveal', 'On Reveal: discard your hand, then draw that many cards.', { char: 'tayuya', short: 'Tayuya CM' }),
  C('hinatat', 'Hinata (Twin Lion Fists)', 'Ongoing', 3, 3, null, 'Hyuga', 'ongoing', 'Ongoing: +4 Combat Power while your opponent has more cards here than you.', { char: 'hinata', short: 'Hinata TL' }),
  C('madarap', 'Madara (Perfect Susanoo)', 'Ongoing', 5, 0, 'Fire', 'Uchiha', 'ongoing', 'Ongoing: your total Combat Power here is doubled.', { char: 'madara', short: 'Madara PS' }),
  C('sakura1', 'Sakura (Part 1)', 'On Reveal', 1, 1, 'Earth', 'Team 7', 'reveal', 'On Reveal: your weakest other card here gets +2 Combat Power.', { char: 'sakura', short: 'Sakura P1' }),
  C('tsunadeh', 'Tsunade (Hundred Healings)', 'On Reveal', 5, 5, null, 'Sannin', 'reveal', 'On Reveal: raise each of your other cards here with less than 4 Combat Power to 4.', { char: 'tsunade', short: 'Tsuna HH' }),
  C('hashiramas', 'Hashirama (Sage Mode)', 'Swarm', 5, 3, 'Earth', 'Hokage', 'reveal', 'On Reveal: +1 Combat Power for each other card you have in play.', { char: 'hashirama', short: 'Hashi SM' }),
  C('kiba1', 'Kiba (Part 1)', 'Swarm', 2, 2, 'Earth', 'Team 8', 'transform', 'Transform: if you end a turn with your side here full, become Two-Headed Wolf, with 7 Combat Power.', { char: 'kiba', short: 'Kiba P1' }),
  C('naruto4', 'Naruto (Four-Tails)', 'Weaken', 5, 7, 'Wind', 'Team 7', 'reveal', 'On Reveal: all other cards here, on both sides, get -2 Combat Power.', { char: 'naruto', short: 'Naruto 4T' }),
  C('rasa', 'Rasa', 'Weaken', 3, 3, 'Wind', null, 'ongoing', 'Ongoing: whenever your opponent plays a card here, it gets -2 Combat Power.'),
  C('kakashid', 'Kakashi (Double Mangekyo)', 'Control', 4, 4, 'Lightning', 'Team 7', 'reveal', 'On Reveal: move the strongest enemy card here to another location.', { char: 'kakashi', short: 'Kaka DM' }),
  C('neji1', 'Neji (Part 1)', 'Control', 2, 2, null, 'Team Guy', 'reveal', 'On Reveal: switch off the Jutsu of the last card your opponent played here, if it costs 3 or less.', { char: 'neji', short: 'Neji P1' }),
  C('tenten1', 'Tenten (Part 1)', 'Ramp', 1, 1, null, 'Team Guy', 'reveal', 'On Reveal: the highest-Cost card in your hand costs 1 less.', { char: 'tenten', short: 'Tenten P1' }),
  C('narutol', 'Naruto (Kurama Link)', 'Ramp', 6, 9, 'Wind', 'Team 7', 'cost', 'Costs 1 less for each Chakra you left unspent last turn.', { char: 'naruto', short: 'Naruto KL' }),
  C('temari1', 'Temari (Part 1)', 'Move', 1, 1, 'Wind', 'Sand Siblings', 'reveal', 'On Reveal: the next card of yours that moves gets +2 Combat Power.', { char: 'temari', short: 'Temari P1' }),
  C('guyg', 'Guy (Eight Gates)', 'Move', 4, 5, null, 'Team Guy', 'activate', 'Activate: move to another location and destroy the strongest enemy card there. Then this is destroyed.', { char: 'guy', short: 'Guy EG' }),
];

// The name of each card's Jutsu, shown on the card and called out when it's used. Rename them here.
const JUTSU = {
  zetsu: 'Spore Jutsu', hidan: 'Jashin’s Immortality', konan: 'Paper Clone Jutsu', kakuzu: 'Earth Grudge Fear', deidara: 'Explosive Clay', pain: 'Almighty Push',
  kidomaru: 'Spider War Bow', kabuto: 'Dead Soul Jutsu', tayuya: 'Demon Flute: Chains of Fantasia', jirobo: 'Earth Dome Prison', kimimaro: 'Curse Mark of the Earth', orochimaru: 'Reanimation Jutsu',
  hanabi: 'Gentle Fist', hinata: 'Protective Eight Trigrams', neji: 'Eight Trigrams Sixty-Four Palms', sasuke: 'Chidori Stream', hiashi: 'Eight Trigrams Palm Rotation', madara: 'Perfect Susano’o',
  tenten: 'Twin Rising Dragons', sakura: 'Mystical Palm Jutsu', kakashi: 'Sharingan', jiraiya: 'Summoning Jutsu: Toad', hiruzen: 'Five Release: Great Combo Jutsu', tsunade: 'Creation Rebirth',
  konohamaru: 'Rasengan', naruto1: 'Shadow Clone Jutsu', shino: 'Parasitic Insect Jutsu', kiba: 'Man Beast Clone', kankuro: 'Puppet Master Jutsu', tobirama: 'Multi Shadow Clone Jutsu',
  shizune: 'Poison Fog', kurenai: 'Demonic Illusion: Tree Binding Death', sasori: 'Iron Sand Drizzle', itachi: 'Tsukuyomi', kisame: 'Samehada', hanzo: 'Salamander’s Poison Mist',
  ino: 'Mind Transfer Jutsu', shikamaru: 'Shadow Possession Jutsu', yamato: 'Wood Locking Wall', temari: 'Wind Scythe Jutsu', gaara: 'Shield of Sand', danzo: 'Cursed Tongue Eradication Seal',
  yugito: 'Two-Tails Chakra Cloak', bee: 'Eight-Tails Chakra Cloak', choji: 'Butterfly Mode', gaara1: 'Feigned Sleep Jutsu', narutok: 'Nine-Tails Chakra Transfer',
  chiyo: 'One’s Own Life Reincarnation', nagato: 'Samsara of Heavenly Life', sakon: 'Parasite Demon Demolition', suigetsu: 'Hydrification Jutsu', asuma: 'Flying Swallow', hashirama: 'Deep Forest Emergence',
  iruka: 'Academy Lesson', kakashim: 'Kamui Raikiri', sai: 'Super Beast Imitating Drawing', narutos: 'Shadow Clone Barrage', sasukem: 'Amaterasu', mei: 'Boil Release: Skilled Mist',
  zabuza: 'Hidden Mist Jutsu', kushina: 'Adamantine Sealing Chains', darui: 'Black Lightning', onoki: 'Particle Style: Atomic Dismantling', karin: 'Mind’s Eye of the Kagura', mu: 'Fission Jutsu',
  blackz: 'Will of Kaguya', roshi: 'Lava Style: Scorching Rocks', anko: 'Hidden Shadow Snake Hands', sasuke1: 'Curse Mark of Heaven', han: 'Steam Armor', utakata: 'Soap Bubble Ninjutsu', kurotsuchi: 'Quicklime Congealing Jutsu', yagura: 'Water Mirror Jutsu',
  jiraiyas: 'Sage Art: Frog Call', kabutos: 'Reanimation: Fallen Kage', chojuro: 'Hiramekarei', itachis: 'Totsuka Blade', mifune: 'Iaido', masked: 'Space-Time Barrier', karui: 'Cloud-Style Crescent Moon', narutosage: 'Sage Art: Rasenshuriken', fu: 'Hidden Scale Powder', minaton: 'Flying Thunder God',
  hidanb: 'Curse Jutsu: Death Possession', kakuzug: 'Five Hearts', kidomaruc: 'Spider War Bow: Terrible Split', tayuyac: 'Chains of Fantasia', hinatat: 'Twin Lion Fists', madarap: 'Susanoo: Complete Body', sakura1: 'Inner Sakura', tsunadeh: 'Hundred Healings', hashiramas: 'Wood Golem Jutsu', kiba1: 'Two-Headed Wolf',
  naruto4: 'Tailed Beast Bomb', rasa: 'Gold Dust Wave', kakashid: 'Kamui Shuriken', neji1: 'Sixty-Four Palms', tenten1: 'Weapon Scroll', narutol: 'Kurama Link', temari1: 'Sickle Weasel Jutsu', guyg: 'Night Guy',
  tobi: 'Whack-a-Mole Jutsu', obitot: 'Truth-Seeking Orbs', jugo: 'Sage Transformation', orochi8: 'Eight Branches Jutsu', akatsuchi: 'Stone Golem Jutsu', gengetsu: 'Steaming Danger Tyranny', ao: 'Byakugan Scouting', sakuras: 'Strength of a Hundred Seal', konana: 'Paper Person of God',
  sasorip: 'Iron Sand World Method', shinos: 'Parasitic Insects', kisamef: 'Samehada Fusion', shikamarus: 'Shadow Stitching', kaguya: 'Amenominaka', choji1: 'Calorie Control', naruto6: 'Six Paths Rasengan', sasuker: 'Amenotejikara', shisuis: 'Susanoo: Tsukumo',
  shisui: 'Body Flicker Jutsu', lee: 'Eight Inner Gates', haku: 'Crystal Ice Mirrors', minato: 'Flying Raijin Jutsu', guy: 'Daytime Tiger', obito: 'Kamui',
};
for (const c of CARDS) c.jutsu = JUTSU[c.id] || null;

// Roster order, the same as in Shinobi Showdown. Hiashi and Hanabi are new, so they follow Neji.
const ROSTER = `naruto1 narutos naruto4 narutosage narutok narutol naruto6 sasuke1 sasuke sasukem sasuker sakura1 sakura sakuras kakashi kakashim kakashid sai yamato hinata hinatat neji1 neji hiashi hanabi lee tenten1 tenten guy guyg kiba1 kiba shinos shino shikamarus shikamaru choji1 choji ino kurenai asuma gaara1 gaara temari1 temari kankuro chiyo orochimaru orochi8 kabuto kabutos jirobo kidomaru kidomaruc sakon tayuya tayuyac kimimaro zabuza haku anko danzo zetsu blackz kisame kisamef itachi itachis deidara hidan hidanb kakuzu kakuzug sasori sasorip konan konana nagato pain suigetsu jugo karin hashirama hashiramas tobirama hiruzen minato minaton tsunade tsunadeh jiraiya jiraiyas raikage bee darui karui mei rasa gengetsu chojuro ao yagura onoki kurotsuchi akatsuchi mu tobi masked obito obitot madara madarap kaguya fu utakata han roshi yugito hanzo iruka konohamaru kushina mifune shisui shisuis shizune`.split(' ');
for (const c of CARDS) c.no = ROSTER.indexOf(c.id) + 1;

// Transformed versions. They keep their team and nature and don't count as Summons.
const F = (id, from, name, power, short) => { const b = CARDS.find(c => c.id === from); return { ...b, id, name, short, power, kw: null, jutsu: null, text: '', form: from }; };
const FORMS = [F('kimimaro2', 'kimimaro', 'Curse Mark Kimimaro', 9, 'Kimimaro CM'), F('choji2', 'choji', 'Butterfly Choji', 8, 'Choji BM'), F('gaara2', 'gaara1', 'One-Tail Shukaku', 10, 'Shukaku'), F('lee2', 'lee', 'Gates Open Lee', 6, 'Lee GO'),
  F('roshi2', 'roshi', 'Four-Tails Son Goku', 7, 'Son Goku'), F('sasuke1c', 'sasuke1', 'Curse Mark Sasuke', 7, 'Sasuke CM'), F('kiba1w', 'kiba1', 'Two-Headed Wolf', 7, 'Wolf')];
// Summons: they can't go in a Bingo Book. trap = sits on the enemy side and never counts as that player's own card.
const T = (id, name, power, nature, extra) => ({ id, name, char: id, cost: null, power, nature, team: null, kw: null, text: '', token: true, ...extra });
const TOKENS = [
  T('zclone', 'Zetsu Clone', 2, 'Earth'), T('paper', 'Paper Clone', 2, 'Wind'), T('toad', 'Toad', 4, 'Fire'), T('sclone', 'Shadow Clone', 1, 'Wind', { short: 'Clone' }), T('insect', 'Insect', 1, null), T('akamaru', 'Akamaru', 3, 'Earth'),
  T('inkbird', 'Ink Bird', 2, 'Earth'), T('muclone', 'Mu Clone', 3, 'Earth'), T('edogen', 'Reanimated Gengetsu', 4, 'Water', { short: 'Gengetsu' }), T('edorasa', 'Reanimated Rasa', 4, 'Wind', { short: 'Rasa' }),
  T('crow', 'Crow', 2, null, { cost: 1 }), T('blackant', 'Black Ant', 2, null, { cost: 1 }), T('kazekage3', 'Third Kazekage', 5, null, { short: '3rd Kazekage' }), T('parasite', 'Parasite', -2, null, { trap: true, color: '#4a4a3a' }), T('wall', 'Wood Wall', 0, null, { trap: true, color: '#8a5a24' }), T('snake', 'Giant Snake', 3, null, { short: 'Snake' }),
];

const S = (id, name, tier, text, a, b) => ({ id, name, tier, text, a, b });
const STAGES = [
  S('leaf', 'Hidden Leaf Village', 'place', 'Cards here have +1 Combat Power.', '#5c9a45', '#2f5a34'),
  S('myoboku', 'Mount Myoboku', 'place', 'Summons here have +2 Combat Power.', '#7aa83a', '#3a6b5b'),
  S('rain', 'Hidden Rain Village', 'place', 'Cards here have -1 Combat Power.', '#5d7488', '#2b3a4c'),
  S('valley', 'Valley of the End', 'place', 'The first card each player plays here is destroyed.', '#3f8a94', '#29475c'),
  S('uchiha', 'Uchiha Hideout', 'place', 'On Reveal Jutsu happen twice here.', '#a8382f', '#3e1a24'),
  S('mist', 'Hidden Mist Village', 'place', 'On Reveal Jutsu don’t happen here.', '#7d97a3', '#435c6b'),
  S('hyuga', 'Hyuga Compound', 'place', 'Ongoing cards here have +2 Combat Power.', '#8f86b8', '#4b4672'),
  S('forest', 'Forest of Death', 'place', 'When this opens, add a 3-Combat Power Giant Snake to each side.', '#4a7a3a', '#1f3a26'),
  S('chunin', 'Chunin Exam Arena', 'place', 'Only cards that cost 1 to 3 can be played here.', '#b98a4a', '#6b4a2a'),
  S('training', 'Training Ground', 'place', 'If you play a card here, get +1 Chakra next turn.', '#6f9a4f', '#7a5a32'),
  S('office', 'Hokage’s Office', 'place', 'The first time you play a card here, draw a card.', '#c4562f', '#6f2a22'),
  S('kamui', 'Kamui Dimension', 'place', 'No cards can be played here after turn 4.', '#5a5678', '#24223a'),
  S('orochi', 'Orochimaru’s Hideout', 'place', 'After turn 4, each player returns one of their destroyed cards here at random.', '#7a5a8a', '#3a2a48'),
  S('fire', 'Land of Fire', 'place', 'Fire cards here have +2 Combat Power.', '#d8642c', '#7a2a1c'),
  S('suna', 'Hidden Sand Village', 'place', 'Cards here can’t be destroyed.', '#c99a4f', '#7a5230'),
  S('kumo', 'Hidden Cloud Village', 'place', 'Cards here that cost 5 or more have +3 Combat Power.', '#6d8fb5', '#3a4a6b'),
  S('iwa', 'Hidden Stone Village', 'place', 'Cards that move here get +2 Combat Power.', '#a8805a', '#5a4230'),
  S('iron', 'Land of Iron', 'place', 'Cards here with no Chakra Nature have +2 Combat Power.', '#8a9aa8', '#46525e'),
  S('ramen', 'Ichiraku Ramen', 'place', 'End of turn: the weakest card on each side here gets +1 Combat Power.', '#d2703a', '#7a2f22'),
  S('ryuchi', 'Ryuchi Cave', 'place', 'The first time you play a card here, discard a random card to give it +3 Combat Power.', '#6a7a4a', '#2f3a2a'),
  S('shikkotsu', 'Shikkotsu Forest', 'place', 'Cards here can’t be weakened.', '#5aa08a', '#2a5a52'),
  S('bridge', 'Great Naruto Bridge', 'mission', 'Mission: have the most cards here.', '#4f86a8', '#2c4f6b'),
  S('bell', 'Bell Test', 'mission', 'Mission: have the most members of one team here.', '#4f9a5a', '#2a5a3a'),
  S('summit', 'Five Kage Summit', 'mission', 'Mission: have the single strongest card here.', '#6a8ab0', '#39496b'),
  S('akatsuki', 'Akatsuki Hideout', 'mission', 'Mission: have the lowest Combat Power here, with at least one card.', '#8a2a2f', '#2a1218'),
  S('allied', 'Allied Shinobi Forces', 'mission', 'Mission: have cards from the most different teams here.', '#5a78a8', '#2f3f63'),
  S('trial', 'Mount Myoboku Trial', 'mission', 'Mission: have the most different Chakra Natures here.', '#8aa040', '#4a5a2a'),
];

const by = (...s) => CARDS.slice(0, 54).filter(c => s.includes(c.style)).map(c => c.id);   // the first five decks use the first set
// places = the deck's 3 preferred locations
const DECKS = [
  { id: 'destroy', name: 'Eternal Sacrifice', style: 'Destroy and Swarm', plan: 'Make cheap clones and insects, then destroy them for value and finish with Pain.', face: 'pain', places: ['orochi', 'myoboku', 'bridge'], cards: by('Destroy', 'Swarm') },
  { id: 'discard', name: 'Curse Mark', style: 'Discard and Ramp', plan: 'Throw Kimimaro away to transform him, and use extra Chakra to reach Orochimaru early.', face: 'orochimaru', places: ['training', 'office', 'summit'], cards: by('Discard', 'Ramp') },
  { id: 'ongoing', name: 'Eyes of the Clan', style: 'Ongoing and Move', plan: 'Stack Ongoing bonuses, then move Lee, Minato and Guy where they’re needed.', face: 'madara', places: ['hyuga', 'mist', 'leaf'], cards: by('Ongoing', 'Move') },
  { id: 'weaken', name: 'Shadow and Poison', style: 'Weaken and Control', plan: 'Shrink the enemy cards, hide your real strength and lock the location down.', face: 'itachi', places: ['rain', 'forest', 'kamui'], cards: by('Weaken', 'Control') },
  { id: 'reveal', name: 'Will of Fire', style: 'On Reveal and Swarm', plan: 'Chain On Reveal Jutsu, copy the best one with Kakashi and count your natures with Hiruzen.', face: 'kakashi', places: ['uchiha', 'office', 'trial'], cards: [...by('On Reveal'), 'naruto1', 'kabuto', 'kiba', 'kisame', 'yugito', 'temari'] },
  { id: 'rebirth', name: 'Forbidden Rebirth', style: 'Destroy and Discard', plan: 'Throw cards away and tear them down, then bring the best ones back with Nagato and Orochimaru.', face: 'nagato', places: ['orochi', 'valley', 'summit'], cards: ['sakon', 'zetsu', 'chiyo', 'kabuto', 'hidan', 'konan', 'suigetsu', 'kakuzu', 'tayuya', 'jirobo', 'nagato', 'orochimaru'] },
  { id: 'squad', name: 'Leaf Squad', style: 'Swarm and On Reveal', plan: 'Fill the board with clones and teammates, then lift them all with Asuma and Hashirama.', face: 'narutos', places: ['leaf', 'myoboku', 'bell'], cards: ['konohamaru', 'naruto1', 'hinata', 'iruka', 'shikamaru', 'asuma', 'sai', 'sakura', 'narutos', 'tobirama', 'hashirama', 'kakashim'] },
  { id: 'alliance', name: 'Shinobi Alliance', style: 'Control, Weaken and Move', plan: 'Shut down enemy Jutsu, wear their cards down and let Onoki finish the strongest one.', face: 'mei', places: ['chunin', 'kamui', 'bridge'], cards: ['shizune', 'shisui', 'haku', 'karin', 'yugito', 'zabuza', 'mu', 'darui', 'kushina', 'sasukem', 'mei', 'onoki'] },
  { id: 'beasts', name: 'Tailed Beasts', style: 'Destroy and Ongoing', plan: 'Group the Jinchuriki for their team bonus, and destroy your own cards to wake Son Goku.', face: 'roshi', places: ['valley', 'forest', 'orochi'], cards: ['zetsu', 'hidan', 'chiyo', 'fu', 'han', 'blackz', 'kakuzu', 'konan', 'roshi', 'utakata', 'yagura', 'nagato'] },
  { id: 'sages', name: 'Sage Arts', style: 'Swarm and Ramp', plan: 'Fill the board with Summons, let Karui make your biggest cards cheaper, then power everything up.', face: 'narutosage', places: ['myoboku', 'ramen', 'kumo'], cards: ['konohamaru', 'naruto1', 'shino', 'karui', 'kiba', 'yamato', 'gaara', 'narutos', 'narutosage', 'jiraiyas', 'kabutos', 'narutok'] },
  { id: 'rogues', name: 'Cursed Rogues', style: 'Discard, Weaken and Control', plan: 'Discard to set off Sasuke and Kimimaro, and shrink whatever your opponent plays.', face: 'itachis', places: ['ryuchi', 'kamui', 'rain'], cards: ['sakon', 'chojuro', 'kidomaru', 'kabuto', 'kurotsuchi', 'anko', 'sasuke1', 'mifune', 'tayuya', 'masked', 'kimimaro', 'itachis'] },
  { id: 'thunder', name: 'Flying Thunder', style: 'Move', plan: 'Keep your cards moving. Minato’s Nine-Tails form counts every move you make.', face: 'minaton', places: ['iwa', 'bridge', 'chunin'], cards: ['tenten', 'shisui', 'lee', 'haku', 'karin', 'mu', 'fu', 'temari', 'minato', 'guy', 'obito', 'minaton'] },
  { id: 'mist', name: 'Bloody Mist', style: 'Weaken and Control', plan: 'Wear enemy cards down, back your Water cards with Gengetsu, then finish with Kisame and Kaguya.', face: 'gengetsu', places: ['rain', 'akatsuki', 'kumo'], cards: ['haku', 'chojuro', 'shizune', 'ao', 'zabuza', 'shinos', 'gengetsu', 'kisame', 'yagura', 'mei', 'kisamef', 'kaguya'] },
  { id: 'puppets', name: 'Paper and Puppets', style: 'Swarm', plan: 'Flood every location with puppets and Paper Clones, then make them all stronger.', face: 'konana', places: ['myoboku', 'bridge', 'ramen'], cards: ['haku', 'chojuro', 'shisui', 'iruka', 'akatsuchi', 'kiba', 'sasorip', 'konana', 'raikage', 'minato', 'narutok', 'kabutos'] },
  { id: 'rampage', name: 'Ten-Tails Rampage', style: 'Destroy and Discard', plan: 'Feed cards to Ten-Tails Obito, and let Jugo throw your hand away to power up Orochimaru.', face: 'obitot', places: ['valley', 'ryuchi', 'orochi'], cards: ['sakon', 'zetsu', 'tobi', 'hidan', 'chiyo', 'kidomaru', 'sasuke1', 'suigetsu', 'jugo', 'kimimaro', 'obitot', 'orochi8'] },
  { id: 'heroes', name: 'War Heroes', style: 'Ramp, Move and On Reveal', plan: 'Save your Chakra early, keep Sasuke moving, and finish with Six Paths Naruto.', face: 'naruto6', places: ['kumo', 'iwa', 'leaf'], cards: ['choji1', 'shisui', 'iruka', 'haku', 'bee', 'shikamarus', 'sasuker', 'minato', 'shisuis', 'sakuras', 'raikage', 'naruto6'] },
  { id: 'immortals', name: 'Immortal Partners', style: 'Destroy', plan: 'Sacrifice Hidan to take an enemy down with him, and keep hitting Kakuzu so he grows.', face: 'kakuzug', places: ['forest', 'orochi', 'akatsuki'], cards: ['zetsu', 'hidan', 'tobi', 'konan', 'kakuzu', 'deidara', 'blackz', 'iruka', 'hidanb', 'kakuzug', 'obitot', 'nagato'] },
  { id: 'cursed', name: 'Cursed Sound', style: 'Discard', plan: 'Throw cards away with Tayuya and Jirobo. Kidomaru, Kimimaro and Suigetsu hit back when they’re discarded.', face: 'tayuyac', places: ['ryuchi', 'office', 'training'], cards: ['sakon', 'kidomaru', 'suigetsu', 'kidomaruc', 'jirobo', 'anko', 'haku', 'kimimaro', 'tayuyac', 'raikage', 'mei', 'orochimaru'] },
  { id: 'fortress', name: 'Perfect Fortress', style: 'Ongoing, Weaken and Control', plan: 'Build up one location and double it with Madara, while Rasa and Kakashi keep enemies out.', face: 'madarap', places: ['hyuga', 'uchiha', 'fire'], cards: ['hanabi', 'neji1', 'hinata', 'rasa', 'hinatat', 'neji', 'zabuza', 'gaara', 'kakashid', 'madarap', 'naruto4', 'madara'] },
  { id: 'legends', name: 'Genin to Legends', style: 'Swarm, Ramp and Move', plan: 'Start small and fill your side, then finish with Tsunade, Hashirama and Night Guy.', face: 'narutol', places: ['leaf', 'chunin', 'iwa'], cards: ['sakura1', 'tenten1', 'temari1', 'kiba1', 'lee', 'shisui', 'sai', 'guyg', 'narutos', 'tsunadeh', 'hashiramas', 'narutol'] },
];

// Art: drop a png, webp or jpg in public/img named after the card (hiashi.png, shadow-clone.png). Capitals, spaces and dashes don't matter.
// An uploaded png or jpg wins over the webp that ships with the game.
function art() {
  const key = s => s.toLowerCase().replace(/[^a-z0-9]/g, ''), files = {}, out = {};
  const rank = f => /\.webp$/i.test(f) ? 1 : /\.svg$/i.test(f) ? 0 : 2;
  for (const f of require('fs').readdirSync(require('path').join(__dirname, '../public/img'))) { const m = f.match(/^(.+)\.(png|webp|jpe?g|svg)$/i); if (!m) continue; const k = key(m[1]); if (!files[k] || rank(f) > rank(files[k])) files[k] = f; }
  for (const c of [...CARDS, ...FORMS, ...TOKENS]) { const o = [files[key(c.name)], files[c.id]].filter(Boolean).sort((a, b) => rank(b) - rank(a)); out[c.id] = o[0] || 'missing.svg'; }
  const natures = {}; for (const n of Object.keys(NATURES)) if (files[key(n)]) natures[n] = files[key(n)];
  const teams = {}; for (const [n, t] of Object.entries(TEAMS)) if (files[key(t.art)]) teams[n] = files[key(t.art)];
  const stages = {}; for (const s of STAGES) if (files[key(s.name)]) stages[s.id] = files[key(s.name)];   // a picture named after the location replaces the drawn symbol
  return { cards: out, natures, teams, stages };
}

// How each picture sits on its card, set in the framing studio. s = small card, f = full card.
// [x, y, zoom]: the point across the picture that sits in the middle (%), the picture's top edge (% of the window's height), and its height (% of the window's height).
// Locations use stage-<id>, with s = on a phone and f = on a computer: [x, y, zoom], where the picture always covers the location, x and y (%) say which part shows, and 100 is no zoom.
const FRAMES = require('./frames.json');
// home screen buttons: b = phone, d = computer. Until they're set in the framing studio they follow the small card, zoomed in to fill the button
for (const [id, f] of Object.entries(FRAMES)) if (!id.startsWith('stage-')) {
  const from = (k, down) => [f.s[0], ...[f.s[1] * k + down, f.s[2] * k].map(n => Math.round(n * 10) / 10)];
  f.b = f.b || from(1.7, 5); f.d = f.d || from(1.05, 2);
}

// what follows a colon starts with a capital: "On Reveal: Destroy..."
for (const c of [...CARDS, ...STAGES]) c.text = c.text.replace(/: ([a-z])/g, (_, x) => ': ' + x.toUpperCase());

const byId = {}; for (const c of [...CARDS, ...FORMS, ...TOKENS]) byId[c.id] = c;
const stageById = {}; for (const s of STAGES) stageById[s.id] = s;
const validDeck = d => Array.isArray(d) && d.length === RULES.deckSize && new Set(d).size === d.length && d.every(id => CARDS.some(c => c.id === id));
// a Bingo Book's preferred locations: up to 3 different ones, with one mission at most
const validPlaces = p => Array.isArray(p) && p.length <= RULES.places && new Set(p).size === p.length && p.every(id => typeof id === 'string' && Object.hasOwn(stageById, id)) && p.filter(id => stageById[id].tier === 'mission').length <= 1;
module.exports = { NATURES, TEAMS, RULES, RANKS, TEAM_BONUS, FRAMES, CARDS, FORMS, TOKENS, STAGES, DECKS, byId, stageById, validDeck, validPlaces, art };
