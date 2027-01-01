// Everything here is invented sample data. Never present it as real prices.

export type KnownShopId = 'fairprice' | 'shengsiong' | 'giant' | 'coldstorage' | 'donki' | 'ustars';
/** One of the shops that have a drawing, or the name of any other shop on a real receipt. */
export type ShopId = KnownShopId | (string & {});

export interface Shop {
  id: ShopId;
  name: string;
  colour: string;
}

/** The order here is also the order shops are listed in. */
export const SHOPS: readonly (Shop & { id: KnownShopId })[] = [
  { id: 'fairprice', name: 'FairPrice', colour: '#6FA8F5' },
  { id: 'shengsiong', name: 'Sheng Siong', colour: '#FFD34E' },
  { id: 'giant', name: 'Giant', colour: '#8FDDB4' },
  { id: 'coldstorage', name: 'Cold Storage', colour: '#FF9D6B' },
  { id: 'donki', name: 'Don Don Donki', colour: '#B79CF0' },
  { id: 'ustars', name: 'U Stars', colour: '#5FC4C0' },
];

/** In place of the shop, when a real receipt does not say it. It is no place to visit, so it is never on the map. */
export const NO_SHOP = 'Shop?';

/** A shop the app has no drawing for is plain, with its own name. */
export const shop = (id: ShopId): Shop => SHOPS.find(s => s.id === id) ?? { id, name: id, colour: '#DCC3A1' };

/** The animals a shopper can be, with what they cost in coins. Everybody has the dog. */
export const ANIMALS = { dog: 0, cat: 60, rabbit: 90, otter: 120, panda: 200, penguin: 300 };
export type AnimalId = keyof typeof ANIMALS;
export const ANIMAL_IDS = Object.keys(ANIMALS) as AnimalId[];

/** The games, with what they cost in coins. Each is paid once. */
export const GAMES = {
  catch: { name: 'Catch!', price: 30 },
  tower: { name: 'Tall tower', price: 80 },
  chop: { name: 'Chop chop!', price: 100 },
  durians: { name: 'Durian down!', price: 150 },
};
export type GameId = keyof typeof GAMES;
export const GAME_IDS = Object.keys(GAMES) as GameId[];
export const isGame = (v: unknown): v is GameId => GAME_IDS.some(id => id === v);

/** What hangs over the coin jar: an animal and a game in turn, as long as there are games. */
export type PrizeId = AnimalId | GameId;
export const PRIZE_IDS: PrizeId[] = ANIMAL_IDS.flatMap((id, i): PrizeId[] => [id, ...GAME_IDS.slice(i, i + 1)]);
export const priceOfPrize = (id: PrizeId) => (isGame(id) ? GAMES[id].price : ANIMALS[id]);

type Prices = Partial<Record<ShopId, number>>;

/** A price nobody has seen for a while, with the day it was last seen, YYYY-MM-DD. */
type OldPrices = Partial<Record<ShopId, { price: number; seen: string }>>;

interface Product {
  printed: string;
  name: string;
  prices: Prices;
  old?: OldPrices;
}

/**
 * One price for each product at each shop, in cents, like all money here.
 * Every receipt is made from this list, so two of them can never disagree.
 * `printed` is what the receipt says, and `name` is the exact product with its brand and size.
 */
export const PRODUCTS = {
  rice: { printed: 'SongHe Rice 5kg', name: 'SongHe Thai Rice 5kg', prices: { fairprice: 1490, shengsiong: 1410, giant: 1500, coldstorage: 1510 } },
  eggs: { printed: 'S.Choon Eggs 30s', name: 'Seng Choon Eggs 30s', prices: { fairprice: 890, shengsiong: 890, giant: 850, coldstorage: 930 } },
  kopi: { printed: 'Owl Kopi-O 30s', name: 'Owl Kopi-O 30s', prices: { fairprice: 780, shengsiong: 750, giant: 780, donki: 820, ustars: 800 } },
  milk: { printed: 'Meiji Milk 2L', name: 'Meiji Fresh Milk 2L', prices: { fairprice: 695, shengsiong: 670, giant: 705, coldstorage: 730, donki: 720 } },
  towel: { printed: 'Scott Towel 8s', name: 'Scott Kitchen Towel 8s', prices: { fairprice: 690, shengsiong: 690, giant: 670, donki: 720 } },
  bread: { printed: 'Gardenia White', name: 'Gardenia White Bread 400g', prices: { fairprice: 295, shengsiong: 295, giant: 310, coldstorage: 330, ustars: 315 } },
  bananas: { printed: 'Dole Bananas', name: 'Dole Bananas', prices: { fairprice: 230, shengsiong: 240, giant: 230, donki: 270 } },
  tofu: { printed: 'Unicurd Tofu', name: 'Unicurd Silken Tofu 300g', prices: { fairprice: 125, shengsiong: 130, coldstorage: 150, donki: 145 } },
  oil: { printed: 'Knife Oil 2L', name: 'Knife Cooking Oil 2L', prices: { fairprice: 845, shengsiong: 820, giant: 860, coldstorage: 890 } },
  noodles: { printed: 'Koka Noodles 5s', name: 'Koka Chicken Noodles 5s', prices: { fairprice: 305, shengsiong: 285, giant: 310, coldstorage: 330, donki: 325, ustars: 330 } },
  chicken: { printed: 'Chicken 1.2kg', name: 'Fresh Whole Chicken 1.2kg', prices: { fairprice: 790, shengsiong: 750, giant: 795, coldstorage: 850 } },
  apples: { printed: 'Gala Apples 6s', name: 'Royal Gala Apples 6s', prices: { fairprice: 395, shengsiong: 420, giant: 430, coldstorage: 450, donki: 440 } },
  carrots: { printed: 'AU Carrots 1kg', name: 'Australian Carrots 1kg', prices: { fairprice: 190, shengsiong: 165, giant: 185, coldstorage: 215 } },
  soy: { printed: 'Tai Hua Soy', name: 'Tai Hua Light Soy Sauce 640ml', prices: { fairprice: 345, shengsiong: 340, giant: 340, coldstorage: 370, donki: 360, ustars: 310 } },
  rolls: { printed: 'Kleenex TR 10s', name: 'Kleenex Toilet Rolls 10s', prices: { fairprice: 695, shengsiong: 720, giant: 745, coldstorage: 780, donki: 735 } },
  detergent: { printed: 'Top Deterg 3L', name: 'Top Detergent 3L', prices: { fairprice: 1040, shengsiong: 1030, giant: 990, coldstorage: 1080 } },
  yogurt: { printed: 'Marigold Yog 4s', name: 'Marigold Yogurt 4s', prices: { fairprice: 480, shengsiong: 490, giant: 510, coldstorage: 530, donki: 540 } },
  cheese: { printed: 'Cowhead Chs 12s', name: 'Cowhead Cheese Slices 12s', prices: { fairprice: 575, shengsiong: 560, giant: 585, coldstorage: 615 } },
  tea: { printed: 'Lipton GrTea 20s', name: 'Lipton Green Tea 20s', prices: { coldstorage: 620, donki: 590 }, old: { giant: { price: 560, seen: '2026-11-03' } } },
  mochi: { printed: 'RoyalFam Mochi', name: 'Royal Family Mochi 6s', prices: { donki: 480 } },
} satisfies Record<string, Product>;

export type GroceryId = keyof typeof PRODUCTS;

/** The names in the approved picture sheet, in the same order. Saved receipts keep the drawing IDs, so never change or drop one. The reader gets these names in its question. */
export const PICTURES = {
  // Vegetables
  Broccoli: 'greens', 'Leafy greens': 'leafy', Cabbage: 'cabbage', Vegetables: 'carrots', Tomatoes: 'tomatoes', Potatoes: 'potatoes', 'Sweet potatoes': 'sweetpotatoes',
  Onions: 'onions', 'Spring onions': 'springonions', Garlic: 'garlic', Ginger: 'ginger', Mushrooms: 'mushrooms', Corn: 'corn', Cucumber: 'cucumber', Beans: 'beans',
  Chilli: 'chilli', Peppers: 'peppers', Pumpkin: 'pumpkin', Eggplant: 'eggplant',
  // Fruit
  Fruit: 'apples', Bananas: 'bananas', Oranges: 'oranges', Grapes: 'grapes', Strawberries: 'strawberries', Blueberries: 'blueberries', Cherries: 'cherries',
  Peaches: 'peaches', Pears: 'pears', Kiwi: 'kiwi', Mangoes: 'mangoes', Papaya: 'papaya', Pineapple: 'pineapple', Watermelon: 'watermelon',
  'Dragon fruit': 'dragonfruit', Durian: 'durian', Coconut: 'coconut', Avocado: 'avocado', Lemons: 'lemons',
  // Meat and fish
  Meat: 'chicken', Pork: 'pork', Beef: 'beef', Bacon: 'bacon', Sausages: 'sausages', Fish: 'fish', Prawns: 'prawns', Crab: 'crab', Clams: 'clams', Squid: 'squid',
  Dumplings: 'dumplings',
  // Basics
  Rice: 'rice', Noodles: 'noodles', Pasta: 'pasta', Bread: 'bread', Buns: 'buns', Pastries: 'pastries', Cereal: 'cereal', Flour: 'flour', Sugar: 'sugar', Salt: 'salt',
  Eggs: 'eggs', Milk: 'milk', Cheese: 'cheese', Yogurt: 'yogurt', Butter: 'butter', Tofu: 'tofu', Seaweed: 'seaweed', Nuts: 'nuts', Oil: 'oil', Sauce: 'soy',
  Ketchup: 'ketchup', Spices: 'spices', Jam: 'jam', Honey: 'honey', Cans: 'cans',
  // Treats
  Snacks: 'snacks', Popcorn: 'popcorn', Biscuits: 'biscuits', Chocolate: 'chocolate', Candy: 'candy', Desserts: 'mochi', Cake: 'cake', Doughnuts: 'doughnuts',
  Waffles: 'waffles', 'Ice cream': 'icecream',
  // Drinks
  Coffee: 'kopi', Tea: 'tea', Water: 'water', Drinks: 'drinks', Juice: 'juice', 'Bubble tea': 'bubbletea', Beer: 'beer', Wine: 'wine', Spirits: 'spirits',
  // Food that is ready to eat
  Meals: 'meals', Pizza: 'pizza', Burger: 'burger', 'Hot dog': 'hotdog', Sandwich: 'sandwich', Fries: 'fries', Salad: 'salad', Sushi: 'sushi', Satay: 'satay',
  'Roast chicken': 'roastchicken',
  // Cleaning
  'Kitchen towel': 'towel', Tissues: 'tissues', 'Toilet rolls': 'rolls', Cleaning: 'detergent', 'Laundry powder': 'laundrypowder', Sponges: 'sponges',
  'Rubber gloves': 'rubbergloves', 'Bin bags': 'binbags', Brooms: 'brooms', Mops: 'mops', Buckets: 'buckets', 'Insect spray': 'insectspray',
  'Air freshener': 'airfreshener', Hangers: 'hangers',
  // Care
  Soap: 'soap', Shampoo: 'shampoo', Lotion: 'lotion', Sunscreen: 'sunscreen', Toothpaste: 'toothpaste', Toothbrush: 'toothbrush', Mouthwash: 'mouthwash', Razor: 'razor',
  Deodorant: 'deodorant', Perfume: 'perfume', 'Make-up': 'makeup', 'Nail polish': 'nailpolish', Hairbrush: 'hairbrush', 'Cotton buds': 'cottonbuds', Pads: 'pads',
  'Hand sanitiser': 'handsanitiser',
  // Pharmacy
  Medicine: 'medicine', Vitamins: 'vitamins', Syrup: 'syrup', 'Eye drops': 'eyedrops', Plasters: 'plasters', Bandages: 'bandages', Thermometer: 'thermometer',
  'Face masks': 'facemasks',
  // Baby
  Diapers: 'nappies', 'Wet wipes': 'wetwipes', 'Baby bottle': 'babybottle', 'Baby formula': 'babyformula', 'Baby food': 'babyfood', 'Baby clothes': 'babyclothes',
  Pacifier: 'pacifier', Pram: 'pram', Cot: 'cot',
  // Pets and plants
  'Pet food': 'petfood', 'Pet collar': 'petcollar', 'Pet toys': 'pettoys', 'Cat litter': 'catlitter', 'Fish tank': 'fishtank', Flowers: 'flowers', Plants: 'plants',
  'Potting soil': 'pottingsoil', 'Watering can': 'wateringcan',
  // Kitchen
  Kitchenware: 'kitchenware', 'Frying pan': 'fryingpan', Knives: 'knives', 'Chopping board': 'choppingboard', Cutlery: 'cutlery', Plates: 'plates', Mugs: 'mugs',
  Flask: 'flask', 'Food containers': 'foodcontainers', Foil: 'foil',
  // Appliances
  Fridge: 'fridge', Washer: 'washer', Dishwasher: 'dishwasher', Stove: 'stove', Oven: 'oven', Microwave: 'microwave', 'Air fryer': 'airfryer',
  'Rice cooker': 'ricecooker', Kettle: 'kettle', Toaster: 'toaster', Blender: 'blender', 'Coffee machine': 'coffeemachine', 'Air-con': 'aircon', Fan: 'fan',
  'Air purifier': 'airpurifier', 'Water heater': 'waterheater', 'Vacuum cleaner': 'vacuumcleaner', Iron: 'iron', 'Hair dryer': 'hairdryer',
  // Electronics
  Electronics: 'electronics', TV: 'tv', Laptop: 'laptop', Tablet: 'tablet', 'Computer mouse': 'computermouse', Keyboard: 'keyboard', Printer: 'printer',
  Router: 'router', 'Memory card': 'memorycard', Charger: 'charger', Batteries: 'batteries', Camera: 'camera', Headphones: 'headphones', Speaker: 'speaker',
  'Video games': 'videogames',
  // Furniture
  Sofa: 'sofa', Bed: 'bed', Pillow: 'pillow', Blanket: 'blanket', Table: 'table', Chair: 'chair', Wardrobe: 'wardrobe', Shelves: 'shelves', 'Storage box': 'storagebox',
  Curtains: 'curtains', Rug: 'rug', Lamp: 'lamp', Mirror: 'mirror', Clock: 'clock', Candles: 'candles', Towels: 'towels',
  // Tools
  Hammer: 'hammer', Screwdriver: 'screwdriver', Drill: 'drill', Saw: 'saw', Spanner: 'spanner', Screws: 'screws', Toolbox: 'toolbox', Ladder: 'ladder', Paint: 'paint',
  Tape: 'tape', Glue: 'glue', 'Light bulbs': 'lightbulbs', 'Power strip': 'powerstrip', Locks: 'locks', Taps: 'taps', Petrol: 'petrol', Tyres: 'tyres',
  // Clothes
  Clothes: 'clothes', Shirts: 'shirts', Trousers: 'trousers', Shorts: 'shorts', Skirts: 'skirts', Dresses: 'dresses', Jackets: 'jackets', Socks: 'socks',
  Underwear: 'underwear', Swimwear: 'swimwear', Shoes: 'shoes', Sandals: 'sandals', Heels: 'heels', Caps: 'caps', Scarves: 'scarves', Belts: 'belts',
  Handbags: 'handbags', Backpacks: 'backpacks', Wallets: 'wallets', Suitcases: 'suitcases', Glasses: 'glasses', Watches: 'watches', Jewellery: 'jewellery',
  Umbrellas: 'umbrellas',
  // Sports
  Football: 'football', Basketball: 'basketball', Badminton: 'badminton', Tennis: 'tennis', Goggles: 'goggles', Dumbbells: 'dumbbells', 'Yoga mat': 'yogamat',
  Bicycles: 'bicycles', Scooter: 'scooter', Helmet: 'helmet', Tent: 'tent',
  // Paper, play and gifts
  Stationery: 'stationery', Pens: 'pens', Notebooks: 'notebooks', Scissors: 'scissors', Calculator: 'calculator', 'Art supplies': 'artsupplies', Books: 'books',
  Magazines: 'magazines', 'Greeting cards': 'greetingcards', Gifts: 'gifts', Balloons: 'balloons', Tickets: 'tickets', Toys: 'toys', 'Toy cars': 'toycars',
  'Building blocks': 'buildingblocks', Puzzles: 'puzzles', 'Musical instruments': 'musicalinstruments',
} as const;

export type PictureId = (typeof PICTURES)[keyof typeof PICTURES];
export const isPicture = (v: unknown): v is PictureId => Object.values(PICTURES).some(id => id === v);

export const isGrocery = (v: unknown): v is GroceryId => typeof v === 'string' && Object.hasOwn(PRODUCTS, v);
/** The exact product, such as "Meiji Fresh Milk 2L". */
export const nameOf = (id: GroceryId): string => PRODUCTS[id].name;

/** What is known about a product, wherever it is shown. The sample products need only their `id`. */
export interface About {
  /** A sample product, or the full name of a real one. */
  id: string;
  /** Only real ones have it. */
  name?: string;
  /** The drawing supplied for a real item, when available. */
  picture?: PictureId;
}

/** The same with how many were bought, when that is more than one. */
export interface Bought extends About {
  quantity?: number;
  /** The words on the receipt, for a real one that has another name in the app. */
  printed?: string;
}

export const nameFor = ({ id, name }: About): string => name ?? nameOf(id as GroceryId);
export const titleFor = (item: Bought): string => (item.quantity ? `${item.quantity} × ` : '') + nameFor(item);

/** Only for display. A saved receipt can predate pictures. Look for the dish before its extras. */
function foodPicture(name: string): PictureId | undefined {
  if (/\b(tea towels?|rice cookers?|tea pots?|milk bottles?)\b|电饭锅|電飯鍋|茶壶|茶壺/i.test(name)) return undefined;
  if (/\bnoodles?\b|[炒汤湯拌拉意米][面麵]|河粉|米粉/i.test(name)) return 'noodles';
  if (/\bfried rice\b|炒[饭飯]/i.test(name)) return 'rice';
  if (/\b(with|w\/?|chicken|fish|pork|beef|duck)\s+rice\b|[饭飯]/i.test(name)) return 'meals';
  if (/\brice\b|大米|香米/i.test(name)) return 'rice';
  if (/\btea\b|茶/i.test(name)) return 'tea';
  if (/\b(coffee|kopi)\b|咖啡/i.test(name)) return 'kopi';
  if (/\b(drinks?|soda|juice)\b|汽水|饮料|飲料|果汁/i.test(name)) return 'drinks';
  if (/^[-\d\s]*(?:[加鸡雞]?蛋(?:\s+add egg)?|(?:add )?eggs?)[\s+\d.]*$/i.test(name)) return 'eggs';
  if (/\bmilk\b|牛奶/i.test(name)) return 'milk';
  if (/\bjam\b|果酱|果醬/i.test(name)) return 'jam';
  return undefined;
}

export const pictureFor = ({ id, name, picture }: About): PictureId | undefined =>
  name === undefined ? (id as GroceryId) : isPicture(picture) ? picture : foodPicture(name);

export interface ReceiptItem extends Bought {
  /** As printed on the receipt. */
  printed: string;
  /** What the whole line costs, also when there are more of them. The other prices are for as many. */
  paid: number;
  /** The app had not seen this price before, which earns more coins. */
  newPrice: boolean;
  /** Sample prices for the same product at every shop that sells it. */
  prices: Prices;
  /** Prices too old to count. They are shown with their day. */
  old: OldPrices;
  /** How far the shops in `prices` are from the one on the receipt, in metres, where that is known. */
  away?: Partial<Record<ShopId, number>>;
  /** Prices at shops that are far. One counts only when no other shop is cheaper. */
  far?: Partial<Record<ShopId, { price: number; away: number }>>;
  /** The mall or the street of the shops in `prices` whose price was seen on a shelf. */
  places?: Partial<Record<ShopId, string>>;
}

/** An item the app could not read for certain, and what it would ask: "Is this the 2 litre milk?" */
export interface Unclear {
  id: string;
  printed: string;
  ask: string;
}

export interface Receipt {
  shop: ShopId;
  items: readonly ReceiptItem[];
  /** One at most, so a shopper never has to fill in a form. */
  unclear?: Unclear;
  /** Only on a real one: the total that is printed on it, and how many prices nobody had seen lately. When its end is `cut` off, the total is what its items add up to. `foreign` is the currency of one that is not from Singapore. */
  real?: { total: number; newPrices: number; cut?: true; foreign?: string };
}

/** A receipt from one shop. The products in `fresh` have prices the app had not seen before. */
function receipt(from: KnownShopId, fresh: GroceryId[], known: GroceryId[], unclear?: Unclear): Receipt {
  const item = (id: GroceryId, newPrice: boolean) => {
    const { printed, name, prices, old = {} }: Product = PRODUCTS[id];
    const paid = prices[from];
    if (paid === undefined) throw new Error(`${name} has no price at ${from}`);
    return { id, printed: unclear?.id === id ? unclear.printed : printed, paid, newPrice, prices, old };
  };
  return { shop: from, items: [...fresh.map(id => item(id, true)), ...known.map(id => item(id, false))], unclear };
}

/** The sample receipts, one from a shop, in the order the test control lists them. */
export const RECEIPTS = {
  fairprice: receipt('fairprice', ['rice', 'eggs', 'kopi', 'milk', 'towel'], ['bread', 'bananas', 'tofu']),
  shengsiong: receipt('shengsiong', ['apples'], ['kopi', 'bread']),
  giant: receipt(
    'giant',
    ['oil', 'noodles', 'chicken', 'apples', 'carrots', 'soy', 'rolls', 'detergent', 'yogurt', 'cheese'],
    ['rice', 'eggs', 'kopi', 'milk', 'towel', 'bread', 'bananas'],
  ),
  coldstorage: receipt('coldstorage', ['chicken', 'detergent'], ['oil', 'cheese', 'apples', 'tofu']),
  ustars: receipt('ustars', ['soy', 'noodles'], ['kopi', 'bread']),
  donki: receipt('donki', ['noodles', 'tea', 'mochi'], ['milk', 'towel', 'rolls'], { id: 'milk', printed: 'Meiji Milk', ask: '2 litre milk' }),
};

export type ReceiptId = keyof typeof RECEIPTS;
export const RECEIPT_IDS = Object.keys(RECEIPTS) as ReceiptId[];

interface Tip {
  grocery: 'eggs' | 'rice' | 'milk' | 'apples';
  say: string;
  sub: string;
  /** The shops it names. With one of them taken off the map, the tip is no use. */
  names: readonly ShopId[];
}

const TIPS: readonly Tip[] = [
  { grocery: 'eggs', say: 'Psst! Eggs are $8.50 today', sub: 'Seng Choon 30s at Giant', names: ['giant'] },
  { grocery: 'rice', say: 'Rice is 80¢ off its usual', sub: 'SongHe 5kg at Sheng Siong', names: ['shengsiong'] },
  { grocery: 'milk', say: 'Skip Meiji milk at FairPrice', sub: '25¢ less at Sheng Siong', names: ['fairprice', 'shengsiong'] },
];

/** For when none of those is left. */
const SPARE_TIPS: readonly Tip[] = [
  { grocery: 'apples', say: 'Apples are $3.95 today', sub: 'Royal Gala 6s at FairPrice', names: ['fairprice'] },
];

/** The tips to go round, without the shops the shopper took off the map. There may be none. */
export function tipsFor(off: readonly ShopId[]): readonly Tip[] {
  const useful = (tip: Tip) => !tip.names.some(id => off.includes(id));
  const tips = TIPS.filter(useful);
  return tips.length ? tips : SPARE_TIPS.filter(useful);
}
