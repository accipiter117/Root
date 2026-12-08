// How-to-play cards for the Witcher ruleset: one per faction, covering setup, scoring, special
// rules, the turn, and tips for playing as and against them. Original wording, following Root's
// rules as this game plays them, in the Witcher ruleset's names.

export const GUIDES = {
  marquise: {
    title: 'Nilfgaard',
    tag: 'The Imperial Army',
    who: 'An occupying empire that holds the whole land from day one, then builds its way to victory.',
    setup: [
      'The Imperial Palace stands in Vizima.',
      'One soldier in every settlement of Temeria, Velen and Aedirn (south of the Pontar).',
      'A lumber camp, a forge and barracks, each in Vizima or next to it.',
      '38 soldiers, and up to 8 of each building.',
    ],
    score: [
      'Each building scores as you place it, and each one of a kind is worth more than the last (up to 6 VP for the eighth).',
      'Crafting.',
    ],
    rules: [
      ['Short wars', 'In a Short game (40 VP) your buildings cost a little more timber: 0, 1, 2, 3, 4, 4, 5, 5.'],
      ['Emperor\'s gold', 'As a deal once per Day, pay the Scoia\'tael a card to strike a building or token of Redania, the Church or the Guilds in one settlement. If they destroy one there before their next turn ends, they keep the card and score 1 VP; if not, it comes back to you. One open at a time. Emhyr armed the commandos to bleed the North from within.'],
      ['Imperial Palace', 'Only Nilfgaard may place pieces in Vizima. Whenever you lose soldiers in a settlement you may spend a card of that settlement\'s type to send them back to Vizima. The Palace is part of the city: it can never be destroyed, so this lasts all game.'],
    ],
    turn: {
      Dawn: ['Timber appears at every lumber camp.'],
      Day: [
        'Craft at your forges.',
        'Then take up to 4 actions, plus one more for each monster card you spend:',
        'Battle. March: up to two moves. Recruit: a soldier at every barracks (once a turn).',
        'Build where you rule, paying timber (0, 1, 2, 3, 3, 4, 4, 5) from connected settlements you rule.',
        'Forced Labour: spend a card matching a lumber camp\'s settlement for one more timber there.',
      ],
      Dusk: ['Draw a card, plus any draw bonus your barracks have unlocked. Discard down to 5.'],
    },
    as: [
      'Keep a connected chain of settlements you rule, or timber can\'t reach where you want to build.',
      'Spread your building across all three types; each one costs more timber than the last.',
      'The Palace can\'t fall, so Vizima is always yours to fall back on: lost soldiers keep coming home.',
    ],
    against: [
      'Break their chain of ruled settlements and timber stops flowing.',
      'Burn buildings: every one lost is points and production gone.',
      'Strike early, while they\'re spread thin. They get stronger every turn.',
      'The Imperial Palace can\'t be destroyed: Nilfgaard\'s lost soldiers will keep returning to Vizima, so make every kill count.',
    ],
  },
  eyrie: {
    title: 'Redania',
    tag: 'The Crown',
    who: 'A proud kingdom that does everything by royal Edict, and suffers a political coup when the Edict can\'t be kept.',
    setup: [
      'An outpost and 6 soldiers in Tretogor, and a soldier each in Rinde, Oxenfurt and Ard Carraigh, the capital of conquered Kaedwen.',
      '30 soldiers and 10 outposts.',
      'Choose a leader. Their two Royal Advisors start the Edict.',
    ],
    score: [
      'Every Dusk, by outposts on the map (0, 0, 1, 2, 3, 4, 4, 5, 5, 6, 6).',
      'Crafting, but only 2 VP an item (see Wartime Exports).',
    ],
    rules: [
      ['Crown\'s Authority', 'You win ties for rule wherever you have pieces.'],
      ['Wartime Exports', 'Cheap Nilfgaardian goods flood the markets and undercut Redanian craft: your crafted items score only 1 VP each (King Vizimir excepted).'],
      ['A New Seat', 'If you have no outposts at Dawn, place one with 3 soldiers in the settlement with the fewest pieces.'],
    ],
    turn: {
      Dawn: ['If your hand is empty, draw a card.', 'Add one to three cards to the Edict (at least one; up to two monster cards, the second only alongside a town, village or city card).'],
      Day: [
        'Craft at your outposts.',
        'Carry out every Edict card, column by column, left to right, each in a settlement of the card\'s type (monster cards: anywhere):',
        'Recruit a soldier at an outpost. Move from there. Battle there. Build an outpost where you rule and have none.',
      ],
      Dusk: ['Score your outposts, then draw a card plus any draw bonus your outposts have unlocked. Discard down to 5.'],
    },
    unrest: 'Political Coup. If you can\'t carry out an Edict card, the court turns on the crown: lose 1 VP for each monster card in the Edict (advisors included), discard the Edict except the advisors, your leader is overthrown and a new one takes the throne, then go straight to Dusk.',
    leaders: [
      ['King Vizimir', 'Crafted items score their full VP. Advisors: recruit, move.'],
      ['Dijkstra', 'Recruit places two soldiers. Advisors: recruit, battle.'],
      ['Philippa', '+1 hit when you attack. Advisors: move, battle.'],
      ['Radovid', '+1 VP for each building or token you remove in battle. Advisors: move, build.'],
    ],
    as: [
      'Grow the Edict slowly: every card must be carried out, every turn.',
      'Monster cards make the Edict flexible, but each one costs a VP if a coup comes.',
      'Your outposts are your score. Protect them first.',
    ],
    against: [
      'Read their Edict and clear the one settlement a card needs to force a coup.',
      'Destroy outposts: their Dusk score drops straight away.',
      'Ties go their way, so outnumber them instead of matching them.',
    ],
  },
  alliance: {
    title: 'Scoia\'tael',
    tag: 'The Insurgency',
    who: 'Elven and dwarven rebels who hide among the people, stir up insurgency, then rise up in force.',
    setup: ['Draw 3 cards as your Refugees.', '15 soldiers and 15 insurgency tokens. Dol Blathanna, the elves\' valley, is a fine place to start.'],
    score: [
      'Each insurgency token you place (0, 1, 1, 1, 2, 2, 2, 3, 3, 3, then 4 or 5 each up to 15).',
      'Crafting.',
    ],
    rules: [
      ['Emperor\'s gold', 'Nilfgaard may pay you a card to strike Redania, the Church or the Guilds in one settlement (a gold notice ringed in green marks it). Destroy one of their buildings or tokens there, in battle or by Uprising, before your next turn ends: you keep the card and score 1 VP.'],
      ['Guerrilla Warfare', 'When you defend, you use the higher die and the attacker the lower.'],
      ['Crushed insurgency', 'Every second insurgency token an enemy destroys is gone for good: your supply of 15 shrinks over a long war.'],
      ['Lost camps', 'When an enemy destroys one of your camps you lose 1 VP, plus 1 for every insurgent settlement of that camp\'s type.'],
      ['Reprisal', 'When anyone removes your insurgency or moves soldiers into an insurgent settlement, they must give you a matching card as a Refugee (moving in pays once per settlement per turn, however many times they march in). If they can\'t, you draw one.'],
      ['Hidden Network', 'Until you have a camp, you can keep at most 5 Refugees.'],
      ['Losing a camp', 'Discard every Refugee of that camp\'s type (and monster cards), and lose half your Commandos, rounded up.'],
    ],
    turn: {
      Dawn: [
        'Uprising: spend 2 Refugees matching an insurgent settlement with no camp of that type. Remove every enemy piece there, build a camp, place soldiers equal to your insurgent settlements of that type, and gain a Commando.',
        'Spread Insurgency: spend Refugees of a settlement\'s type (1 to 4, rising as you spread) to place a token next to your insurgency. One more where another faction has 3+ soldiers (Martial Law).',
      ],
      Day: ['Craft at your insurgency.', 'Mobilise: add a card to your Refugees.', 'Train: spend a card matching a camp to gain a Commando.'],
      Dusk: [
        'Each Commando gives one operation: move, battle, recruit at a camp, or organise (remove a soldier from a settlement without insurgency to place insurgency there and score it).',
        'Draw a card plus any draw bonus your camps have unlocked. Discard down to 5.',
      ],
    },
    as: [
      'Spread insurgency in quiet corners, away from big armies.',
      'Save your Uprising for a settlement where it wipes out something valuable.',
      'Commandos are your army\'s engine. Train whenever your camps allow.',
    ],
    against: [
      'Stamp out lone insurgency early, but each token removed hands them a card.',
      'Keep 3 soldiers in key settlements to make insurgency cost more there.',
      'Destroy a camp to cripple their Refugees and Commandos at once.',
    ],
  },
  vagabond: {
    title: 'The Witcher',
    tag: 'Monster hunter for hire',
    who: 'He belongs to no side, works for everyone, and is feared by all.',
    setup: [
      'Choose your witcher and start in Kaer Morhen with their gear.',
      '3 contracts are on offer; six ruins hide a satchel, a horse, a toolkit, a sword, a potion and a purse.',
    ],
    witchers: [
      ['Geralt', 'Horse, sign, crossbow, sword. Meditate: repair 3 items, then end Day.'],
      ['Ciri', 'Horse, sign, potion, sword. Light Fingers (her days with the Rats): take a random card from a player in your settlement.'],
      ['Vesemir', 'Horse, sign, satchel, toolkit. Old Hand: take a card matching your settlement from the discard pile.'],
    ],
    score: [
      'Working for factions, and finishing contracts (on the Northern Realms map each also pays a 1 VP fee).',
      'Exploring ruins: 1 VP each.',
      'Crafting.',
      '+1 VP for each piece you remove from a faction Hostile to you.',
    ],
    rules: [
      ['Witcher\'s Path', 'You move anywhere, whoever rules it, and you never rule settlements yourself.'],
      ['Roach', 'Once a turn, ride to a neighbouring settlement without exhausting a horse.'],
      ['The realm\'s protector', 'Every soldier anyone loses to a monster costs you 1 VP. Keep the monster count down, and take the contracts the factions post.'],
      ['Gear', 'Items are ready, exhausted or damaged. Hits on you damage items. Your hits are capped by undamaged swords; with none you\'re defenceless and take an extra hit. Each satchel lets you carry 2 more items, on top of 6.'],
      ['Reputation', 'Working for a faction moves you along their reputation track, scoring as you go. At the top you\'re Allied: you move and fight with their soldiers. Remove one of their soldiers and they turn Hostile: you score off them in battle, but entering settlements they rule costs an extra horse.'],
      ['New ruins', 'When a building is destroyed, there\'s a 1 in 5 chance it falls to ruin, with an item to find in the rubble.'],
    ],
    turn: {
      Dawn: ['Refresh 3 items, plus 2 more for each potion.', 'You may slip into a neighbouring space for free.'],
      Day: [
        'Exhaust items to act. Horse: move. Sword: battle. Sign: explore a ruin for an item. Crossbow: strike one piece. Toolkit: repair or craft.',
        'Any item: work for a faction (give a card of the settlement\'s type, take one of their crafted items).',
        'Two items: finish a contract in a settlement of its type, then draw 2 or score.',
        'Sign: your witcher\'s special action.',
      ],
      Dusk: ['In the wilds, rest and repair everything.', 'Draw a card plus one per purse, discard down to 5, then drop items over your limit.'],
    },
    as: [
      'Work for whoever is behind: it keeps the game close and builds your reputation.',
      'Explore ruins early. Those items are your engine, and new ruins appear as the war burns.',
      'Don\'t fight with spent gear. Damage snowballs fast.',
    ],
    against: [
      'Don\'t feed him easy reputation when he\'s close to winning.',
      'Attack when his items are exhausted. Every hit costs him actions.',
      'Watch for him taking sides with whoever is losing.',
    ],
  },
};

// Root's names for the same cards, so the guide can be read in either ruleset later.
// The campaign's new factions (the Continent only).
Object.assign(GUIDES, {
  guilds: {
    title: 'Novigrad Guilds', tag: 'The merchants', who: 'The merchant princes of the Free City and the Vivaldi Bank. They rarely need to fight: everyone else makes them rich by buying from them.',
    setup: ['A trading house and 3 sellswords in Novigrad, and 2 coin.'],
    score: ['Opening a trading house: 2, 3, 3 then 4 VP for each of a type.', 'Dividends at Dawn: 1 VP for every 2 coin you hold, once you own a trading house, up to 2 plus 1 for each trading house.', 'Crafting at trading houses.'],
    rules: [['Open books', 'Your hand is shown to everyone. It is your shop window.'], ['Services', 'Once a Day each, any faction may buy a card from your hand, Passage on the rivers for a turn, or a Vivaldi loan (two cards now, three back within two rounds, or 2 VP to you). They pay in soldiers from their supply, which you hold as takings.'], ['Waterborne', 'Your sellswords use the rivers as roads.'], ['Novigrad\'s walls', 'Your sellswords defending Novigrad deal one hit more.'], ['Protectionism', 'If nobody bought anything, the bank gives you 3 coin at Dawn.'], ['Losing a house', 'A trading house destroyed costs you coin.']],
    turn: { Dawn: ['Takings become coin (the soldiers go home). Score dividends.'], Day: ['Craft at trading houses, then spend 1 coin each to move, battle, recruit (by water or at a trading house) or draw, or 2 coin to open a trading house where your sellswords stand.'], Dusk: ['Set the price of your cards, draw 1 plus 1 for every 3 trading houses, discard down to 5.'] },
    as: ['Keep two coin at Dawn for every point your dividends can pay, and spend the rest: more trading houses raise the cap.', 'Spread trading houses along the rivers and coast.', 'Price cards so others can afford them: every sale is coin.'],
    against: ['Buying from them makes them richer; buy only what you need.', 'Burn trading houses: each costs them coin.'],
  },
  church: {
    title: 'Church of the Eternal Fire', tag: 'The zealots', who: 'The Hierarch\'s church, its witch hunters and its pyres. Its temples rule wherever they stand.',
    setup: ['A temple and 6 of the Faithful on Temple Isle.'],
    score: ['A new temple: 1, 1, 2, 2, 2 VP for each of a type.', 'Holding a rite: spend a card to score 1 VP for each temple of its type (up to 4).', 'Pyres: 1 VP whenever you burn insurgency or damage the Witcher\'s things.', 'Crafting at temples.'],
    rules: [['Holy ground', 'A temple rules its region, whoever has more soldiers there.'], ['Temples', 'In a new campaign a temple is a token: it takes no building space, and a region holds one at most.'], ['Martyrs', 'Faithful killed defending become witch hunters.'], ['The Heresy', 'Every card discarded feeds your ashes (in a new campaign, at most one from each other faction\'s turn). At Dawn the most common type there is the Heresy; the same two Dawns running is a Great Heresy, and conspiracies cost one hunter less.'], ['Conspiracies', 'In Heresy regions, for 2 witch hunters: Crusade (battle, or march out and battle), Convert (swap an enemy soldier for one of the Faithful), Purge (burn an enemy building and raise a temple).'], ['Sworn', 'Never at war with Redania; never at peace with the Scoia\'tael.']],
    turn: { Dawn: ['Name the Heresy, then run conspiracies.'], Day: ['Craft at temples. Reveal cards to build temples (where you rule) or recruit at a temple of the card\'s type; spend cards to hold rites or (monster cards) ordain witch hunters. Two pilgrimages move the Faithful.'], Dusk: ['Revealed cards come back; draw 1 plus 1 for every 3 temples.'] },
    as: ['A temple takes a region from any army: build them where others are thin.', 'Hold rites once you have two or more temples of a type.'],
    against: ['Burn temples: the region\'s rule comes back to the soldiers.', 'Discard the cards you don\'t mind them naming the Heresy.'],
  },
  mahakam: {
    title: 'Mahakam', tag: 'The dwarves', who: 'The dwarves under their Elder: mines, forges and trading halls, and a road under the map.',
    setup: ['A forge and a shaft at Mount Carbon, dwarves in Vergen and Mount Carbon, 2 in the Deep Halls.'],
    score: ['Only two things of your own score: building forges (1, 3, 4, 5 VP) and trading halls (2, 3, 4, 5 VP), and a crown for each elder won (2, 4 or 6 VP, once each).', 'Like everyone, you also score for removing enemy pieces, slaying monsters and crafting at trading halls.', 'The Banker pays gold, not points (1 for every trading hall each Dawn); the Elder gives one more action of any kind each Day.'],
    rules: [['The Deep Halls', 'Off the map, joined to every region with a shaft. Only Mahakam goes there.'], ['Shafts', 'Four, and only in the hills and mountains.'], ['The Council', 'Nine elders; each gives one more action every Day. Win one each Dusk by showing cards that match regions you rule.'], ['Price of Failure', 'Losing a forge or trading hall sends your dearest elder home.'], ['Sworn', 'Never at war with the Scoia\'tael.']],
    turn: { Dawn: ['Dwarves muster in the Deep Halls: 1, plus 1 for each forge.'], Day: ['Craft, then two assembly actions (move, rise from the Halls, go down, battle, recruit, build, dig a shaft), then each elder\'s action.'], Dusk: ['Win over an elder, draw 1 plus 1 for each trading hall.'] },
    as: ['Dig where you mean to fight: a shaft brings four dwarves up at once.', 'Guard your buildings: each one lost costs an elder.'],
    against: ['Hit forges and trading halls: the Council loses its best member, and a rebuilt hall is the only way they score again.'],
  },
  skellige: {
    title: 'Skellige', tag: 'The raiders', who: 'The clans of the Isles under their Jarl, with longships, berserkers and sagas.',
    setup: ['A longhall and the Jarl at Kaer Trolde, clansmen across the Isles.'],
    score: ['Tribute at Dusk: VP for regions you rule with no enemy pieces (two pay 1, up to 6 a turn).', 'A new longhall: 1, 1, 2, 2, 3, 3, 4, 4 VP.', 'Plunder: 1 VP for each item the Jarl takes.', 'Crafting at longhalls.'],
    rules: [['The Jarl', 'Counts as two soldiers for rule, fights as two more and can\'t be killed (he falls back to Kaer Trolde).'], ['Plunder', 'When the Jarl\'s battle removes an enemy building, take an item: weapons add to his Prowess, the rest to your Command.'], ['Longships', 'You sail free. Anyone in a pact with you does too.'], ['Raiders', 'Ports you hold with Raiders: anyone else setting sail from them pays you a card or fights the Raiders.'], ['Raiding fires', 'Each Dawn they may spread to a neighbouring region and burn a building there.'], ['Sworn', 'Never at peace with Nilfgaard.']],
    turn: { Dawn: ['Choose a mood, fires spread, recruit at longhalls.'], Day: ['Craft, then clan actions up to Command (move, battle, build a longhall, recruit, light a fire, set Raiders), then the Jarl advances up to Prowess times.'], Dusk: ['Tribute, draw, discard down to 5.'] },
    as: ['Hold the coast alone: tribute pays every turn.', 'Send the Jarl at buildings for plunder.'],
    against: ['Stand somewhere in his coastal regions: one enemy piece stops the tribute.', 'Buy a pact before sailing past the Isles.'],
  },  wildhunt: {
    title: 'The Wild Hunt', tag: 'The riders from beyond', who: 'Eredin and his spectral Red Riders, sailing Naglfar out of the frost for Ciri, taking slaves as they go.',
    setup: ['Eredin and 2 Red Riders on Spikeroog, Naglfar off its shore, 1 card.', '8 Red Riders and up to 6 Hounds. You play last in every round.'],
    score: ['Capturing Ciri: 3 VP every time.', 'Removing an enemy building or token: 1 VP, as for everyone.', 'You are not built to win yet: your work is to bleed the North and hunt Ciri.'],
    rules: [['Naglfar', 'Your one base, and it moves. Riders deploy only at Naglfar: ashore where it lies in a settlement, or aboard (up to 3) at sea or in the wilds. It flies, over land or sea: once a Day, for nothing, to a settlement next to it (by road, sea lane or across a wild) or into a neighbouring wild or sea lane. It carries up to 3. Dread arrival: sailing into a settlement it lands 1 hit on every enemy there. Each Dawn in a settlement its chains take a captive from every faction there. It can\'t be destroyed: a hit drives it into the wilds (1 VP).'], ['The Navigator\'s Portal', 'One action and one card of the destination\'s type: a Portal opens where your group stands (or at Naglfar for its crew and Eredin aboard) and they step out in any settlement on the map. No road or rule needed.'], ['Strong but few', 'A Red Rider counts as 2 in battle; Eredin counts as 3, takes the last 3 hits and is never killed: he routes to Naglfar (1 VP to whoever routs him).'], ['Hounds', 'A Rider who falls may leave a Hound (30%). Hounds fight as 1 and run two steps.'], ['Slaves', 'Soldiers you kill are dragged aboard Naglfar as slaves, up to 5 from any one faction, and stay hidden there until winter. Then the Navigator can send them out through a Portal (a card for each settlement) to fight as Red Riders (1 each). Cut down, or when winter ends, they go home. A faction about to lose soldiers to you as slaves may pay you a card instead, and they die as ordinary soldiers.'], ['Ciri', 'When Eredin fights where Ciri stands and lands a hit, he takes her (3 VP). She is held aboard Naglfar and escapes after 2 rounds, when winter ends, or when struck down. Once free she can\'t be taken again for 2 rounds, only the first capture each season scores, and the Navigator can\'t send Eredin straight onto her.'], ['Outsiders', 'You never rule, never deal, and monsters ignore you as you ignore them.']],
    turn: { Dawn: ['Naglfar takes a captive from every faction where it lies.'], Day: ['Four actions (six in winter): deploy 2 Riders at Naglfar, the Navigator\'s Portal, march, Hounds run, battle, sail Naglfar.'], Dusk: ['Draw 1 card (2 in winter). Discard down to 5.'] },
    as: ['Keep a card of each type in hand so the Navigator can strike anywhere.', 'Bleed big armies all year: every soldier you kill waits aboard Naglfar for winter.', 'Keep Eredin near Ciri and strike when she stands alone.'],
    against: ['Watch Naglfar: it is where new Riders appear.', 'In winter the slaves come out: keep your armies together.', 'Witchers deal one hit more to the Hunt.'],
  },
});
// The campaign (the Continent, 100 VP): what changes for the original four. guideHTML shows these
// in place of the Northern Realms setup when a campaign is on.
GUIDES.marquise.campaign = {
  setup: ['The Imperial Palace in Vizima, and a lumber camp, a forge and barracks, each in Vizima or a region beside it that you hold.', 'Garrisons across Temeria, Aedirn, Velen, Cintra and Verden: 4 soldiers in Vizima, 2 in Vengerberg and Cintra, 1 in each other region.', 'A timber at the Palace, so you can build on your first turn.', '60 soldiers, 20 timber and up to 12 of each building.'],
  score: ['Each building scores as you place it, by how many buildings you have in all, whatever the kind: one step up the track (0, 2, 2, 3, 4, 5, 5, 6, 6, 7, 7, 8 VP) for about every three buildings, so lumber camps, forges and barracks count alike.', 'Crafting.'],
  turn: ['5 actions every Day. Buildings cost 0, 1, 2, 2, then 3 timber from the fifth of a kind on.', 'Imperial forts: your soldiers defending a region with barracks or the Imperial Palace deal one hit more.'],
};
GUIDES.eyrie.campaign = {
  setup: ['An outpost and 5 soldiers in Tretogor, 3 soldiers in Ard Carraigh, and 2 each in Oxenfurt, Rinde, Baldhorn and Drakenborg.', '45 soldiers and 15 outposts.', 'Choose a leader. Their two Royal Advisors start the Edict.'],
  score: ['Every Dusk, by outposts on the map (0, 0, 1, 2, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 8).', 'Crafting.'],
  turn: ['Add one to three cards to the Edict each Dawn.', 'A Political Coup costs 1 VP for every monster card in the Edict, your two Royal Advisors included, so at least 2.'],
};
GUIDES.alliance.campaign = {
  setup: ['Choose where the uprising begins: Vergen, Dol Blathanna or Brokilon. Your first insurgency token goes there.', 'Soldiers: 2 in Vergen beside the dwarves, 1 each in Dol Blathanna, Brokilon, Loc Muinne, Flotsam and Novigrad, and one Commando to start.', 'Draw 3 cards as your Refugees.', '33 soldiers and 25 insurgency tokens.'],
  score: ['Each insurgency token you place: 0, 0, then 1 to 3 VP, rising slowly over the 25.', 'An Uprising scores at most 2 VP for the buildings it topples.', 'Crafting.'],
  turn: ['Reprisal comes only from removing insurgency, not from marching into it (seven other armies walk the map).', 'Organise at most once a turn: one soldier becomes an insurgency token.', 'A fourth camp, the monster camp: once a settlement\'s own type of camp stands, an Uprising in any other insurgent settlement can raise it instead, paid with 2 monster cards from your Refugees. It brings 3 soldiers and trains Commandos with monster cards.', 'You can hold 5 Refugees, plus 2 for each camp standing (13 at most); a lost camp lowers the limit at once.', 'Mahakam stand with you: an Uprising never harms their pieces, and one of their dwarves joins it.'],
};
GUIDES.vagabond.campaign = {
  setup: ['You start in Kaer Morhen.', 'Fourteen ruins across the Continent, each with an item.'],
  turn: ['You lose no points when other factions lose soldiers to monsters (the Northern Realms keep that rule).', 'In winter the Wild Hunt rides for you, harder if you play Ciri.'],
};
export const GUIDE_ORDER = ['marquise', 'eyrie', 'alliance', 'vagabond', 'guilds', 'church', 'mahakam', 'skellige', 'wildhunt'];
// The Wild Hunt (campaign winters), in every guide next to the monsters.
export const HUNT_GUIDE = [
  ['Omens', 'In the last round of autumn, rifts appear (four if Ciri is the Witcher). You see where, not what.'],
  ['Winter', 'Each winter round the oldest rift opens: Raid (Red Riders), White Frost (the region freezes), Abduction (a soldier and a card from each faction there) or Naglfar (2 hits to every soldier there). A new rift appears and the Riders ride for the Witcher. In the last round of winter, Eredin rides out.'],
  ['Fighting back', 'Riders and Eredin fight like monsters: a Red Rider is worth 1 VP (the Witcher 2), Eredin 4, and the Hunt withdraws when he falls. Expose a rift (a deal): spend a card of its type and name it; right closes it for 1 VP; wrong loses the card but shows everyone what the rift holds, so the next to try can\'t miss.'],
  ['Spring', 'The Hunt withdraws: Riders, Eredin and unopened rifts vanish and the frost thaws.'],
];

// Deals: the same for every faction, shown at the end of each guide. Each is once per Day.
export const DEALS_GUIDE = [
  ['Sell to the Witcher', 'If the Witcher is in one of your settlements, offer him one of your crafted items. If he buys, he pays you a card of his choice, and it counts as working for you (he moves up your reputation track).'],
  ['Post a bounty', 'Pay a card to put a contract on an enemy building or token in a settlement. If the Witcher destroys one of their buildings or tokens there before his next turn ends, he takes the payment and 2 VP, and the job doesn\'t make that faction Hostile to him. Unclaimed, the card comes back to you.'],
  ['Emperor\'s gold (Nilfgaard only)', 'Nilfgaard may pay the Scoia\'tael a card to strike a building or token of Redania, the Church or the Guilds in one settlement. If the Scoia\'tael destroy one there before their next turn ends, they keep the card and score 1 VP. Unclaimed, the card comes back. Only one open at a time, and never against an ally of the Scoia\'tael.'],
  ['Monster contract', 'Pay a card to put a contract on a monster anywhere on the map. If the Witcher slays it before his next turn ends, he takes the payment, the monster\'s usual VP and 1 VP more. If someone else kills it first, or he doesn\'t come, the card comes back to you.'],
  ['Truce', 'Give a card to a faction near you for a truce until your next turn: neither of you may attack the other. You can also pay off the Witcher this way, if he\'s in or next to one of your settlements, which is a good answer to a bounty on you.'],
  ['Safe conduct', 'The Witcher\'s version: he gives a card to a faction in his settlement for the same kind of pact.'],
  ['Oathbreaking', 'Attacking while a pact stands breaks it: the attacker loses 2 VP, and if the Witcher was part of it, that side turns Hostile.'],
];

// Alliances (campaign, from Dec 2026): shown after the deals.
export const ALLIANCE_GUIDE = [
  ['Signing', 'Once a Day, offer an alliance to any faction that isn\'t your sworn enemy, if neither of you already has one. If they accept, you each pay a card.'],
  ['What it does', 'Allies never attack each other (an ally\'s Uprising passes them by), each may march through the other\'s lands as if they ruled them, an ally of Skellige sails free, and an ally of the Scoia\'tael pays no Reprisal for marching in.'],
  ['Sharing the win', 'If one ally wins, the other wins with them, as long as they are within 10 VP of the winner.'],
  ['Breaking it', 'It lasts until one side breaks it, once a Day as a deal: the breaker loses 3 VP and may attack straight away. Bots break an alliance with an ally running away with the game.'],
];

// Monsters: the same for every faction, shown after the deals.
export const MONSTER_GUIDE = [
  ['Where they come from', 'Every soldier who falls in a battle between two armies has about a one in three chance of drawing a monster to that settlement. From round 3, unexplored ruins can also breed one at the start of each round. There is never more than one monster in a settlement, or more than five on the map.'],
  ['What they do', 'At the start of your turn, each monster where you have soldiers attacks: nekkers, ghouls and drowners kill one soldier, a water hag or fleder kills two. Every soldier a monster kills costs you 1 VP. Monsters only kill soldiers, never buildings.'],
  ['Slaying them', 'Attack a monster with your normal battle action. You roll two dice as usual and keep the higher; the monster deals the lower, up to 1 (or 2 for a hag or fleder). A nekker, ghoul or drowner takes 1 hit to kill and is worth 1 VP; a water hag or fleder takes 2 and is worth 2 VP. Hits on a big one stay until it dies.'],
  ['Lairs in the wilds', 'Some monsters live away from the settlements: packs of nekkers and ghouls in the forests, drowners and water hags in the wet country, griffins and flocks of harpies by the mountains and cliffs and, on the campaign map, sirens and sea serpents out by the shipping lanes. They never leave their lair or attack anyone. Only the Witcher goes after them: from a settlement next to the wild, Hunt (a horse and a sword) takes him in and starts the fight, and once he is there he can fight again with a sword or leave by horse. Sea beasts he hunts from a port at either end of their lane. They pay the usual points per monster slain (1 for a harpy, 2 for a siren, 3 for a griffin, 4 for a sea serpent), and a new lair appears each season while there are fewer than at the start. Hover over one to see what it is.'],
  ['Loners and the sea serpent', 'Most monsters gather in packs: another nekker or ghoul drawn to the same place joins the pack, and the pack strikes once for each of them. Water hags, fleders, griffins and sea serpents keep to themselves: when another would come, the one already there grows fiercer instead and deals one more hit (two at most). In the campaign a sea serpent can rise in a port, in the water off the settlement. Anyone can fight it; an army needs three hits to kill it, the Witcher only two.'],
  ['Seasons', 'The year turns every 2 rounds: spring, summer, autumn, winter, then spring again. The banner and the turn bar say which it is. In autumn and winter the nights are long and monsters come twice as often, from fallen soldiers and from ruins alike.'],
  ['The Witcher', 'This is his trade: every monster hit aimed at him is one fewer, so a common monster can\'t hurt him at all. Soldiers he kills never draw monsters. But the realm holds him to account: every soldier anyone loses to a monster costs the Witcher 1 VP as well.'],
];

// How the game is won, shown at the top of every guide.
export const WIN_GUIDE = 'First to 35 VP wins.';
