import type { ReactNode } from 'react';
import type { PictureId } from '../data';

// Each grocery has its own shape in a 120 by 140 box, so it is recognised without a label

const EGG = 'M60 16C86 16 102 62 102 88C102 116 84 130 60 130C36 130 18 116 18 88C18 62 34 16 60 16Z';

const Face = ({ y }: { y: number }) => (
  <g transform={`translate(0 ${y})`}>
    <ellipse cx="47" cy="0" rx="4" ry="5.4" fill="#4A1030" />
    <ellipse cx="73" cy="0" rx="4" ry="5.4" fill="#4A1030" />
    <path d="M53 10Q60 16 67 10" stroke="#4A1030" strokeWidth="3.4" strokeLinecap="round" />
  </g>
);

const SMALL: Record<PictureId, ReactNode> = {
  rice: (
    <>
      <path d="M24 30Q60 20 96 30Q108 84 104 128Q60 138 16 128Q12 84 24 30Z" fill="#FFF4DA" />
      <path d="M36 28Q28 10 40 6Q60 14 80 6Q92 10 84 28Q60 22 36 28Z" fill="#E8B95B" />
      <path d="M15 104Q60 114 105 104L104 128Q60 138 16 128Z" fill="#4C7DE0" />
      <Face y={62} />
    </>
  ),
  kopi: (
    <>
      <path d="M20 30H100V128Q100 136 92 136H28Q20 136 20 128Z" fill="#D98D5F" />
      <path d="M18 16H102Q108 16 108 22V36H12V22Q12 16 18 16Z" fill="#FFF4DA" />
      <path d="M20 108H100V128Q100 136 92 136H28Q20 136 20 128Z" fill="#E8533F" />
      <Face y={66} />
    </>
  ),
  milk: (
    <>
      <path d="M22 52H98V130Q98 136 92 136H28Q22 136 22 130Z" fill="#FFFFFF" />
      <path d="M22 52L38 22V10H82V22L98 52Z" fill="#4C7DE0" />
      <path d="M22 112H98V130Q98 136 92 136H28Q22 136 22 130Z" fill="#4C7DE0" />
      <Face y={74} />
    </>
  ),
  eggs: (
    <>
      <path d={EGG} fill="#FFDDBB" />
      <path d="M6 108L18 100L30 110L42 100L54 110L66 100L78 110L90 100L102 108L114 104L108 136H12Z" fill="#6F86B8" />
      <Face y={62} />
    </>
  ),
  towel: (
    <>
      <path d="M22 28H98V130Q60 142 22 130Z" fill="#FFFFFF" />
      <path d="M22 28Q60 10 98 28Q60 46 22 28Z" fill="#E8B95B" />
      <path d="M22 110Q60 122 98 110V120Q60 132 22 120Z" fill="#2F9E6A" />
      <Face y={68} />
    </>
  ),
  bread: (
    <>
      <path d="M26 66C6 58 8 24 38 24H82C112 24 114 58 94 66V126Q94 134 86 134H34Q26 134 26 126Z" fill="#C97B45" />
      <path d="M35 60C20 54 22 33 40 33H80C98 33 100 54 85 60V125H35Z" fill="#FFF0D2" />
      <Face y={78} />
    </>
  ),
  bananas: (
    <>
      <path d="M26 20L40 16C40 62 66 92 108 94Q114 100 108 106C56 132 10 86 26 20Z" fill="#FFF3A6" />
      <path d="M26 20L24 8H38L40 16Z" fill="#6B3420" />
      <path d="M108 94Q114 100 108 106L100 108L100 94Z" fill="#6B3420" />
      <g transform="translate(-7 0)"><Face y={84} /></g>
    </>
  ),
  tofu: (
    <>
      <path d="M8 66L26 46H112L94 66Z" fill="#FFFFFF" />
      <path d="M94 66L112 46V112L94 134Z" fill="#E9DCC6" />
      <path d="M8 66H94V134H8Z" fill="#FFF8EA" />
      <g transform="translate(-9 0)"><Face y={92} /></g>
    </>
  ),
  oil: (
    <>
      <path d="M44 22H64V40Q98 48 98 74V128Q98 136 90 136H30Q22 136 22 128V74Q22 48 44 40Z" fill="#F09A3E" />
      <path d="M72 58Q86 62 86 76V88H76V76Q76 70 70 68Z" fill="#FFD34E" />
      <rect x="40" y="6" width="28" height="18" rx="5" fill="#E8533F" />
      <path d="M22 96H98V124H22Z" fill="#FFF4DA" />
      <g transform="translate(-6 0)"><Face y={76} /></g>
    </>
  ),
  noodles: (
    <>
      <path d="M12 34L20 28L28 34L36 28L44 34L52 28L60 34L68 28L76 34L84 28L92 34L100 28L108 34V130L100 136L92 130L84 136L76 130L68 136L60 130L52 136L44 130L36 136L28 130L20 136L12 130Z" fill="#E8533F" />
      <ellipse cx="60" cy="80" rx="38" ry="34" fill="#FFF4DA" />
      <path d="M36 108q6 -8 12 0t12 0t12 0t12 0" stroke="#E8B95B" strokeWidth="5" strokeLinecap="round" />
      <Face y={74} />
    </>
  ),
  chicken: (
    <>
      <path d="M60 92V122" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round" />
      <circle cx="51" cy="126" r="10" fill="#FFFFFF" />
      <circle cx="69" cy="126" r="10" fill="#FFFFFF" />
      <path d="M58 8C90 6 112 34 106 62C102 84 80 90 72 104H48C42 90 18 82 14 60C9 32 28 10 58 8Z" fill="#C97B45" />
      <path d="M30 38Q36 24 50 21" stroke="#E3A06C" strokeWidth="7" strokeLinecap="round" />
      <Face y={56} />
    </>
  ),
  apples: (
    <>
      <path d="M60 44Q58 26 66 14" stroke="#6B3420" strokeWidth="7" strokeLinecap="round" />
      <path d="M68 28Q78 10 98 16Q92 36 68 28Z" fill="#2F9E6A" />
      <path d="M60 44C76 32 110 38 108 78C106 112 84 136 60 130C36 136 14 112 12 78C10 38 44 32 60 44Z" fill="#F2455B" />
      <Face y={82} />
    </>
  ),
  carrots: (
    <>
      <path d="M60 40Q30 26 34 6Q54 8 60 30Q60 8 72 2Q82 14 66 34Q80 14 96 18Q94 36 60 40Z" fill="#2F9E6A" />
      <path d="M60 32C92 30 100 46 92 70C84 98 72 136 60 136C48 136 36 98 28 70C20 46 28 30 60 32Z" fill="#F07F2E" />
      <path d="M46 100H60M62 114H72" stroke="#C95F1B" strokeWidth="4" strokeLinecap="round" />
      <Face y={60} />
    </>
  ),
  soy: (
    <>
      <path d="M48 24H72V44Q92 54 92 74V128Q92 136 84 136H36Q28 136 28 128V74Q28 54 48 44Z" fill="#6B3420" />
      <rect x="44" y="6" width="32" height="20" rx="5" fill="#E8533F" />
      <rect x="28" y="70" width="64" height="48" fill="#FFF4DA" />
      <Face y={86} />
    </>
  ),
  rolls: (
    <>
      <path d="M4 34H56V112Q30 120 4 112ZM64 34H116V112Q90 120 64 112Z" fill="#D3DCEE" />
      <ellipse cx="30" cy="34" rx="26" ry="10" fill="#E6ECF8" />
      <ellipse cx="90" cy="34" rx="26" ry="10" fill="#E6ECF8" />
      <ellipse cx="30" cy="34" rx="8" ry="3.5" fill="#C99B6A" />
      <ellipse cx="90" cy="34" rx="8" ry="3.5" fill="#C99B6A" />
      <path d="M24 66H96V128Q60 142 24 128Z" fill="#FFFFFF" />
      <ellipse cx="60" cy="66" rx="36" ry="13" fill="#F3F6FC" />
      <ellipse cx="60" cy="66" rx="11" ry="4.5" fill="#C99B6A" />
      <Face y={98} />
    </>
  ),
  detergent: (
    <>
      <path d="M36 26H62V38H84Q106 38 106 62V128Q106 136 98 136H22Q14 136 14 128V62Q14 44 36 38Z" fill="#8E6BD8" />
      <rect x="32" y="6" width="34" height="22" rx="5" fill="#FFFFFF" />
      <path d="M76 52H86Q92 52 92 60V74H76Z" fill="#FFD34E" />
      <path d="M14 108H106V128Q106 136 98 136H22Q14 136 14 128Z" fill="#6A49B0" />
      <g transform="translate(-10 0)"><Face y={78} /></g>
    </>
  ),
  yogurt: (
    <>
      <path d="M22 58H98L88 130Q87 136 80 136H40Q33 136 32 130Z" fill="#FFFFFF" />
      <path d="M12 46H108V54Q108 60 102 60H18Q12 60 12 54Z" fill="#6FA8F5" />
      <path d="M92 46L112 34L108 48Z" fill="#4C7DE0" />
      <path d="M28 104H92L88 130Q87 136 80 136H40Q33 136 32 130Z" fill="#FF9DB9" />
      <Face y={78} />
    </>
  ),
  cheese: (
    <>
      <path d="M6 72L88 30Q114 44 114 72Z" fill="#FFE9A8" />
      <path d="M6 72H114V130H6Z" fill="#F6B042" />
      <circle cx="96" cy="112" r="9" fill="#DB9022" />
      <circle cx="22" cy="86" r="6" fill="#DB9022" />
      <Face y={92} />
    </>
  ),
  tea: (
    <>
      <path d="M80 44C82 14 104 18 102 44" stroke="#6B3420" strokeWidth="3" strokeLinecap="round" />
      <rect x="92" y="42" width="22" height="26" rx="4" fill="#FFF4DA" />
      <path d="M14 48L26 34H82L94 48Z" fill="#8CC78A" />
      <path d="M14 48H94V130Q94 136 88 136H20Q14 136 14 130Z" fill="#2F9E6A" />
      <rect x="14" y="62" width="80" height="48" fill="#FFF4DA" />
      <path d="M54 132Q38 124 46 114Q60 114 70 122Q66 132 54 132Z" fill="#8CC78A" />
      <g transform="translate(-6 0)"><Face y={80} /></g>
    </>
  ),
  mochi: (
    <>
      <path d="M4 118Q60 96 116 118Q60 144 4 118Z" fill="#2F9E6A" />
      <path d="M60 42C96 42 110 76 106 100C102 122 18 122 14 100C10 76 24 42 60 42Z" fill="#FFC2D4" />
      <path d="M34 64Q42 54 54 52" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
      <Face y={82} />
    </>
  ),
  fish: (
    <>
      <path d="M88 80L116 52Q110 80 116 108Z" fill="#4C7DE0" />
      <path d="M50 42Q66 20 84 28Q82 42 76 52Z" fill="#4C7DE0" />
      <path d="M4 80C20 40 74 36 100 80C74 124 20 120 4 80Z" fill="#8FB9F2" />
      <path d="M22 104Q50 92 86 98C62 120 34 116 22 104Z" fill="#DCE9FB" />
      <g transform="translate(-14 0)">
        <Face y={76} />
      </g>
    </>
  ),
  greens: (
    <>
      <path d="M60 84C20 84 6 52 22 34C24 14 48 8 60 22C72 8 96 14 98 34C114 52 100 84 60 84Z" fill="#2F9E6A" />
      <path d="M40 72Q60 82 80 72L74 126Q60 138 46 126Z" fill="#EAF5D8" />
      <path d="M60 30V60M38 40L50 60M82 40L70 60" stroke="#8CC78A" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={94} />
    </>
  ),
  cans: (
    <>
      <path d="M18 28H102V122Q60 142 18 122Z" fill="#D3DCEE" />
      <ellipse cx="60" cy="28" rx="42" ry="13" fill="#F3F6FC" />
      <ellipse cx="60" cy="28" rx="30" ry="8" fill="#D3DCEE" />
      <path d="M18 48Q60 66 102 48V106Q60 124 18 106Z" fill="#E8533F" />
      <Face y={82} />
    </>
  ),
  jam: (
    <>
      <path d="M22 40H98Q106 48 106 60V122Q106 136 92 136H28Q14 136 14 122V60Q14 48 22 40Z" fill="#D6345A" />
      <path d="M20 14H100Q106 14 106 20V40H14V20Q14 14 20 14Z" fill="#FFF4DA" />
      <path d="M14 32H106V40H14Z" fill="#E8B95B" />
      <path d="M14 66H106V114H14Z" fill="#FFF4DA" />
      <Face y={84} />
    </>
  ),
  snacks: (
    <>
      <path d="M20 16L28 24L36 16L44 24L52 16L60 24L68 16L76 24L84 16L92 24L100 16C94 54 94 92 100 134L92 126L84 134L76 126L68 134L60 126L52 134L44 126L36 134L28 126L20 134C26 92 26 54 20 16Z" fill="#6FA8F5" />
      <path d="M25 48H95V96H25Z" fill="#FFF4DA" />
      <path d="M78 100Q92 100 90 114Q76 118 72 108Z" fill="#F6B042" />
      <path d="M34 104Q48 100 50 112Q40 120 32 114Z" fill="#F6B042" />
      <Face y={66} />
    </>
  ),
  biscuits: (
    <>
      <circle cx="60" cy="78" r="50" fill="#C97B45" />
      <circle cx="60" cy="78" r="41" fill="#E8B95B" />
      <circle cx="36" cy="58" r="5" fill="#8A4B2A" />
      <circle cx="60" cy="48" r="5" fill="#8A4B2A" />
      <circle cx="86" cy="60" r="5" fill="#8A4B2A" />
      <circle cx="32" cy="92" r="5" fill="#8A4B2A" />
      <circle cx="88" cy="96" r="5" fill="#8A4B2A" />
      <circle cx="60" cy="110" r="5" fill="#8A4B2A" />
      <Face y={76} />
    </>
  ),
  icecream: (
    <>
      <path d="M30 72H90L64 134Q60 140 56 134Z" fill="#E8B95B" />
      <path d="M44 78L66 124M76 78L54 124" stroke="#C98F12" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 66C14 28 40 10 60 10C80 10 106 28 100 66Q94 82 82 72Q72 86 60 74Q48 86 38 72Q26 82 20 66Z" fill="#FFC2D4" />
      <path d="M36 38Q42 26 54 23" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={50} />
    </>
  ),
  drinks: (
    <>
      <path d="M26 22Q28 12 38 12H82Q92 12 94 22L98 32V122L92 132Q90 136 84 136H36Q30 136 28 132L22 122V32Z" fill="#2F9E6A" />
      <path d="M22 32L27 20H93L98 32Z" fill="#D3DCEE" />
      <path d="M22 122H98L92 132Q90 136 84 136H36Q30 136 28 132Z" fill="#D3DCEE" />
      <path d="M22 58Q60 44 98 58V102Q60 116 22 102Z" fill="#FFF4DA" />
      <Face y={76} />
    </>
  ),
  shampoo: (
    <>
      <path d="M54 26H66V42H54Z" fill="#D3DCEE" />
      <path d="M36 12H76Q84 12 84 20V28H48Q36 26 36 12Z" fill="#FFFFFF" />
      <path d="M34 42H86Q100 42 100 58V124Q100 136 88 136H32Q20 136 20 124V58Q20 42 34 42Z" fill="#5CC0B8" />
      <path d="M20 62H100V108H20Z" fill="#FFFFFF" />
      <Face y={80} />
    </>
  ),
  medicine: (
    <>
      <path d="M12 34H108V130Q108 136 102 136H18Q12 136 12 130Z" fill="#FFFFFF" />
      <path d="M12 34L22 20H98L108 34Z" fill="#D3DCEE" />
      <path d="M54 40H66V48H74V60H66V68H54V60H46V48H54Z" fill="#F2455B" />
      <path d="M12 114H108V130Q108 136 102 136H18Q12 136 12 130Z" fill="#8CC78A" />
      <Face y={86} />
    </>
  ),
  clothes: (
    <>
      <path d="M40 18Q60 36 80 18L114 40L100 66L90 60V132H30V60L20 66L6 40Z" fill="#6FA8F5" />
      <path d="M40 18Q60 38 80 18" stroke="#4C7DE0" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={82} />
    </>
  ),
  meals: (
    <>
      <path d="M44 40Q36 30 44 20M62 40Q54 30 62 20M80 40Q72 30 80 20" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="62" rx="52" ry="14" fill="#E8B95B" />
      <circle cx="42" cy="60" r="8" fill="#F07F2E" />
      <circle cx="78" cy="61" r="8" fill="#2F9E6A" />
      <path d="M8 62Q60 88 112 62Q112 112 82 128V136H38V128Q8 112 8 62Z" fill="#E8533F" />
      <Face y={98} />
    </>
  ),
};

/** For a product without a drawing of its own. A list can have ten of them, so it has no face there. */
const PACKET = (
  <>
    <path d="M22 18L30 10L38 18L46 10L54 18L62 10L70 18L78 10L86 18L94 10L98 18V128L94 136L86 128L78 136L70 128L62 136L54 128L46 136L38 128L30 136L22 128Z" fill="#E9DCC6" />
    <path d="M22 34H98V46H22Z" fill="#CDB591" />
  </>
);

export const Grocery = ({ id }: { id: PictureId | undefined }) => (
  <svg aria-hidden="true" data-picture={id ?? 'packet'} viewBox="0 0 120 140" fill="none">{id ? SMALL[id] : PACKET}</svg>
);

/** How the receipt and each tip's grocery sit in the basket. Their tops are level, so the gap under the bubble stays the same. */
const SEATED = {
  receipt: {
    face: 52, top: 58, body: 'M24 22L33 12L42 22L51 12L60 22L69 12L78 22L87 12L96 22V138H24Z', fill: '#FFFFFF', shade: '#F3DDE5',
    cap: 'M36 32H64V37H36ZM74 32H84V37H74Z', capFill: '#F3B7C9',
  },
  eggs: { face: 56, top: 52, body: EGG, fill: '#FFDDBB', shade: '#FACDA4', cap: '', capFill: '' },
  rice: {
    face: 62, top: 66, body: 'M24 30Q60 20 96 30Q108 84 104 128Q60 138 16 128Q12 84 24 30Z', fill: '#FFF4DA', shade: '#F3E0B6',
    cap: 'M36 28Q28 10 40 6Q60 14 80 6Q92 10 84 28Q60 22 36 28Z', capFill: '#E8B95B',
  },
  milk: {
    face: 76, top: 60.4, body: 'M22 52H98V136H22Z', fill: '#FFFFFF', shade: '#E6ECF8',
    cap: 'M22 52L38 22V10H82V22L98 52Z', capFill: '#4C7DE0',
  },
  apples: {
    face: 82, top: 55.2, body: 'M60 44C76 32 110 38 108 78C106 112 84 136 60 130C36 136 14 112 12 78C10 38 44 32 60 44Z', fill: '#F2455B', shade: '#D6364C',
    cap: 'M68 28Q78 10 98 16Q92 36 68 28Z', capFill: '#2F9E6A',
  },
};
export type SeatedId = keyof typeof SEATED;
const isSeated = (id: string | undefined): id is SeatedId => id !== undefined && Object.hasOwn(SEATED, id);

/** With `asking` it looks up at the grocery and wonders. */
export function Basket({ holds, pokes, asking = false }: { holds: SeatedId | PictureId | undefined; pokes: number; asking?: boolean }) {
  const g = SEATED[isSeated(holds) ? holds : 'receipt'];
  return (
    // The box starts at the top of the grocery and ends under the shadow
    <svg aria-hidden="true" viewBox="0 74.4 340 350.6" preserveAspectRatio="xMidYMin meet" fill="none">
      <ellipse cx="170" cy="414" rx="128" ry="11" fill="#4A1030" opacity=".14" />
      <path d="M54 218C54 90 286 90 286 218" stroke="#C22A45" strokeWidth="15" strokeLinecap="round" />
      <path d="M38 222Q42 199 66 199H274Q298 199 302 222V230H38Z" fill="#A81C38" />
      <g key={pokes} className="jump" data-grocery={holds}>
        {/* Any other grocery is its small drawing, a little higher so that its face clears the rim */}
        {!isSeated(holds) && <g transform="translate(86 50) scale(1.4)">{holds ? SMALL[holds] : <>{PACKET}<Face y={78} /></>}</g>}
        {isSeated(holds) && <g transform={`translate(86 ${g.top}) scale(1.4)`}>
          <clipPath id={`seated-${holds}`}><path d={g.body} /></clipPath>
          <path d={g.body} fill={g.shade} />
          <g clipPath={`url(#seated-${holds})`}><path d={g.body} fill={g.fill} transform="translate(-7 -3)" /></g>
          {holds === 'apples' && <path d="M60 44Q58 26 66 17" stroke="#6B3420" strokeWidth="7" strokeLinecap="round" />}
          <path d={g.cap} fill={g.capFill} />
          <g transform={`translate(0 ${g.face})`}>
            <ellipse cx="47" cy="0" rx="3.6" ry="4.8" fill="#4A1030" />
            <ellipse cx="73" cy="0" rx="3.6" ry="4.8" fill="#4A1030" />
            <path d="M54 10Q60 15 66 10" stroke="#4A1030" strokeWidth="3" strokeLinecap="round" />
          </g>
        </g>}
      </g>
      <path d="M52 300C22 298 14 318 18 346" stroke="#F2455B" strokeWidth="17" strokeLinecap="round" />
      <path d="M290 306C322 306 332 288 330 262" stroke="#F2455B" strokeWidth="17" strokeLinecap="round" />
      <path d="M38 228H302L285 376Q281 408 249 408H91Q59 408 55 376Z" fill="#F2455B" />
      <path d="M40 238H300L298.5 251H41.5Z" fill="#DF374E" />
      <rect x="22" y="207" width="296" height="37" rx="18.5" fill="#FF6B7D" />
      <g className="blink">
        <ellipse cx="124" cy="302" rx="11" ry="15.5" fill="#4A1030" />
        <circle cx={asking ? 126 : 127.5} cy={asking ? 293 : 296} r={asking ? 5.5 : 4.5} fill="#FFFFFF" />
        <ellipse cx="216" cy="302" rx="11" ry="15.5" fill="#4A1030" />
        <circle cx={asking ? 214 : 219.5} cy={asking ? 293 : 296} r={asking ? 5.5 : 4.5} fill="#FFFFFF" />
      </g>
      <ellipse cx="92" cy="334" rx="15" ry="11" fill="#FF8795" />
      <ellipse cx="248" cy="334" rx="15" ry="11" fill="#FF8795" />
      {asking ? (
        <ellipse cx="170" cy="348" rx="13" ry="15" fill="#4A1030" />
      ) : (
        <>
          <path d="M141 334Q170 342 199 334C204 333 206 337 205 341C200 360 186 369 170 369C154 369 140 360 135 341C134 337 136 333 141 334Z" fill="#4A1030" />
          <path d="M149 360Q170 344 191 360Q183 369 170 369Q157 369 149 360Z" fill="#FF9DB9" />
        </>
      )}
    </svg>
  );
}
