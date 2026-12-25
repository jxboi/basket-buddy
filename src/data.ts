// Everything here is invented sample data. Never present it as real prices.

export type ShopId = 'fairprice' | 'shengsiong' | 'giant' | 'coldstorage' | 'donki';

export interface Shop {
  id: ShopId;
  name: string;
  colour: string;
}

/** The order here is also the order shops are listed in. */
export const SHOPS: readonly Shop[] = [
  { id: 'fairprice', name: 'FairPrice', colour: '#6FA8F5' },
  { id: 'shengsiong', name: 'Sheng Siong', colour: '#FFD34E' },
  { id: 'giant', name: 'Giant', colour: '#8FDDB4' },
  { id: 'coldstorage', name: 'Cold Storage', colour: '#FF9D6B' },
  { id: 'donki', name: 'Don Don Donki', colour: '#B79CF0' },
];

export const shop = (id: ShopId): Shop => SHOPS.find(s => s.id === id)!;

export type GroceryId = 'rice' | 'eggs' | 'kopi' | 'milk' | 'towel' | 'bread' | 'bananas' | 'tofu';

export interface ReceiptItem {
  id: GroceryId;
  /** As printed on the receipt. */
  printed: string;
  /** What a shopper would call it. */
  name: string;
  /** All money is in cents. */
  paid: number;
  /** The app had not seen this price before, which earns more coins. */
  newPrice: boolean;
  /** Sample prices for the same product at other shops. */
  elsewhere: Partial<Record<ShopId, number>>;
}

export interface Receipt {
  shop: ShopId;
  items: readonly ReceiptItem[];
}

export const SAMPLE_RECEIPT: Receipt = {
  shop: 'fairprice',
  items: [
    { id: 'rice', printed: 'Rice 5kg', name: 'Rice', paid: 1490, newPrice: true, elsewhere: { shengsiong: 1290, giant: 1520, coldstorage: 1650 } },
    { id: 'eggs', printed: 'Eggs 30s', name: 'Eggs', paid: 890, newPrice: true, elsewhere: { shengsiong: 890, giant: 750, coldstorage: 980 } },
    { id: 'kopi', printed: 'Kopi powder', name: 'Kopi', paid: 780, newPrice: true, elsewhere: { shengsiong: 660, giant: 780, donki: 850 } },
    { id: 'milk', printed: 'Fresh milk 2L', name: 'Milk', paid: 695, newPrice: true, elsewhere: { shengsiong: 595, giant: 710, coldstorage: 745, donki: 720 } },
    { id: 'towel', printed: 'Kitchen towel', name: 'Kitchen towel', paid: 690, newPrice: true, elsewhere: { shengsiong: 690, giant: 610, donki: 790 } },
    { id: 'bread', printed: 'Bread', name: 'Bread', paid: 295, newPrice: false, elsewhere: { shengsiong: 295, giant: 310, coldstorage: 340 } },
    { id: 'bananas', printed: 'Bananas', name: 'Bananas', paid: 230, newPrice: false, elsewhere: { shengsiong: 240, giant: 230, donki: 290 } },
    { id: 'tofu', printed: 'Tofu', name: 'Tofu', paid: 125, newPrice: false, elsewhere: { shengsiong: 130, coldstorage: 165, donki: 150 } },
  ],
};

export const TIPS = [
  { grocery: 'eggs', say: 'Psst! Eggs are $7.50 today', sub: 'At Giant. Poke me for more' },
  { grocery: 'rice', say: 'Rice is $2 off its usual', sub: '$12.90 at Sheng Siong' },
  { grocery: 'milk', say: 'Skip milk at FairPrice', sub: 'It is $1 less at Sheng Siong' },
] as const;
