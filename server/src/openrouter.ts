import { PICTURES } from '../../src/data';
import type { PriceList } from './priceFile';
import { BadAnswer, SHAPE, shopNames, type Reader } from './receipt';
import { SHELF_SHAPE, shelfWords } from './shelf';

const URL = 'https://openrouter.ai/api/v1/chat/completions';

const productLine = (list: PriceList) =>
  list.products.map(({ name, others }, i) => `${i + 1}. ${name}${others ? ` (receipts may say: ${others})` : ''}`).join('\n') || '(the list is empty)';

const words = (list: PriceList) => `This should be a photo of a receipt from Singapore. It can be from any shop or place to eat, such as a supermarket, a clothes shop, a pharmacy or a cafe. Any paper that lists what was bought or ordered with its prices counts as a receipt, such as an order confirmation or an invoice, whatever its title says. Read it.

What the photo is:
- "blurred" only when no item can be read at all.
- "cut-off" when a part of the receipt is missing, such as the total. Still fill in the shop, the day if it is there, and every item whose name and price are both whole. Leave out a line that is cut through, and never guess what it says. The total is 0. A note such as "Page 1 of 2" is no reason for it when the total is there.
- "not-a-receipt" only when the photo shows no paper that lists what was bought or ordered with its prices. A menu, a price tag or an advert is none. What the paper is called, that it is not paid in full yet, what kind of shop it is from, or that nothing on it is in the list of products, is never a reason.
- "receipt" in every other case, also when some lines cannot be read, or when the shop, the day or the total is missing. Fill in what you can read, and leave the rest empty.
For "blurred" and "not-a-receipt" leave everything empty.

The shop: use one of these names when it is that shop, and else the name as printed: ${shopNames(list).join(', ')}. It is the one that sells, never the customer.
The address and the postal code are those of the shop, from the top of the receipt. Never one for a delivery or of a customer. On an order or an invoice the address at the top is often the customer's. When only that one is there, leave both empty.
The day: receipts here print the day before the month. When there are several, take the one of the purchase or the order, never the one of the printing or the delivery.
The total: what everything costs together, also when only a deposit was paid.
The currency: only what is printed. A receipt with just "$" is from Singapore, unless something else on it says otherwise.
The items: every item that was bought, in the order of the receipt. Leave out the lines for subtotal, tax, rounding, payment, deposit, change, points, and delivery or installation charges. Leave out a free gift without a price too. A discount belongs to its item, so take it off the amount of that item and give it no line of its own.
The same item on a line such as "2 x 3.10" has the quantity 2 and the amount 6.20. When the price needs more than one, as in "2 for 5.00", it is also a deal.

The name: receipts shorten names, so "MJ HELLO P/DA.MLK50G" is "Meiji Hello Panda Milk 50g". Give brand, kind and size, and never make up a size that is not printed. Leave it empty when you cannot tell.
The product: pick one from the list below only when brand, kind and size all fit. If brand and kind fit but the size is not printed, or you hesitate between two of them, pick the likeliest and say that you are not sure. When nothing fits, the product is 0. On a receipt from another kind of shop that can be every item.

The picture: for each line choose one drawing from the list below, even for an unsure name, and give its name exactly as written. Take the one for that very kind of product, such as Tomatoes, Toothpaste or Washer. A general one, such as Vegetables, Fruit, Meat, Drinks, Cleaning, Medicine, Clothes, Electronics or Toys, is only for what has none of its own. Use "none" if nothing fits, such as a plastic bag. Never use a drawing to decide the name or product.
The drawings: ${Object.keys(PICTURES).join(', ')}.

Never give names of people, card or member numbers, phone numbers, or the address of anybody but the shop. They are no items either.

The products:
${productLine(list)}`;

/** OpenRouter sets money aside for the longest answer until a request is settled. Nobody waits long enough for one of this length. */
const MOST_WORDS = 16_000;

/** What an error of OpenRouter means for the owner. Its own words are not passed on, because they could hold a part of the request. */
const means = (status: number, setting: string) => ({
  401: 'the key is not right',
  402: 'the credit, or the limit of the key, does not cover this request. It can also be too soon after a long one',
  404: `no provider takes this ${setting} with these privacy settings. See ZDR in .env.example`,
  429: 'too many requests at once',
}[status]);

export class ReaderError extends Error {}

export interface Way {
  key: string;
  model: string;
  zdr: boolean;
  /** For tests, which have a stand-in. */
  url?: string;
  /** How long a model that reads photos may think. Left out is up to the model. */
  effort?: 'low';
  /** The longest answer. What is longer breaks off, so that no photo costs much more than others. */
  most?: number;
}

interface Question {
  /** The setting with the model, to name it when no provider takes it. */
  setting: string;
  content: string | object[];
  shape: { name: string; schema: object };
  signal: AbortSignal;
  /** How long the model may think, when somebody waits for it. */
  effort?: 'low';
}

/** Asks a model through OpenRouter, always with the same privacy settings. */
export async function chat({ key, model, zdr, url = URL, most = MOST_WORDS }: Way, { setting, content, shape, signal, effort }: Question): Promise<{ answer: unknown; dollars: number }> {
  const response = await fetch(url, {
    method: 'POST',
    signal,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      max_tokens: most,
      messages: [{ role: 'user', content }],
      response_format: { type: 'json_schema', json_schema: { ...shape, strict: true } },
      provider: { data_collection: 'deny', ...(zdr && { zdr: true }), require_parameters: true },
      ...(effort && { reasoning: { effort } }),
    }),
  });
  if (!response.ok) {
    const why = means(response.status, setting);
    throw new ReaderError(`OpenRouter answered ${response.status}${why ? `: ${why}` : ''}`);
  }
  const body = (await response.json().catch(() => null)) as any;
  const choice = body?.choices?.[0];
  if (body?.error || choice?.error) throw new ReaderError('OpenRouter answered with an error of the model');
  if (choice?.message?.refusal || choice?.finish_reason === 'content_filter') throw new BadAnswer('the model refused');
  if (choice?.finish_reason === 'length') throw new BadAnswer('the answer was cut off');
  try {
    return { answer: JSON.parse(choice.message.content), dollars: Number(body.usage?.cost) || 0 };
  } catch {
    throw new BadAnswer('no JSON');
  }
}

export const openRouter = (way: Way): Reader => ({ photo, list, signal, shelf }) => {
  const image = `data:${photo.type};base64,${Buffer.from(photo.bytes).toString('base64')}`;
  return chat(way, {
    setting: shelf ? 'SHELF_MODEL' : 'MODEL',
    content: [{ type: 'text', text: shelf ? shelfWords(productLine(list), shelf) : words(list) }, { type: 'image_url', image_url: { url: image } }],
    shape: shelf ? { name: 'shelf', schema: SHELF_SHAPE } : { name: 'receipt', schema: SHAPE },
    signal,
    ...(way.effort && { effort: way.effort }),
  });
};
