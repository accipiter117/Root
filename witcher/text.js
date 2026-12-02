// The Witcher ruleset's words: card names, faction pieces, leaders, Geralt's styles, contracts,
// forests and the rules terms. Effects stay exactly as in Root; only names and wording change.
// theme.js applies these to the shared data tables, and tx() swaps the terms in shown text.

// Card names by CARD_INFO key. Effects are unchanged.
export const CARD_NAMES = {
  ambush: 'Ambush!',
  dominance: 'Dominance',
  // lasting effects
  armorers: 'Mahakam Armourers', // ignore rolled hits
  sappers: 'Dwarven Sappers', // defender's extra hit
  brutal_tactics: 'Scorched Earth', // attacker's extra hit, defender scores
  royal_claim: 'Claim to the Throne',
  stand_and_deliver: 'Highway Robbery',
  tax_collector: 'Tax Collector',
  command_warren: 'War Council',
  better_burrow_bank: 'Vivaldi Bank',
  cobbler: 'Forced March',
  scouting_party: 'Forward Scouts',
  codebreakers: 'Spy Network',
  // items
  birdy_bindle: "Traveller's Pack",
  woodland_runners: 'Fresh Horses',
  arms_trader: 'Arms Dealer',
  crossbow: 'Crossbow',
  gently_used_knapsack: 'Second-hand Satchel',
  root_tea: 'Swallow Potion',
  travel_gear: 'Riding Gear',
  protection_racket: 'Novigrad Racket',
  foxfolk_steel: 'Mahakam Steel',
  anvil: 'Dwarven Anvil',
  smugglers_trail: "Smuggler's Route",
  a_visit_to_friends: 'Borrowed Horse',
  bake_sale: 'Gwent Winnings',
  mouse_in_a_sack: 'Saddlebags',
  investments: 'Guild Investments',
  sword: 'Steel Sword',
  // favours
  favor_of_the_foxes: 'Town Militia',
  favor_of_the_rabbits: 'Village Mob',
  favor_of_the_mice: 'City Guard',
};

// Effect text where the Root wording names a suit's animals. Others come through tx().
export const CARD_TEXT = {
  favor_of_the_foxes: 'Remove all enemy pieces in town settlements.',
  favor_of_the_rabbits: 'Remove all enemy pieces in village settlements.',
  favor_of_the_mice: 'Remove all enemy pieces in city settlements.',
  dominance: 'At 10+ VP, play during the Day to stop scoring points: win by ruling 3 settlements of this type (monsters: two opposite corners) at the start of your Dawn.',
};

// Redania's leaders (the Eyrie's), each matched to the Root leader that suits them best.
// The advisors each one brings (the leader's two Decree cards) are unchanged.
export const LEADERS = {
  builder: { name: 'King Vizimir', text: 'A wealthy, steady king who fills the treasury: crafted items score their full VP.' }, // advisors recruit and move
  charismatic: { name: 'Dijkstra', text: 'The spymaster pays for every blade he can find: recruit places two warriors.' }, // recruit and battle
  commander: { name: 'Philippa', text: 'Sorceress and strategist, her spells strike first: deal an extra hit as attacker.' }, // move and battle
  despot: { name: 'Radovid', text: 'Witch hunts and pyres: +1 VP when you remove a building or token in battle.' }, // move and build
};

// The Witcher's characters (the Vagabond's) and their specials.
export const CHARACTERS = {
  thief: { name: 'Ciri', special: 'Light Fingers (her days with the Rats): take a random card from a player in your settlement.' },
  tinker: { name: 'Vesemir', special: 'Old Hand: take a card matching your settlement from the discard pile.' },
  ranger: { name: 'Geralt', special: 'Meditate: repair 3 items, then end Day.' },
};

// Quests become witcher contracts. Root name: Witcher name (same items needed).
export const CONTRACTS = {
  Errand: 'Deliver a Potion',
  Fundraising: 'Settle a Debt',
  'Give a Speech': 'Lift a Curse',
  'Logistics Help': 'Find the Missing',
  'Repair a Shed': 'Mend the Bridge',
  Escort: 'Escort a Merchant',
  'Expel Bandits': 'Drive off Bandits',
  'Fend off a Bear': 'Hunt a Griffin',
  'Guard Duty': 'Clear a Nekker Nest',
};

// The forests between settlements, by forest id.
export const FOREST_NAMES = ['Kaedwen Pinewoods', 'Tretogor Woods', 'Pontar Valley', 'Velen Marshes', 'Sodden Hills', 'Vizima Woods', 'Mahakam Foothills'];

// Items: what the Witcher carries and crafters make.
export const ITEMS = { boot: 'horse', sword: 'sword', crossbow: 'crossbow', hammer: 'toolkit', torch: 'sign', tea: 'potion', coin: 'purse', bag: 'satchel' };

// Card kinds on the card face (also swapped in shown text, see TERMS).
export const KINDS = { Stone: 'Lasting', Paper: 'One-off' };

export const TITLE = 'Northern Realms';

// Rules words in shown text, most specific first. Applied after faction and suit names.
const w = (root, witcher) => [new RegExp(`\\b${root}\\b`, 'g'), witcher];
export const TERMS = [
  // phases
  w('In Birdsong', 'At Dawn'), w('in Birdsong', 'at Dawn'), w('In Daylight', 'During the Day'), w('in Daylight', 'during the Day'),
  w('In Evening', 'At Dusk'), w('in Evening', 'at Dusk'), w('each Evening', 'each Dusk'),
  w('Birdsong', 'Dawn'), w('birdsong', 'dawn'), w('Daylight', 'Day'), w('daylight', 'day'), w('Evening', 'Dusk'), w('evening', 'dusk'),
  // items (before other words, so "a pot of tea" reads well)
  [/\ba pot of tea\b/g, 'a potion'], w('teas', 'potions'), w('tea', 'potion'), w('Tea', 'Potion'),
  w('boots', 'horses'), w('boot', 'horse'), w('Boots', 'Horses'), w('Boot', 'Horse'),
  w('torches', 'signs'), w('torch', 'sign'), w('Torch', 'Sign'),
  w('coins', 'purses'), w('coin', 'purse'), w('Coin', 'Purse'),
  w('bags', 'satchels'), w('bag', 'satchel'), w('Bag', 'Satchel'),
  w('hammers', 'toolkits'), w('hammer', 'toolkit'), w('Hammer', 'Toolkit'),
  // Nilfgaard's pieces
  w('sawmills', 'lumber camps'), w('sawmill', 'lumber camp'), w('Sawmills', 'Lumber camps'), w('Sawmill', 'Lumber camp'),
  w('workshops', 'forges'), w('workshop', 'forge'), w('Workshops', 'Forges'), w('Workshop', 'Forge'),
  w('recruiters', 'barracks'), w('recruiter', 'barracks'), w('Recruiters', 'Barracks'), w('Recruiter', 'Barracks'),
  w('wood', 'timber'), w('Wood', 'Timber'),
  w('Field Hospitals', 'Imperial Palace'), w('the Keep', 'the Imperial Palace'), w('Keep', 'Imperial Palace'),
  w('Overwork', 'Forced Labour'), w('overwork', 'forced labour'),
  // Redania's
  [/\ba roost\b/g, 'an outpost'], [/\bA roost\b/g, 'An outpost'], [/\ban officer\b/g, 'a commando'], [/\bAn officer\b/g, 'A commando'],
  w('roosts', 'outposts'), w('roost', 'outpost'), w('Roosts', 'Outposts'), w('Roost', 'Outpost'),
  w('Decree', 'Edict'), w('decree', 'edict'), w('Turmoil', 'Unrest'), w('turmoil', 'unrest'),
  w('Loyal Viziers', 'Royal Advisors'), w('Loyal Vizier', 'Royal Advisor'), w('viziers', 'advisors'), w('vizier', 'advisor'), w('Viziers', 'Advisors'), w('Vizier', 'Advisor'),
  [/\bcrown the (Builder|Charismatic|Commander|Despot|King Vizimir|Dijkstra|Philippa|Radovid)\b/g, (m, n) => `now answer to ${LEADERS[{ Builder: 'builder', Charismatic: 'charismatic', Commander: 'commander', Despot: 'despot' }[n]]?.name || n}`],
  w('Builder', 'King Vizimir'), w('Charismatic', 'Dijkstra'), w('Commander', 'Philippa'), w('Despot', 'Radovid'),
  // the Scoia'tael's
  w('bases', 'camps'), w('base', 'camp'), w('Bases', 'Camps'), w('Base', 'Camp'),
  w('supporters', 'refugees'), w('supporter', 'refugee'), w('Supporters', 'Refugees'), w('Supporter', 'Refugee'),
  w('sympathetic', 'insurgent'), w('Sympathetic', 'Insurgent'), w('sympathy', 'insurgency'), w('Sympathy', 'Insurgency'),
  [/\ba revolt\b/g, 'an uprising'], [/\brevolts? in\b/g, 'rise up in'], w('revolts', 'uprisings'), w('revolt', 'uprising'), w('Revolts', 'Uprisings'), w('Revolt', 'Uprising'),
  w('Outrage', 'Reprisal'), w('outrage', 'reprisal'),
  w('officers', 'commandos'), w('officer', 'commando'), w('Officers', 'Commandos'), w('Officer', 'Commando'),
  // the Witcher's
  w('quests', 'contracts'), w('quest', 'contract'), w('Quests', 'Contracts'), w('Quest', 'Contract'),
  w('Thief', 'Ciri'), w('Tinker', 'Vesemir'), w('Ranger', 'Geralt'),
  [/\bhides out\b/g, 'meditates'], w('Hideout', 'Meditate'), w('Day Labor', 'Old Hand'), w('Steal', 'Light Fingers'),
  w('aids', 'works for'), w('aiding', 'working for'), w('aid', 'work for'), w('Aid', 'Work for'),
  w('relationships', 'reputation'), w('relationship', 'reputation'), w('Relationship', 'Reputation'),
  w('forms a coalition with', 'takes sides with'), w('Form a coalition', 'Take sides'), w('form a coalition', 'take sides'), w('coalition', 'side'), w('Coalition', 'Sides'),
  [/\b[Tt]he (Ciri|Vesemir|Geralt)\b/g, '$1'],
  // suits in the plural
  w('birds', 'monster cards'), w('Birds', 'Monster cards'), w('foxes', 'towns'), w('rabbits', 'villages'), w('mice', 'cities'),
  // the map
  w('clearings', 'settlements'), w('clearing', 'settlement'), w('Clearings', 'Settlements'), w('Clearing', 'Settlement'),
  [/\bForest ([A-G])\b/g, (_, l) => FOREST_NAMES[l.charCodeAt(0) - 65]],
  w('the woods', 'the wilds'), w('Woodland', 'the North'),
  w('Favor', 'Favour'), w('favor', 'favour'), [/\bof that suit\b/g, 'of that type'],
  w('warriors', 'soldiers'), w('warrior', 'soldier'), w('Warriors', 'Soldiers'), w('Warrior', 'Soldier'),
  // card kinds
  w('Stones', 'Lasting cards'), w('Stone', 'Lasting'), w('Paper', 'One-off'),
];
