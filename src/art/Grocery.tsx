import type { ReactNode } from 'react';
import type { GroceryId } from '../data';

// Each grocery has its own shape in a 120 by 140 box, so it is recognised without a label

const EGG = 'M60 16C86 16 102 62 102 88C102 116 84 130 60 130C36 130 18 116 18 88C18 62 34 16 60 16Z';

const Face = ({ y }: { y: number }) => (
  <g transform={`translate(0 ${y})`}>
    <ellipse cx="47" cy="0" rx="4" ry="5.4" fill="#4A1030" />
    <ellipse cx="73" cy="0" rx="4" ry="5.4" fill="#4A1030" />
    <path d="M53 10Q60 16 67 10" stroke="#4A1030" strokeWidth="3.4" strokeLinecap="round" />
  </g>
);

const SMALL: Partial<Record<GroceryId, ReactNode>> = {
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
};

export const Grocery = ({ id }: { id: GroceryId }) => (
  <svg aria-hidden="true" viewBox="0 0 120 140" fill="none">{SMALL[id]}</svg>
);

/** How each tip's grocery sits in the basket. Their tops are level, so the gap under the bubble stays the same. */
const SEATED = {
  eggs: { face: 56, top: 52, body: EGG, fill: '#FFDDBB', shade: '#FACDA4', cap: '', capFill: '' },
  rice: {
    face: 62, top: 66, body: 'M24 30Q60 20 96 30Q108 84 104 128Q60 138 16 128Q12 84 24 30Z', fill: '#FFF4DA', shade: '#F3E0B6',
    cap: 'M36 28Q28 10 40 6Q60 14 80 6Q92 10 84 28Q60 22 36 28Z', capFill: '#E8B95B',
  },
  milk: {
    face: 76, top: 60.4, body: 'M22 52H98V136H22Z', fill: '#FFFFFF', shade: '#E6ECF8',
    cap: 'M22 52L38 22V10H82V22L98 52Z', capFill: '#4C7DE0',
  },
};
export type SeatedId = keyof typeof SEATED;

export function Basket({ holds, pokes }: { holds: SeatedId; pokes: number }) {
  const g = SEATED[holds];
  return (
    // The box starts at the top of the grocery and ends under the shadow
    <svg aria-hidden="true" viewBox="0 74.4 340 350.6" preserveAspectRatio="xMidYMin meet" fill="none">
      <ellipse cx="170" cy="414" rx="128" ry="11" fill="#4A1030" opacity=".14" />
      <path d="M54 218C54 90 286 90 286 218" stroke="#C22A45" strokeWidth="15" strokeLinecap="round" />
      <path d="M38 222Q42 199 66 199H274Q298 199 302 222V230H38Z" fill="#A81C38" />
      <g key={pokes} className="jump" data-grocery={holds}>
        <g transform={`translate(86 ${g.top}) scale(1.4)`}>
          <clipPath id={`seated-${holds}`}><path d={g.body} /></clipPath>
          <path d={g.body} fill={g.shade} />
          <g clipPath={`url(#seated-${holds})`}><path d={g.body} fill={g.fill} transform="translate(-7 -3)" /></g>
          <path d={g.cap} fill={g.capFill} />
          <g transform={`translate(0 ${g.face})`}>
            <ellipse cx="47" cy="0" rx="3.6" ry="4.8" fill="#4A1030" />
            <ellipse cx="73" cy="0" rx="3.6" ry="4.8" fill="#4A1030" />
            <path d="M54 10Q60 15 66 10" stroke="#4A1030" strokeWidth="3" strokeLinecap="round" />
          </g>
        </g>
      </g>
      <path d="M52 300C22 298 14 318 18 346" stroke="#F2455B" strokeWidth="17" strokeLinecap="round" />
      <path d="M290 306C322 306 332 288 330 262" stroke="#F2455B" strokeWidth="17" strokeLinecap="round" />
      <path d="M38 228H302L285 376Q281 408 249 408H91Q59 408 55 376Z" fill="#F2455B" />
      <path d="M40 238H300L298.5 251H41.5Z" fill="#DF374E" />
      <rect x="22" y="207" width="296" height="37" rx="18.5" fill="#FF6B7D" />
      <g className="blink">
        <ellipse cx="124" cy="302" rx="11" ry="15.5" fill="#4A1030" />
        <circle cx="127.5" cy="296" r="4.5" fill="#FFFFFF" />
        <ellipse cx="216" cy="302" rx="11" ry="15.5" fill="#4A1030" />
        <circle cx="219.5" cy="296" r="4.5" fill="#FFFFFF" />
      </g>
      <ellipse cx="92" cy="334" rx="15" ry="11" fill="#FF8795" />
      <ellipse cx="248" cy="334" rx="15" ry="11" fill="#FF8795" />
      <path d="M141 334Q170 342 199 334C204 333 206 337 205 341C200 360 186 369 170 369C154 369 140 360 135 341C134 337 136 333 141 334Z" fill="#4A1030" />
      <path d="M149 360Q170 344 191 360Q183 369 170 369Q157 369 149 360Z" fill="#FF9DB9" />
    </svg>
  );
}
