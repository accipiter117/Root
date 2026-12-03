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
      ['Imperial Palace', 'Only Nilfgaard may place pieces in Vizima. While the Palace stands, whenever you lose soldiers in a settlement you may spend a card of that settlement\'s type to send them back to Vizima. If the Palace is destroyed it never returns, and you lose this for the rest of the game.'],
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
      'Guard Vizima. Losing the Palace costs you your reinforcements for good.',
    ],
    against: [
      'Break their chain of ruled settlements and timber stops flowing.',
      'Burn buildings: every one lost is points and production gone.',
      'Strike early, while they\'re spread thin. They get stronger every turn.',
      'Take the Imperial Palace and they can no longer bring soldiers back.',
    ],
  },
  eyrie: {
    title: 'Redania',
    tag: 'The Crown',
    who: 'A proud kingdom that does everything by royal Edict, and falls into unrest when the Edict can\'t be kept.',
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
      ['Wartime Exports', 'Cheap Nilfgaardian goods flood the markets and undercut Redanian craft: your crafted items score only 2 VP each (King Vizimir excepted).'],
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
    unrest: 'If you can\'t carry out an Edict card: lose 1 VP for each monster card in the Edict (advisors included), discard the Edict except the advisors, your leader falls and you choose a new one, then go straight to Dusk.',
    leaders: [
      ['King Vizimir', 'Crafted items score their full VP. Advisors: recruit, move.'],
      ['Dijkstra', 'Recruit places two soldiers. Advisors: recruit, battle.'],
      ['Philippa', '+1 hit when you attack. Advisors: move, battle.'],
      ['Radovid', '+1 VP for each building or token you remove in battle. Advisors: move, build.'],
    ],
    as: [
      'Grow the Edict slowly: every card must be carried out, every turn.',
      'Monster cards make the Edict flexible, but each one costs a VP in unrest.',
      'Your outposts are your score. Protect them first.',
    ],
    against: [
      'Read their Edict and clear the one settlement a card needs to force unrest.',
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
      'Working for factions, and finishing contracts (each also pays a 1 VP fee).',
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
      ['Taking sides', 'At 10+ VP you can play a Dominance card to join the faction in last place. You stop scoring and win or lose with them.'],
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
export const GUIDE_ORDER = ['marquise', 'eyrie', 'alliance', 'vagabond'];

// Deals: the same for every faction, shown at the end of each guide. Each is once per Day.
export const DEALS_GUIDE = [
  ['Sell to the Witcher', 'If the Witcher is in one of your settlements, offer him one of your crafted items. If he buys, he pays you a card of his choice, and it counts as working for you (he moves up your reputation track).'],
  ['Post a bounty', 'Pay a card to put a contract on an enemy building or token in a settlement. If the Witcher destroys one of their buildings or tokens there before his next turn ends, he takes the payment and 2 VP, and the job doesn\'t make that faction Hostile to him. Unclaimed, the card comes back to you.'],
  ['Monster contract', 'Pay a card to put a contract on a monster anywhere on the map. If the Witcher slays it before his next turn ends, he takes the payment, the monster\'s usual VP and 1 VP more. If someone else kills it first, or he doesn\'t come, the card comes back to you.'],
  ['Truce', 'Give a card to a faction near you for a truce until your next turn: neither of you may attack the other. You can also pay off the Witcher this way, if he\'s in or next to one of your settlements, which is a good answer to a bounty on you.'],
  ['Safe conduct', 'The Witcher\'s version: he gives a card to a faction in his settlement for the same kind of pact.'],
  ['Oathbreaking', 'Attacking while a pact stands breaks it: the attacker loses 2 VP, and if the Witcher was part of it, that side turns Hostile.'],
];

// Monsters: the same for every faction, shown after the deals.
export const MONSTER_GUIDE = [
  ['Where they come from', 'Every soldier who falls in a battle between two armies has about a one in three chance of drawing a monster to that settlement. From round 3, unexplored ruins can also breed one at the start of each round. There is never more than one monster in a settlement, or more than five on the map.'],
  ['What they do', 'At the start of your turn, each monster where you have soldiers attacks: nekkers, ghouls and drowners kill one soldier, a water hag or fleder kills two. Every soldier a monster kills costs you 1 VP. Monsters only kill soldiers, never buildings.'],
  ['Slaying them', 'Attack a monster with your normal battle action. You roll two dice as usual and keep the higher; the monster deals the lower, up to 1 (or 2 for a hag or fleder). A nekker, ghoul or drowner takes 1 hit to kill and is worth 1 VP; a water hag or fleder takes 2 and is worth 2 VP. Hits on a big one stay until it dies.'],
  ['Seasons', 'The year turns every 2 rounds: spring, summer, autumn, winter, then spring again. The banner and the turn bar say which it is. In autumn and winter the nights are long and monsters come twice as often, from fallen soldiers and from ruins alike.'],
  ['The Witcher', 'This is his trade: every monster hit aimed at him is one fewer, so a common monster can\'t hurt him at all. Soldiers he kills never draw monsters. But the realm holds him to account: every soldier anyone loses to a monster costs the Witcher 1 VP as well.'],
];

// How the game is won, shown at the top of every guide.
export const WIN_GUIDE = 'First to 35 VP wins. Or, at 10+ VP, play a Dominance card in your Day: you stop scoring, and win if you rule 4 settlements of its type (Monsters: two opposite corners) at the start of your Dawn.';
