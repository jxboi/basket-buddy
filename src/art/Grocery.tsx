import { useLayoutEffect, useRef, type ReactNode } from 'react';
import type { PictureId } from '../data';
import { Face } from './Face';
import { THINGS } from './Things';

// Each grocery has its own shape in a 120 by 140 box, so it is recognised without a label

const EGG = 'M60 16C86 16 102 62 102 88C102 116 84 130 60 130C36 130 18 116 18 88C18 62 34 16 60 16Z';

const SMALL: Record<PictureId, ReactNode> = {
  ...THINGS,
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
  leafy: (
    <>
      <path d="M38 66C10 64 2 40 12 20C34 20 48 36 52 60ZM82 66C110 64 118 40 108 20C86 20 72 36 68 60Z" fill="#4DB37F" />
      <path d="M60 8C86 10 92 38 82 62H38C28 38 34 10 60 8Z" fill="#2F9E6A" />
      <path d="M60 26V56M22 32L40 54M98 32L80 54" stroke="#8CC78A" strokeWidth="5" strokeLinecap="round" />
      <path d="M36 60Q60 48 84 60C86 78 102 92 98 114Q92 136 60 136Q28 136 22 114C18 92 34 78 36 60Z" fill="#EAF5D8" />
      <Face y={94} />
    </>
  ),
  tomatoes: (
    <>
      <path d="M60 36C92 28 112 52 110 84C108 116 88 134 60 134C32 134 12 116 10 84C8 52 28 28 60 36Z" fill="#E8533F" />
      <path d="M60 38V18" stroke="#2F9E6A" strokeWidth="8" strokeLinecap="round" />
      <path d="M60 36L34 28L44 42L26 54L50 52L60 68L70 52L94 54L76 42L86 28Z" fill="#2F9E6A" stroke="#2F9E6A" strokeWidth="3" strokeLinejoin="round" />
      <Face y={92} />
    </>
  ),
  potatoes: (
    <>
      <path d="M40 30C66 14 104 34 108 72C112 108 88 134 56 132C24 130 8 104 14 76C18 54 22 40 40 30Z" fill="#C08A52" />
      <ellipse cx="44" cy="46" rx="6" ry="4" fill="#9A6836" />
      <ellipse cx="84" cy="52" rx="5" ry="4" fill="#9A6836" />
      <ellipse cx="90" cy="98" rx="6" ry="4" fill="#9A6836" />
      <ellipse cx="42" cy="114" rx="6" ry="4" fill="#9A6836" />
      <Face y={78} />
    </>
  ),
  onions: (
    <>
      <path d="M48 128L44 138M60 130V140M72 128L76 138" stroke="#8A4B2A" strokeWidth="4" strokeLinecap="round" />
      <path d="M60 8C64 34 110 46 110 86C110 116 88 132 60 132C32 132 10 116 10 86C10 46 56 34 60 8Z" fill="#B5639A" />
      <path d="M50 44C26 62 20 90 34 116M70 44C94 62 100 90 86 116" stroke="#D796C0" strokeWidth="5" strokeLinecap="round" />
      <Face y={84} />
    </>
  ),
  garlic: (
    <>
      <path d="M54 8H66C66 34 110 50 108 92C106 120 90 134 76 130Q60 138 44 130C30 134 14 120 12 92C10 50 54 34 54 8Z" fill="#FFFFFF" />
      <path d="M54 8H66Q66 24 72 36Q60 42 48 36Q54 24 54 8Z" fill="#CDB5DC" />
      <path d="M44 54C24 74 24 104 42 128M76 54C96 74 96 104 78 128" stroke="#DCCBE6" strokeWidth="5" strokeLinecap="round" />
      <Face y={86} />
    </>
  ),
  mushrooms: (
    <>
      <path d="M38 72H82Q80 100 90 124Q90 136 60 136Q30 136 30 124Q40 100 38 72Z" fill="#FFF4DA" />
      <path d="M6 68C6 30 32 10 60 10C88 10 114 30 114 68Q114 80 102 80H18Q6 80 6 68Z" fill="#B5683A" />
      <circle cx="32" cy="50" r="8" fill="#FFF4DA" />
      <circle cx="62" cy="32" r="9" fill="#FFF4DA" />
      <circle cx="90" cy="54" r="7" fill="#FFF4DA" />
      <Face y={98} />
    </>
  ),
  corn: (
    <>
      <path d="M60 6C86 6 96 48 92 92Q88 130 60 130Q32 130 28 92C24 48 34 6 60 6Z" fill="#FFF3A6" />
      <path d="M50 22H51M69 22H70M42 36H43M60 36H61M78 36H79M38 84H39M81 84H82M50 96H51M70 96H71" stroke="#E8B030" strokeWidth="9" strokeLinecap="round" />
      <path d="M60 138C18 138 4 98 12 58C38 70 52 100 60 138ZM60 138C102 138 116 98 108 58C82 70 68 100 60 138Z" fill="#2F9E6A" />
      <Face y={60} />
    </>
  ),
  cucumber: (
    <>
      <path d="M50 6C74 6 80 30 79 72C79 112 74 136 50 136C26 136 21 112 21 72C20 30 26 6 50 6Z" fill="#2F9E6A" />
      <path d="M36 24V38M50 18V34M64 24V38M36 96V112M50 104V120" stroke="#8CC78A" strokeWidth="5" strokeLinecap="round" />
      <circle cx="88" cy="110" r="27" fill="#2F9E6A" />
      <circle cx="88" cy="110" r="21" fill="#EAF5D8" />
      <path d="M88 99V101M88 119V121M77 110H79M97 110H99" stroke="#8CC78A" strokeWidth="5" strokeLinecap="round" />
      <g transform="translate(-10 0)"><Face y={62} /></g>
    </>
  ),
  chilli: (
    <>
      <path d="M62 24Q58 8 74 4" stroke="#2F9E6A" strokeWidth="8" strokeLinecap="round" />
      <path d="M28 40C28 22 94 20 94 42C96 92 62 130 18 138Q8 136 14 128C36 104 30 72 28 40Z" fill="#E0322F" />
      <path d="M26 44Q24 20 61 20Q98 20 96 44Q86 52 78 44Q70 52 61 44Q52 52 44 44Q36 52 26 44Z" fill="#2F9E6A" />
      <Face y={70} />
    </>
  ),
  pumpkin: (
    <>
      <path d="M52 46Q52 22 68 10L80 20Q68 28 70 46Z" fill="#2F9E6A" />
      <ellipse cx="32" cy="88" rx="28" ry="42" fill="#D9661C" />
      <ellipse cx="88" cy="88" rx="28" ry="42" fill="#D9661C" />
      <ellipse cx="60" cy="88" rx="35" ry="48" fill="#F07F2E" />
      <Face y={88} />
    </>
  ),
  eggplant: (
    <>
      <path d="M60 24Q58 12 68 4" stroke="#2F9E6A" strokeWidth="9" strokeLinecap="round" />
      <path d="M60 28C88 28 84 56 96 78C110 108 92 136 60 136C28 136 10 108 24 78C36 56 32 28 60 28Z" fill="#8A5CC2" />
      <path d="M28 52Q28 20 60 20Q92 20 92 52L76 44L60 58L44 44Z" fill="#2F9E6A" />
      <path d="M28 94Q28 84 34 76" stroke="#B594E0" strokeWidth="6" strokeLinecap="round" />
      <Face y={92} />
    </>
  ),
  oranges: (
    <>
      <circle cx="60" cy="84" r="51" fill="#F58222" />
      <path d="M60 38V24" stroke="#6B3420" strokeWidth="7" strokeLinecap="round" />
      <path d="M62 34Q72 10 102 16Q94 42 62 34Z" fill="#2F9E6A" />
      <path d="M30 62H30.1M42 52H42.1M90 104H90.1M78 116H78.1M92 90H92.1" stroke="#CF6410" strokeWidth="6" strokeLinecap="round" />
      <Face y={84} />
    </>
  ),
  grapes: (
    <>
      <path d="M60 36V10" stroke="#6B3420" strokeWidth="7" strokeLinecap="round" />
      <path d="M62 28Q74 4 104 12Q96 36 62 28Z" fill="#2F9E6A" />
      <path d="M30 46H90L74 112H46Z" fill="#7A56C8" />
      <circle cx="22" cy="54" r="18" fill="#7A56C8" />
      <circle cx="98" cy="54" r="18" fill="#7A56C8" />
      <circle cx="48" cy="48" r="18" fill="#9A7AE0" />
      <circle cx="74" cy="48" r="18" fill="#8665D2" />
      <circle cx="33" cy="82" r="18" fill="#8665D2" />
      <circle cx="87" cy="82" r="18" fill="#9A7AE0" />
      <circle cx="46" cy="106" r="18" fill="#7A56C8" />
      <circle cx="74" cy="106" r="18" fill="#8665D2" />
      <circle cx="60" cy="122" r="16" fill="#9A7AE0" />
      <circle cx="60" cy="80" r="25" fill="#AE92EA" />
      <Face y={77} />
    </>
  ),
  strawberries: (
    <>
      <path d="M60 36C86 24 114 38 108 70C102 104 76 136 60 136C44 136 18 104 12 70C6 38 34 24 60 36Z" fill="#F2455B" />
      <path d="M60 8L70 24L96 18L86 38L68 42L60 54L52 42L34 38L24 18L50 24Z" fill="#2F9E6A" stroke="#2F9E6A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M28 56V59M92 56V59M28 80V83M92 80V83M44 104V107M76 104V107M60 118V121" stroke="#FFE9A8" strokeWidth="5" strokeLinecap="round" />
      <Face y={74} />
    </>
  ),
  watermelon: (
    <>
      <path d="M2 50H118C118 98 92 130 60 130C28 130 2 98 2 50Z" fill="#2F9E6A" />
      <path d="M11 50H109C108 90 86 121 60 121C34 121 12 90 11 50Z" fill="#EAF5D8" />
      <path d="M18 50H102C101 84 82 112 60 112C38 112 19 84 18 50Z" fill="#F2455B" />
      <path d="M31 62V65M89 62V65M46 99V101M74 99V101" stroke="#4A1030" strokeWidth="5" strokeLinecap="round" />
      <Face y={77} />
    </>
  ),
  mangoes: (
    <>
      <path d="M76 32Q76 20 84 12" stroke="#6B3420" strokeWidth="7" strokeLinecap="round" />
      <path d="M74 28Q54 4 28 18Q42 40 74 28Z" fill="#2F9E6A" />
      <path d="M74 30C108 34 116 72 102 100C88 128 54 138 28 124C4 110 6 76 24 56C38 40 52 28 74 30Z" fill="#F7942B" />
      <path d="M74 30C108 34 116 72 102 100C102 72 94 48 74 30Z" fill="#E8533F" />
      <g transform="translate(-6 0)"><Face y={86} /></g>
    </>
  ),
  pineapple: (
    <>
      <path d="M60 56C38 52 22 36 20 16C36 18 44 26 48 34C46 20 52 8 60 0C68 8 74 20 72 34C76 26 84 18 100 16C98 36 82 52 60 56Z" fill="#2F9E6A" />
      <path d="M60 46C90 46 98 70 96 94C94 124 80 138 60 138C40 138 26 124 24 94C22 70 30 46 60 46Z" fill="#E8902A" />
      <path d="M36 58L50 72M60 50L76 66M84 58L70 72M60 50L44 66M34 110L54 130M50 112L72 134M86 110L66 130M70 112L48 134" stroke="#BF6A12" strokeWidth="4" strokeLinecap="round" />
      <Face y={90} />
    </>
  ),
  pears: (
    <>
      <path d="M60 32Q58 18 66 8" stroke="#6B3420" strokeWidth="7" strokeLinecap="round" />
      <path d="M66 24Q78 4 100 12Q92 34 66 24Z" fill="#2F9E6A" />
      <path d="M60 28C80 28 84 48 88 62C94 76 108 84 106 106C104 128 84 137 60 137C36 137 16 128 14 106C12 84 26 76 32 62C36 48 40 28 60 28Z" fill="#A9CC5C" />
      <path d="M26 104Q26 94 34 86" stroke="#D5E8A0" strokeWidth="6" strokeLinecap="round" />
      <Face y={94} />
    </>
  ),
  avocado: (
    <>
      <path d="M60 4C88 4 94 32 100 54C110 70 114 84 112 98C108 126 86 138 60 138C34 138 12 126 8 98C6 84 10 70 20 54C26 32 32 4 60 4Z" fill="#3E7D4C" />
      <path d="M60 14C82 14 86 38 91 58C100 72 103 84 101 96C98 118 80 128 60 128C40 128 22 118 19 96C17 84 20 72 29 58C34 38 38 14 60 14Z" fill="#E3EFA4" />
      <circle cx="60" cy="102" r="19" fill="#8A4B2A" />
      <path d="M50 98Q52 92 58 90" stroke="#B5723F" strokeWidth="5" strokeLinecap="round" />
      <Face y={56} />
    </>
  ),
  lemons: (
    <>
      <path d="M60 44V30" stroke="#6B3420" strokeWidth="7" strokeLinecap="round" />
      <path d="M62 38Q72 14 102 20Q94 46 62 38Z" fill="#2F9E6A" />
      <path d="M2 86L16 76C22 52 40 40 60 40C80 40 98 52 104 76L118 86L104 96C98 120 80 132 60 132C40 132 22 120 16 96Z" fill="#FFF59A" />
      <path d="M104 96C98 120 80 132 60 132C40 132 22 120 16 96C28 116 42 123 60 123C78 123 92 116 104 96Z" fill="#E6BC36" />
      <Face y={80} />
    </>
  ),
  durian: (
    <>
      <path d="M60 36V12" stroke="#8A6A34" strokeWidth="11" strokeLinecap="round" />
      <path d="M60 26L68 37L81 29L84 42L99 39L97 53L111 56L104 68L116 77L105 86L114 98L100 102L103 116L89 115L86 129L74 122L60 136L46 122L34 129L31 115L17 116L20 102L6 98L15 86L4 77L16 68L9 56L23 53L21 39L36 42L39 29L52 37Z" fill="#94A83C" stroke="#94A83C" strokeWidth="3" strokeLinejoin="round" />
      <path d="M36 60L41 52L46 60M74 60L79 52L84 60M55 54L60 46L65 54M33 104L38 96L43 104M77 104L82 96L87 104M55 116L60 108L65 116" stroke="#6C7F22" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={80} />
    </>
  ),
  pork: (
    <>
      <path d="M78 88L98 120" stroke="#FFFFFF" strokeWidth="15" strokeLinecap="round" />
      <circle cx="91" cy="127" r="9" fill="#FFFFFF" />
      <circle cx="105" cy="119" r="9" fill="#FFFFFF" />
      <path d="M56 12C90 8 112 32 108 62C104 90 84 100 60 108C32 116 8 96 10 62C12 34 30 14 56 12Z" fill="#FFF0EA" />
      <path d="M57 22C82 20 100 38 97 61C94 82 78 90 58 97C36 104 19 88 20 62C22 40 36 24 57 22Z" fill="#FF9DA8" />
      <path d="M32 54Q36 38 52 34" stroke="#FFD3D6" strokeWidth="6" strokeLinecap="round" />
      <Face y={62} />
    </>
  ),
  beef: (
    <>
      <path d="M28 34C52 12 108 24 114 64C118 100 92 118 72 116C56 114 52 134 30 130C4 124 2 94 8 74C12 58 16 44 28 34Z" fill="#FFF0E0" />
      <path d="M36 44C56 28 98 36 103 66C106 92 88 106 70 105C50 104 48 120 32 118C14 114 14 92 18 76C20 62 26 52 36 44Z" fill="#CF4052" />
      <path d="M62 44Q76 44 86 54M30 102Q32 94 40 92M80 94Q88 90 92 82" stroke="#FFC9C4" strokeWidth="5" strokeLinecap="round" />
      <Face y={69} />
    </>
  ),
  sausages: (
    <>
      <path d="M15 40L11 28M105 40L109 28" stroke="#8E3424" strokeWidth="8" strokeLinecap="round" />
      <path d="M19 56C34 102 86 102 101 56" stroke="#CF5F42" strokeWidth="36" strokeLinecap="round" />
      <path d="M12 68L28 54M25 88L39 70M108 68L92 54M95 88L81 70" stroke="#8E3424" strokeWidth="6" strokeLinecap="round" />
      <Face y={87} />
    </>
  ),
  prawns: (
    <>
      <path d="M88 26Q106 22 114 6M80 22Q92 14 94 2" stroke="#D9562E" strokeWidth="4" strokeLinecap="round" />
      <path d="M80 112L112 98Q118 112 108 118Q116 128 106 136L78 128Z" fill="#D9562E" />
      <path d="M14 76C10 38 40 14 78 20C106 24 112 48 102 66C94 76 78 70 76 84C74 96 84 100 92 102Q94 120 84 132C46 138 18 114 14 76Z" fill="#FF8F66" />
      <path d="M20 96Q36 96 46 84M34 116Q48 110 56 98M58 130Q66 120 68 106" stroke="#FFC9AE" strokeWidth="5" strokeLinecap="round" />
      <g transform="translate(-2 0)"><Face y={52} /></g>
    </>
  ),
  dumplings: (
    <>
      <path d="M8 102C2 78 12 60 20 56Q22 42 36 42Q44 30 60 32Q76 30 84 42Q98 42 100 56C108 60 118 78 112 102Z" fill="#FFF8E8" />
      <path d="M26 58Q36 62 40 74M46 42Q51 48 51 56M74 42Q69 48 69 56M94 58Q84 62 80 74" stroke="#E5C796" strokeWidth="5" strokeLinecap="round" />
      <path d="M2 100H118V126Q118 134 110 134H10Q2 134 2 126Z" fill="#B98350" />
      <path d="M2 112H118" stroke="#96632F" strokeWidth="5" />
      <Face y={80} />
    </>
  ),
  pasta: (
    <>
      <path d="M16 6H104L92 70L104 136H16L28 70Z" fill="#FFF0B8" />
      <path d="M30 6L40 70L30 136M45 6L50 70L45 136M60 6V136M75 6L70 70L75 136M90 6L80 70L90 136" stroke="#DDA23C" strokeWidth="4" />
      <path d="M18 48H102V98H18Z" fill="#2F9E6A" />
      <path d="M18 55H102V91H18Z" fill="#FFFFFF" />
      <Face y={68} />
    </>
  ),
  flour: (
    <>
      <path d="M20 28H100L106 130Q106 136 100 136H20Q14 136 14 130Z" fill="#C79A68" />
      <path d="M24 10H96Q100 10 100 14V36H20V14Q20 10 24 10Z" fill="#A87A48" />
      <path d="M28 52H92V122H28Z" fill="#FFF8EA" />
      <path d="M60 118V98M60 110Q48 110 46 98Q58 98 60 110ZM60 110Q72 110 74 98Q62 98 60 110Z" stroke="#D9982F" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="#E8B95B" />
      <Face y={72} />
    </>
  ),
  sugar: (
    <>
      <path d="M26 14Q60 24 94 14L100 30V124Q100 132 92 132H28Q20 132 20 124V30Z" fill="#FF8FB0" />
      <path d="M20 44H100V92H20Z" fill="#FFFFFF" />
      <path d="M8 104H38V136H8ZM42 104H72V136H42Z" fill="#FFFFFF" />
      <path d="M32 104H38V136H32ZM66 104H72V136H66Z" fill="#DDE4F2" />
      <Face y={64} />
    </>
  ),
  cereal: (
    <>
      <path d="M16 10H92V136H16Z" fill="#4C7DE0" />
      <path d="M92 10L106 20V126L92 136Z" fill="#345FB8" />
      <path d="M24 92H84Q84 126 62 126H46Q24 126 24 92Z" fill="#FFFFFF" />
      <circle cx="36" cy="88" r="7" stroke="#F09A3E" strokeWidth="6" />
      <circle cx="54" cy="85" r="7" stroke="#E8533F" strokeWidth="6" />
      <circle cx="72" cy="88" r="7" stroke="#F09A3E" strokeWidth="6" />
      <path d="M24 92H84V99H24Z" fill="#FFFFFF" />
      <path d="M24 22H84V66H24Z" fill="#FFF4DA" />
      <g transform="translate(-6 0)"><Face y={40} /></g>
    </>
  ),
  nuts: (
    <>
      <path d="M60 4C86 4 96 26 90 48C88 60 90 66 96 78C108 108 90 138 60 138C30 138 12 108 24 78C30 66 32 60 30 48C24 26 34 4 60 4Z" fill="#CF9050" />
      <path d="M48 20V28M60 16V24M72 20V28M42 40V48M60 38V46M78 40V48M36 116L40 122M60 122V129M84 116L80 122M54 62V68M66 62V68" stroke="#9A6230" strokeWidth="5" strokeLinecap="round" />
      <Face y={92} />
    </>
  ),
  honey: (
    <>
      <path d="M42 36L24 10" stroke="#8A4B2A" strokeWidth="7" strokeLinecap="round" />
      <path d="M32 5L14 15M36 13L18 23" stroke="#B5683A" strokeWidth="6" strokeLinecap="round" />
      <path d="M28 44C6 62 6 118 30 136H90C114 118 114 62 92 44Z" fill="#E88A1E" />
      <path d="M22 30H98Q104 30 104 36V42Q104 48 98 48H22Q16 48 16 42V36Q16 30 22 30Z" fill="#FFF4DA" />
      <path d="M24 48H96V58Q90 70 84 58Q80 52 76 60V66Q70 78 64 66V60Q60 54 56 58Q50 64 46 58Q42 54 38 64Q30 74 24 58Z" fill="#FFE08A" />
      <Face y={94} />
    </>
  ),
  ketchup: (
    <>
      <path d="M54 4H66L72 24H48Z" fill="#FFFFFF" />
      <rect x="38" y="22" width="44" height="18" rx="5" fill="#FFFFFF" />
      <path d="M38 40H82Q98 48 98 68V126Q98 136 88 136H32Q22 136 22 126V68Q22 48 38 40Z" fill="#DB2F2F" />
      <path d="M60 66C80 60 92 74 90 92C88 112 76 122 60 122C44 122 32 112 30 92C28 74 40 60 60 66Z" fill="#FFF4DA" />
      <path d="M60 72L46 66L54 62L60 54L66 62L74 66Z" fill="#2F9E6A" stroke="#2F9E6A" strokeWidth="3" strokeLinejoin="round" />
      <Face y={92} />
    </>
  ),
  butter: (
    <>
      <path d="M12 62L30 42H106L88 62Z" fill="#FFFBDC" />
      <path d="M88 62L106 42V98L88 116Z" fill="#E6C04A" />
      <path d="M12 62H88V116H12Z" fill="#FFF19C" />
      <path d="M2 112H118L106 130Q104 134 98 134H22Q16 134 14 130Z" fill="#6FA8F5" />
      <g transform="translate(-10 0)"><Face y={84} /></g>
    </>
  ),
  spices: (
    <>
      <path d="M24 40H96V126Q96 136 86 136H34Q24 136 24 126Z" fill="#C4511F" />
      <path d="M34 8H86Q98 8 98 20V42H22V20Q22 8 34 8Z" fill="#F3F6FC" />
      <path d="M22 34H98V44H22Z" fill="#C6D0E6" />
      <path d="M42 21H42.1M60 17H60.1M78 21H78.1M51 27H51.1M69 27H69.1" stroke="#6B3420" strokeWidth="6" strokeLinecap="round" />
      <path d="M24 62H96V110H24Z" fill="#FFF4DA" />
      <Face y={82} />
    </>
  ),
  seaweed: (
    <>
      <path d="M30 6L110 20L96 126L16 112Z" fill="#1F5E47" />
      <path d="M12 18Q36 12 60 18T108 18V132Q84 138 60 132T12 132Z" fill="#2E7F60" />
      <path d="M26 32H42M70 36H92M30 120H52M78 118H94" stroke="#5CA888" strokeWidth="5" strokeLinecap="round" />
      <path d="M12 50H108V104H12Z" fill="#FFF4DA" />
      <Face y={72} />
    </>
  ),
  chocolate: (
    <>
      <path d="M24 4H76Q76 16 86 16Q88 26 98 26V76H24Z" fill="#6B3420" />
      <path d="M32 12H54V30H32ZM64 12H68Q70 22 80 24V30H64ZM32 38H54V54H32ZM64 38H90V54H64Z" fill="#94552F" />
      <path d="M18 62L28 52L39 62L50 52L60 62L70 52L81 62L92 52L102 62V80H18Z" fill="#E6ECF8" />
      <path d="M18 72H102V130Q102 136 96 136H24Q18 136 18 130Z" fill="#E8533F" />
      <path d="M26 82H94V126H26Z" fill="#FFF4DA" />
      <Face y={99} />
    </>
  ),
  candy: (
    <>
      <path d="M60 90V136" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" />
      <circle cx="60" cy="53" r="49" fill="#FFFFFF" />
      <circle cx="60" cy="53" r="40" stroke="#F2455B" strokeWidth="18" strokeDasharray="20.94 20.94" />
      <circle cx="60" cy="53" r="32" fill="#FFC2D4" />
      <Face y={50} />
    </>
  ),
  cake: (
    <>
      <path d="M4 68L82 38Q114 48 116 68Z" fill="#FFFFFF" />
      <path d="M4 68H116V130Q116 134 112 134H8Q4 134 4 130Z" fill="#FFE2B8" />
      <path d="M4 66H116V76Q108 86 100 77Q92 70 84 78Q76 86 68 78Q60 71 52 78Q44 86 36 78Q28 71 20 78Q12 86 4 76Z" fill="#FF8FB0" />
      <path d="M4 118H116V126H4Z" fill="#FF8FB0" />
      <path d="M78 20C90 14 100 22 97 34C94 44 86 52 80 52C72 50 64 42 64 32C64 22 70 16 78 20Z" fill="#F2455B" />
      <path d="M80 20Q78 10 84 6" stroke="#2F9E6A" strokeWidth="6" strokeLinecap="round" />
      <Face y={93} />
    </>
  ),
  pastries: (
    <>
      <path d="M4 112C0 62 30 34 60 34C90 34 120 62 116 112C114 126 98 126 92 114C86 102 76 98 60 98C44 98 34 102 28 114C22 126 6 126 4 112Z" fill="#CF7F34" />
      <path d="M38 40C30 54 32 84 40 101C48 98 72 98 80 101C88 84 90 54 82 40C68 32 52 32 38 40Z" fill="#E8A255" />
      <path d="M18 64Q20 84 32 106M102 64Q100 84 88 106" stroke="#A65E1E" strokeWidth="5" strokeLinecap="round" />
      <Face y={66} />
    </>
  ),
  water: (
    <>
      <rect x="44" y="2" width="32" height="18" rx="5" fill="#4C7DE0" />
      <path d="M46 20H74V30Q96 40 96 60V126Q96 136 86 136H34Q24 136 24 126V60Q24 40 46 30Z" fill="#AEDDF7" />
      <path d="M24 62H96V108H24Z" fill="#FFFFFF" />
      <path d="M24 100Q33 92 42 100T60 100T78 100T96 100V110H24Z" fill="#4C7DE0" />
      <path d="M36 50Q40 42 48 40" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
      <Face y={78} />
    </>
  ),
  juice: (
    <>
      <path d="M70 40V12L94 4" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 46L26 32H106L94 46Z" fill="#FFC08A" />
      <path d="M94 46L106 32V124L94 136Z" fill="#CF6410" />
      <path d="M14 46H94V136H14Z" fill="#F58222" />
      <path d="M24 100H84A30 30 0 0 1 24 100Z" fill="#FFF4DA" />
      <path d="M31 100H77A23 23 0 0 1 31 100Z" fill="#FFB347" />
      <path d="M54 100V121M54 100L40 116M54 100L68 116" stroke="#FFF4DA" strokeWidth="3" />
      <g transform="translate(-6 0)"><Face y={66} /></g>
    </>
  ),
  beer: (
    <>
      <path d="M86 58H98Q112 58 112 72V96Q112 110 98 110H86" stroke="#DDE6F5" strokeWidth="11" />
      <path d="M14 36H90V126Q90 136 80 136H24Q14 136 14 126Z" fill="#E8902A" />
      <path d="M26 110V122M78 110V122M52 116V124" stroke="#FFC46B" strokeWidth="6" strokeLinecap="round" />
      <path d="M14 56C0 52 2 30 18 30C18 14 38 8 48 18C58 6 78 10 80 24C98 22 104 48 90 54V60Q90 68 82 68Q74 68 74 60Q70 54 66 60V66Q66 76 57 76Q48 76 48 66V60Q42 54 38 60Q34 68 24 66Q14 64 14 56Z" fill="#FFFFFF" />
      <g transform="translate(-8 0)"><Face y={88} /></g>
    </>
  ),
  wine: (
    <>
      <path d="M60 84V126" stroke="#F3F6FC" strokeWidth="9" />
      <path d="M30 136Q30 122 60 122Q90 122 90 136Z" fill="#F3F6FC" />
      <path d="M26 4H94C104 56 90 92 60 92C30 92 16 56 26 4Z" fill="#F3F6FC" />
      <path d="M29 28Q45 20 60 28T91 28C95 62 82 84 60 84C38 84 25 62 29 28Z" fill="#D6345A" />
      <Face y={51} />
    </>
  ),
  bubbletea: (
    <>
      <path d="M66 30L76 4" stroke="#F2455B" strokeWidth="11" strokeLinecap="round" />
      <path d="M22 44Q24 20 60 20Q96 20 98 44Z" fill="#F3F6FC" />
      <path d="M22 46H98L88 130Q87 136 80 136H40Q33 136 32 130Z" fill="#D9A277" />
      <rect x="14" y="38" width="92" height="12" rx="6" fill="#FFFFFF" />
      <path d="M44 126H44.1M60 128H60.1M76 126H76.1M40 111H40.1M54 113H54.1M68 111H68.1M81 112H81.1" stroke="#4A2018" strokeWidth="12" strokeLinecap="round" />
      <Face y={74} />
    </>
  ),
  pizza: (
    <>
      <path d="M12 40Q60 18 108 40L64 134Q60 140 56 134Z" fill="#FFE9A8" />
      <circle cx="34" cy="57" r="9" fill="#E8533F" />
      <circle cx="87" cy="55" r="9" fill="#E8533F" />
      <circle cx="61" cy="104" r="9" fill="#E8533F" />
      <path d="M10 46Q0 42 4 30Q60 -6 116 30Q120 42 110 46Q60 22 10 46Z" fill="#C97B45" />
      <Face y={70} />
    </>
  ),
  burger: (
    <>
      <path d="M8 66C8 32 32 16 60 16C88 16 112 32 112 66Z" fill="#D58A42" />
      <path d="M40 30L46 27M62 24H68M84 32L88 36" stroke="#FFF0D2" strokeWidth="5" strokeLinecap="round" />
      <path d="M12 100H108V110Q108 130 88 130H32Q12 130 12 110Z" fill="#D58A42" />
      <path d="M8 84H112V96Q112 104 104 104H16Q8 104 8 96Z" fill="#6B3420" />
      <path d="M4 66H116Q118 80 108 80Q102 80 96 74Q90 86 80 80Q72 74 66 82Q58 88 50 80Q42 74 36 82Q28 88 22 78Q16 82 10 80Q2 78 4 66Z" fill="#5DB36A" />
      <Face y={46} />
    </>
  ),
  fries: (
    <>
      <path d="M24 26H38V80H24ZM44 8H58V80H44ZM64 18H78V80H64ZM84 30H97V80H84Z" fill="#FFF3A6" />
      <path d="M36 14H46V80H36ZM56 28H66V80H56ZM76 6H86V80H76Z" fill="#F0C050" stroke="#F0C050" />
      <path d="M14 60Q60 88 106 60L96 130Q95 136 88 136H32Q25 136 24 130Z" fill="#E8533F" />
      <Face y={99} />
    </>
  ),
  sushi: (
    <>
      <path d="M12 80H108V114Q108 130 92 130H28Q12 130 12 114Z" fill="#FFFFFF" />
      <path d="M2 82C6 48 32 36 60 36C88 36 114 48 118 82Q118 92 106 90Q60 78 14 90Q2 92 2 82Z" fill="#FF8355" />
      <path d="M28 78Q28 60 38 50M52 74Q52 56 60 44M76 75Q78 60 84 50M98 80Q102 72 100 64" stroke="#FFC6A8" strokeWidth="5" strokeLinecap="round" />
      <Face y={102} />
    </>
  ),
  tissues: (
    <>
      <path d="M4 74L18 54H102L116 74Z" fill="#D3C0F7" />
      <path d="M34 64C22 42 44 32 46 10C60 22 74 8 88 18C78 34 98 46 86 64Q60 72 34 64Z" fill="#FFFFFF" />
      <path d="M58 30Q66 42 62 58" stroke="#DDE4F2" strokeWidth="5" strokeLinecap="round" />
      <path d="M4 74H116V128Q116 134 110 134H10Q4 134 4 128Z" fill="#A98BEA" />
      <Face y={98} />
    </>
  ),
  toothpaste: (
    <>
      <path d="M18 12H102L86 108H34Z" fill="#FFFFFF" />
      <path d="M16 4H104V22H16Z" fill="#5CC0B8" />
      <path d="M31 84H89L86.5 100H33.5Z" fill="#E8533F" />
      <path d="M38 106H82V130Q82 136 76 136H44Q38 136 38 130Z" fill="#5CC0B8" />
      <path d="M50 114V128M60 114V128M70 114V128" stroke="#3E9C95" strokeWidth="4" strokeLinecap="round" />
      <Face y={52} />
    </>
  ),
  soap: (
    <>
      <circle cx="32" cy="40" r="15" fill="#E6F6FD" />
      <circle cx="62" cy="24" r="10" fill="#E6F6FD" />
      <circle cx="88" cy="42" r="18" fill="#E6F6FD" />
      <path d="M26 38Q28 32 34 32M79 40Q81 32 89 31" stroke="#8CCBE3" strokeWidth="4" strokeLinecap="round" />
      <rect x="4" y="60" width="112" height="72" rx="30" fill="#FF8FB0" />
      <rect x="14" y="68" width="92" height="52" rx="23" fill="#FFC2D4" />
      <Face y={90} />
    </>
  ),
  nappies: (
    <>
      <path d="M4 34H116V68Q116 78 106 80C90 86 88 106 86 124Q85 132 78 132H42Q35 132 34 124C32 106 30 86 14 80Q4 78 4 68Z" fill="#FFFFFF" />
      <path d="M4 34H116V50H4Z" fill="#8CCBE3" />
      <path d="M12 38H34V58H12ZM86 38H108V58H86Z" fill="#5FA9D0" />
      <path d="M46 132Q46 112 34 100M74 132Q74 112 86 100" stroke="#C9E4F0" strokeWidth="4" />
      <Face y={78} />
    </>
  ),
  pads: (
    <>
      <path d="M36 44L10 52Q2 72 10 92L36 100ZM84 44L110 52Q118 72 110 92L84 100Z" fill="#FF9DB9" />
      <rect x="26" y="4" width="68" height="134" rx="34" fill="#FFFFFF" />
      <rect x="35" y="13" width="50" height="116" rx="25" stroke="#FFC2D4" strokeWidth="5" />
      <Face y={68} />
    </>
  ),
  makeup: (
    <>
      <path d="M42 52V28Q50 8 78 4V52Z" fill="#E0325A" />
      <path d="M42 28Q50 8 78 4Q74 22 42 28Z" fill="#FF7E96" />
      <rect x="36" y="44" width="48" height="26" rx="3" fill="#F3F6FC" />
      <path d="M26 66H94V130Q94 136 88 136H32Q26 136 26 130Z" fill="#8E6BD8" />
      <Face y={94} />
    </>
  ),
  petfood: (
    <>
      <path d="M36 52L76 24" stroke="#FFFFFF" strokeWidth="14" />
      <circle cx="28" cy="48" r="10" fill="#FFFFFF" />
      <circle cx="38" cy="62" r="10" fill="#FFFFFF" />
      <circle cx="72" cy="14" r="10" fill="#FFFFFF" />
      <circle cx="84" cy="28" r="10" fill="#FFFFFF" />
      <path d="M18 86Q16 62 38 66Q46 50 62 58Q78 48 86 64Q106 62 102 86Z" fill="#94552F" />
      <path d="M36 76H36.1M58 68H58.1M80 74H80.1" stroke="#6B3420" strokeWidth="9" strokeLinecap="round" />
      <path d="M16 80H104L118 126Q120 136 110 136H10Q0 136 2 126Z" fill="#3FA9A0" />
      <Face y={102} />
    </>
  ),
  batteries: (
    <>
      <rect x="44" y="2" width="32" height="20" rx="4" fill="#C6D0E6" />
      <rect x="22" y="14" width="76" height="122" rx="10" fill="#2F9E6A" />
      <path d="M32 14H88Q98 14 98 24V54H22V24Q22 14 32 14Z" fill="#C97B45" />
      <path d="M60 24V44M50 34H70" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" />
      <path d="M50 124H70" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" />
      <Face y={82} />
    </>
  ),
  shoes: (
    <>
      <path d="M8 44Q22 58 40 40Q46 34 52 40C64 64 86 74 104 80Q116 86 114 110H8Z" fill="#4C7DE0" />
      <path d="M62 46L53 54M74 58L67 66M88 66L82 75" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
      <path d="M4 106H116V114Q116 126 104 126H16Q4 126 4 114Z" fill="#FFFFFF" />
      <g transform="translate(-18 0)"><Face y={82} /></g>
    </>
  ),
  kitchenware: (
    <>
      <path d="M20 76H11Q5 76 5 82V88Q5 94 11 94H20M100 76H109Q115 76 115 82V88Q115 94 109 94H100" stroke="#345FB8" strokeWidth="8" />
      <path d="M16 62H104V118Q104 136 86 136H34Q16 136 16 118Z" fill="#6FA8F5" />
      <circle cx="60" cy="26" r="10" fill="#6B3420" />
      <path d="M12 62Q14 34 60 34Q106 34 108 62Z" fill="#C9DDFA" />
      <path d="M10 58H110V66H10Z" fill="#345FB8" />
      <Face y={94} />
    </>
  ),
  electronics: (
    <>
      <rect x="22" y="2" width="76" height="136" rx="15" fill="#4A4468" />
      <rect x="30" y="16" width="60" height="104" rx="5" fill="#BFE6F5" />
      <path d="M52 9H68" stroke="#8B85AC" strokeWidth="4" strokeLinecap="round" />
      <circle cx="60" cy="129" r="4.5" fill="#8B85AC" />
      <path d="M36 98H48V110H36ZM54 98H66V110H54ZM72 98H84V110H72Z" fill="#4C7DE0" />
      <Face y={56} />
    </>
  ),
  stationery: (
    <>
      <path d="M30 24V14Q30 4 40 4H80Q90 4 90 14V24Z" fill="#FF9DB9" />
      <path d="M30 22H90V36H30Z" fill="#D3DCEE" />
      <path d="M30 36H90V94L60 138L30 94Z" fill="#FFE2B8" />
      <path d="M30 36H90V94Q80 104 75 94Q60 106 45 94Q40 104 30 94Z" fill="#4C7DE0" />
      <path d="M50 123L60 138L70 123Q60 118 50 123Z" fill="#4A1030" />
      <Face y={62} />
    </>
  ),
  books: (
    <>
      <path d="M30 106H104V132H30Q16 132 16 120Q16 106 30 106Z" fill="#FFF8EA" />
      <path d="M36 117H104M36 124H104" stroke="#E0CFB0" strokeWidth="2.5" />
      <path d="M14 22Q14 6 30 6H104V110H30Q20 110 20 120Q20 130 30 130H104V136H30Q14 136 14 120Z" fill="#8E6BD8" />
      <path d="M30 6V110Q20 110 14 118V22Q14 6 30 6Z" fill="#6A49B0" />
      <path d="M78 6H94V38L86 30L78 38Z" fill="#F2455B" />
      <g transform="translate(6 0)"><Face y={62} /></g>
    </>
  ),
  toys: (
    <>
      <ellipse cx="60" cy="112" rx="38" ry="26" fill="#A9683A" />
      <ellipse cx="60" cy="114" rx="20" ry="18" fill="#F0CFA2" />
      <circle cx="26" cy="26" r="16" fill="#A9683A" />
      <circle cx="94" cy="26" r="16" fill="#A9683A" />
      <circle cx="26" cy="26" r="8" fill="#F0CFA2" />
      <circle cx="94" cy="26" r="8" fill="#F0CFA2" />
      <ellipse cx="60" cy="54" rx="46" ry="42" fill="#C97B45" />
      <ellipse cx="60" cy="69" rx="14" ry="11" fill="#F0CFA2" />
      <Face y={54} />
    </>
  ),
  flowers: (
    <>
      <path d="M60 86V138" stroke="#2F9E6A" strokeWidth="8" strokeLinecap="round" />
      <path d="M60 128Q34 130 26 104Q54 102 60 128ZM60 122Q86 124 94 98Q66 96 60 122Z" fill="#2F9E6A" />
      <circle cx="60" cy="20" r="18" fill="#FF7E9F" />
      <circle cx="83" cy="30" r="18" fill="#FF9DB9" />
      <circle cx="92" cy="53" r="18" fill="#FF7E9F" />
      <circle cx="83" cy="75" r="18" fill="#FF9DB9" />
      <circle cx="60" cy="84" r="18" fill="#FF7E9F" />
      <circle cx="37" cy="75" r="18" fill="#FF9DB9" />
      <circle cx="28" cy="53" r="18" fill="#FF7E9F" />
      <circle cx="37" cy="30" r="18" fill="#FF9DB9" />
      <circle cx="60" cy="52" r="28" fill="#FFF4DA" />
      <Face y={49} />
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

/** The same inside another drawing, on a sheet of 120 by 140. */
export const drawingOf = (id: PictureId) => SMALL[id];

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

// The basket in parts, because in the game groceries fall between its back and its front
const BASKET_BACK = (
  <>
    <path d="M54 218C54 90 286 90 286 218" stroke="#C22A45" strokeWidth="15" strokeLinecap="round" />
    <path d="M38 222Q42 199 66 199H274Q298 199 302 222V230H38Z" fill="#A81C38" />
  </>
);
const BASKET_BODY = (
  <>
    <path d="M38 228H302L285 376Q281 408 249 408H91Q59 408 55 376Z" fill="#F2455B" />
    <path d="M40 238H300L298.5 251H41.5Z" fill="#DF374E" />
    <rect x="22" y="207" width="296" height="37" rx="18.5" fill="#FF6B7D" />
  </>
);
const BASKET_CHEEKS = (
  <>
    <ellipse cx="92" cy="334" rx="15" ry="11" fill="#FF8795" />
    <ellipse cx="248" cy="334" rx="15" ry="11" fill="#FF8795" />
  </>
);
const BASKET_SMILE = (
  <>
    <path d="M141 334Q170 342 199 334C204 333 206 337 205 341C200 360 186 369 170 369C154 369 140 360 135 341C134 337 136 333 141 334Z" fill="#4A1030" />
    <path d="M149 360Q170 344 191 360Q183 369 170 369Q157 369 149 360Z" fill="#FF9DB9" />
  </>
);

/** The basket of the game, in front of and behind what it catches. */
export const BasketPart = ({ part }: { part: 'back' | 'front' | 'hurt' }) =>
  part === 'back' ? BASKET_BACK : (
    <>
      {BASKET_BODY}
      {BASKET_CHEEKS}
      {part === 'hurt' ? (
        <>
          <path d="M110 292L134 304L110 316M230 292L206 304L230 316" stroke="#4A1030" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="170" cy="350" rx="15" ry="17" fill="#4A1030" />
        </>
      ) : (
        <>
          <ellipse cx="124" cy="302" rx="11" ry="15.5" fill="#4A1030" />
          <circle cx="127.5" cy="296" r="4.5" fill="#FFFFFF" />
          <ellipse cx="216" cy="302" rx="11" ry="15.5" fill="#4A1030" />
          <circle cx="219.5" cy="296" r="4.5" fill="#FFFFFF" />
          {BASKET_SMILE}
        </>
      )}
    </>
  );

/** A price label that nobody can read. */
const LABEL = (
  <>
    <path d="M8 20Q8 10 18 10H102Q112 10 112 20V138H8Z" fill="#FFFFFF" />
    <path d="M8 20Q8 10 18 10H102Q112 10 112 20V34H8Z" fill="#FFD34E" />
    <path d="M22 84q6-9 12 0t12 0t12 0" stroke="#F3B7C9" strokeWidth="5" strokeLinecap="round" />
    <path d="M70 84q5-9 10 0t10 0t10 0" stroke="#F3B7C9" strokeWidth="8" strokeLinecap="round" />
    <Face y={54} />
  </>
);

/** Where the top of a grocery in the basket is, and where it stands. */
const LEVEL = 76;
const FLOOR = 243.2;

/** With `asking` it looks up at the grocery and wonders. */
export function Basket({ holds, pokes, asking = false }: { holds: SeatedId | PictureId | 'label' | undefined; pokes: number; asking?: boolean }) {
  const g = SEATED[isSeated(holds) ? holds : 'receipt'];
  const small = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    // A tall one, such as a pen, gets a little smaller, so that its top is level with the others
    const el = small.current;
    if (!el) return;
    const { y } = el.getBBox();
    const scale = Math.min(1.4, (FLOOR - LEVEL) / (138 - y));
    el.setAttribute('transform', `translate(${170 - 60 * scale} ${FLOOR - 138 * scale}) scale(${scale})`);
    // A poke draws it anew
  }, [holds, pokes]);
  return (
    // The box starts at the top of the grocery and ends under the shadow
    <svg aria-hidden="true" viewBox="0 74.4 340 350.6" preserveAspectRatio="xMidYMin meet" fill="none">
      <ellipse cx="170" cy="414" rx="128" ry="11" fill="#4A1030" opacity=".14" />
      {BASKET_BACK}
      <g key={pokes} className="jump" data-grocery={holds}>
        {/* Any other grocery is its small drawing, a little higher so that its face clears the rim */}
        {!isSeated(holds) && <g ref={small}>{holds === 'label' ? LABEL : holds ? SMALL[holds] : <>{PACKET}<Face y={78} /></>}</g>}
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
      {BASKET_BODY}
      <g className="blink">
        <ellipse cx="124" cy="302" rx="11" ry="15.5" fill="#4A1030" />
        <circle cx={asking ? 126 : 127.5} cy={asking ? 293 : 296} r={asking ? 5.5 : 4.5} fill="#FFFFFF" />
        <ellipse cx="216" cy="302" rx="11" ry="15.5" fill="#4A1030" />
        <circle cx={asking ? 214 : 219.5} cy={asking ? 293 : 296} r={asking ? 5.5 : 4.5} fill="#FFFFFF" />
      </g>
      {BASKET_CHEEKS}
      {asking ? (
        <ellipse cx="170" cy="348" rx="13" ry="15" fill="#4A1030" />
      ) : (
        BASKET_SMILE
      )}
    </svg>
  );
}
