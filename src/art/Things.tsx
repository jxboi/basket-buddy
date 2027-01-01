import { Face } from './Face';

// More items in the same 120 by 140 box as in Grocery.tsx: things for the home, from other shops, and more food

export const THINGS = {
  washer: (
    <>
      <rect x="10" y="8" width="100" height="126" rx="12" fill="#F3F6FC" />
      <path d="M10 20Q10 8 22 8H98Q110 8 110 20V34H10Z" fill="#D3DCEE" />
      <circle cx="28" cy="21" r="6" fill="#6FA8F5" />
      <rect x="72" y="16" width="28" height="10" rx="4" fill="#4C7DE0" />
      <circle cx="60" cy="84" r="43" fill="#A9B4CC" />
      <circle cx="60" cy="84" r="34" fill="#BFE6F5" />
      <path d="M30 99Q45 92 60 99T90 99A34 34 0 0 1 30 99Z" fill="#6FA8F5" />
      <Face y={74} />
    </>
  ),
  dishwasher: (
    <>
      <rect x="8" y="8" width="104" height="126" rx="8" fill="#F3F6FC" />
      <path d="M8 16Q8 8 16 8H104Q112 8 112 16V30H8Z" fill="#4C7DE0" />
      <path d="M22 19H44" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="96" cy="19" r="5" fill="#FFFFFF" />
      <rect x="18" y="38" width="84" height="38" rx="4" fill="#4A4468" />
      <path d="M22 72A16 16 0 0 1 54 72Z" fill="#FFFFFF" />
      <path d="M44 72A16 16 0 0 1 76 72Z" fill="#FF9DB9" />
      <path d="M66 72A16 16 0 0 1 98 72Z" fill="#FFFFFF" />
      <Face y={100} />
    </>
  ),
  fridge: (
    <>
      <path d="M28 130H42V139H28ZM78 130H92V139H78Z" fill="#3FA9A0" />
      <rect x="20" y="2" width="80" height="131" rx="10" fill="#5CC0B8" />
      <path d="M20 50H100" stroke="#3FA9A0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M32 20V38M32 64V90" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(4 0)"><Face y={84} /></g>
    </>
  ),
  aircon: (
    <>
      <rect x="2" y="32" width="116" height="56" rx="12" fill="#F3F6FC" />
      <path d="M2 74H118V76Q118 88 106 88H14Q2 88 2 76Z" fill="#D3DCEE" />
      <path d="M16 81H104" stroke="#A9B4CC" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="104" cy="46" r="4" fill="#2F9E6A" />
      <Face y={52} />
      <path d="M30 102Q22 112 30 122M60 102Q52 112 60 122M90 102Q82 112 90 122" stroke="#4C7DE0" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  tv: (
    <>
      <rect x="2" y="20" width="116" height="84" rx="8" fill="#4A4468" />
      <rect x="10" y="28" width="100" height="68" rx="4" fill="#BFE6F5" />
      <path d="M50 104H70V118H50Z" fill="#4A4468" />
      <rect x="32" y="114" width="56" height="12" rx="6" fill="#4A4468" />
      <Face y={58} />
    </>
  ),
  fan: (
    <>
      <path d="M54 100H66V126H54Z" fill="#D3DCEE" />
      <rect x="30" y="122" width="60" height="13" rx="6" fill="#4C7DE0" />
      <circle cx="60" cy="54" r="51" fill="#F3F6FC" />
      <path d="M60 54C30 40 34 8 60 8C72 8 68 34 60 54ZM60 54C74 24 106 28 106 54C106 66 80 62 60 54ZM60 54C90 68 86 100 60 100C48 100 52 74 60 54ZM60 54C46 84 14 80 14 54C14 42 40 46 60 54Z" fill="#6FA8F5" />
      <circle cx="60" cy="54" r="50" stroke="#A9B4CC" strokeWidth="4" />
      <circle cx="60" cy="54" r="25" fill="#FFFFFF" />
      <Face y={50} />
    </>
  ),
  ricecooker: (
    <>
      <path d="M4 68H16V86H4ZM104 68H116V86H104Z" fill="#A9B4CC" />
      <path d="M12 62H108V106Q108 132 84 132H36Q12 132 12 106Z" fill="#FFFFFF" />
      <path d="M12 62Q14 26 60 26Q106 26 108 62Z" fill="#D3DCEE" />
      <rect x="46" y="16" width="28" height="13" rx="6" fill="#F2455B" />
      <path d="M12 62H108" stroke="#A9B4CC" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="46" y="112" width="28" height="11" rx="5" fill="#F2455B" />
      <Face y={82} />
    </>
  ),
  microwave: (
    <>
      <path d="M14 112H28V121H14ZM92 112H106V121H92Z" fill="#A9B4CC" />
      <rect x="2" y="30" width="116" height="84" rx="8" fill="#F3F6FC" />
      <rect x="9" y="38" width="78" height="68" rx="5" fill="#4A4468" />
      <rect x="15" y="44" width="66" height="56" rx="3" fill="#BFE6F5" />
      <circle cx="102" cy="52" r="8" fill="#A9B4CC" />
      <path d="M96 74H108M96 86H108M96 98H108" stroke="#A9B4CC" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(-12 0)"><Face y={68} /></g>
    </>
  ),
  oven: (
    <>
      <rect x="10" y="6" width="100" height="128" rx="8" fill="#F3F6FC" />
      <circle cx="27" cy="20" r="6" fill="#E8533F" />
      <circle cx="49" cy="20" r="6" fill="#E8533F" />
      <circle cx="71" cy="20" r="6" fill="#E8533F" />
      <circle cx="93" cy="20" r="6" fill="#E8533F" />
      <path d="M24 38H96" stroke="#A9B4CC" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="18" y="48" width="84" height="76" rx="6" fill="#4A4468" />
      <rect x="27" y="57" width="66" height="58" rx="4" fill="#FFB95E" />
      <path d="M28 106H92" stroke="#E88A3C" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={80} />
    </>
  ),
  toaster: (
    <>
      <path d="M34 52V22Q26 8 42 6H78Q94 8 86 22V52Z" fill="#C97B45" />
      <path d="M42 52V24Q38 14 46 14H74Q82 14 78 24V52Z" fill="#FFF4DA" />
      <path d="M20 120H36V130H20ZM84 120H100V130H84Z" fill="#3FA9A0" />
      <rect x="106" y="66" width="12" height="18" rx="4" fill="#F3F6FC" />
      <rect x="8" y="46" width="102" height="78" rx="16" fill="#5CC0B8" />
      <path d="M26 57H92" stroke="#3FA9A0" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={84} />
    </>
  ),
  kettle: (
    <>
      <path d="M92 50Q122 48 112 98" stroke="#345FB8" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M26 64L2 50L6 40L32 48Z" fill="#4C7DE0" />
      <path d="M30 44H90L104 126Q104 132 98 132H22Q16 132 16 126Z" fill="#6FA8F5" />
      <path d="M28 46Q30 28 60 28Q90 28 92 46Z" fill="#4C7DE0" />
      <circle cx="60" cy="21" r="8" fill="#6B3420" />
      <Face y={90} />
    </>
  ),
  blender: (
    <>
      <path d="M90 26Q114 26 108 52Q106 64 86 64" stroke="#D3DCEE" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M26 12H94L86 86H34Z" fill="#BFE6F5" />
      <path d="M30 44Q45 37 60 44T90 44L86 86H34Z" fill="#FF9DB9" />
      <rect x="22" y="2" width="76" height="14" rx="6" fill="#4A4468" />
      <path d="M28 86H92L104 128Q104 134 98 134H22Q16 134 16 128Z" fill="#F2455B" />
      <Face y={105} />
    </>
  ),
  coffeemachine: (
    <>
      <rect x="14" y="4" width="92" height="130" rx="10" fill="#E8533F" />
      <rect x="26" y="50" width="68" height="70" rx="6" fill="#4A4468" />
      <path d="M48 50H72V60H48Z" fill="#A9B4CC" />
      <path d="M60 62V80" stroke="#E8902A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M80 88Q90 88 89 95Q88 102 78 102" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M40 80H80V102Q80 112 70 112H50Q40 112 40 102Z" fill="#FFFFFF" />
      <Face y={24} />
    </>
  ),
  vacuumcleaner: (
    <>
      <path d="M44 62C40 24 62 8 84 14Q100 18 98 40L104 118" stroke="#A9B4CC" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M84 114H112Q118 114 118 122V130H80V122Q80 114 84 114Z" fill="#4A4468" />
      <path d="M4 100C4 70 20 56 42 56C66 56 78 74 78 100V110H4Z" fill="#F2455B" />
      <path d="M4 106H78V112Q78 120 70 120H12Q4 120 4 112Z" fill="#C92B47" />
      <circle cx="22" cy="122" r="11" fill="#4A4468" />
      <circle cx="60" cy="122" r="11" fill="#4A4468" />
      <circle cx="22" cy="122" r="4" fill="#D3DCEE" />
      <circle cx="60" cy="122" r="4" fill="#D3DCEE" />
      <g transform="translate(-19 0)">
        <Face y={80} />
      </g>
    </>
  ),
  iron: (
    <>
      <path d="M38 64Q44 26 76 28H96Q110 30 106 60" stroke="#345FB8" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 106Q10 60 60 54H112V106Z" fill="#6FA8F5" />
      <path d="M2 104H114V117H2Z" fill="#A9B4CC" />
      <g transform="translate(12 0)"><Face y={80} /></g>
    </>
  ),
  hairdryer: (
    <>
      <path d="M38 78H66L60 128Q60 135 54 135H42Q36 135 36 128Z" fill="#8E6BD8" />
      <path d="M88 38H116V78H88Z" fill="#8E6BD8" />
      <rect x="4" y="28" width="90" height="60" rx="29" fill="#FF9DB9" />
      <path d="M18 46Q24 38 34 37" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(-8 0)"><Face y={54} /></g>
    </>
  ),
  airfryer: (
    <>
      <path d="M20 30Q22 6 60 6Q98 6 100 30L106 124Q106 134 96 134H24Q14 134 14 124Z" fill="#4A4468" />
      <circle cx="60" cy="24" r="11" fill="#F3F6FC" />
      <path d="M60 24L65 18" stroke="#F2455B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 46H100L104 120Q104 124 100 124H20Q16 124 16 120Z" fill="#A9B4CC" />
      <rect x="40" y="94" width="40" height="16" rx="7" fill="#4A4468" />
      <Face y={66} />
    </>
  ),
  stove: (
    <>
      <path d="M22 68Q16 46 35 28Q54 46 48 68ZM72 68Q66 46 85 28Q104 46 98 68Z" fill="#6FA8F5" />
      <path d="M29 68Q27 56 35 46Q43 56 41 68ZM79 68Q77 56 85 46Q93 56 91 68Z" fill="#FFFFFF" />
      <path d="M16 70H54M66 70H104" stroke="#4A4468" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="4" y="74" width="112" height="56" rx="10" fill="#D3DCEE" />
      <circle cx="21" cy="102" r="8" fill="#F2455B" />
      <circle cx="99" cy="102" r="8" fill="#F2455B" />
      <Face y={97} />
    </>
  ),
  airpurifier: (
    <>
      <path d="M36 24Q30 18 36 13T36 3M60 24Q54 18 60 13T60 3M84 24Q78 18 84 13T84 3" stroke="#6FA8F5" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M32 126H46V136H32ZM74 126H88V136H74Z" fill="#4A4468" />
      <rect x="20" y="30" width="80" height="100" rx="14" fill="#F3F6FC" />
      <path d="M20 44Q20 30 34 30H86Q100 30 100 44Z" fill="#A9B4CC" />
      <rect x="32" y="88" width="56" height="32" rx="7" fill="#D3DCEE" />
      <path d="M42 96V112M51 96V112M60 96V112M69 96V112M78 96V112" stroke="#A9B4CC" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={62} />
    </>
  ),
  waterheater: (
    <>
      <path d="M40 90V112Q40 131 60 131Q80 131 80 108V46Q80 14 98 14V28" stroke="#A9B4CC" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="8" y="4" width="64" height="90" rx="12" fill="#F3F6FC" />
      <circle cx="40" cy="78" r="6" fill="#E8533F" />
      <path d="M82 40Q84 22 98 22Q112 22 114 40Z" fill="#A9B4CC" />
      <path d="M88 52V60M98 52V66M108 52V60" stroke="#4C7DE0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(-20 0)"><Face y={40} /></g>
    </>
  ),
  laptop: (
    <>
      <rect x="14" y="24" width="92" height="70" rx="8" fill="#4A4468" />
      <rect x="22" y="32" width="76" height="55" rx="3" fill="#BFE6F5" />
      <path d="M2 97H118L112 111Q110 115 104 115H16Q10 115 8 111Z" fill="#A9B4CC" />
      <path d="M2 94H118V101H2Z" fill="#D3DCEE" />
      <Face y={55} />
    </>
  ),
  tablet: (
    <>
      <path d="M113 44V116" stroke="#4C7DE0" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="8" y="4" width="94" height="130" rx="10" fill="#4A4468" />
      <rect x="16" y="13" width="78" height="112" rx="4" fill="#FFFFFF" />
      <rect x="25" y="95" width="17" height="17" rx="4" fill="#F2455B" />
      <rect x="47" y="95" width="17" height="17" rx="4" fill="#E8902A" />
      <rect x="69" y="95" width="17" height="17" rx="4" fill="#2F9E6A" />
      <g transform="translate(-5 0)"><Face y={56} /></g>
    </>
  ),
  headphones: (
    <>
      <path d="M14 78Q10 12 60 12Q110 12 106 78" stroke="#4A4468" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="60" cy="80" r="40" fill="#FFF4DA" />
      <rect x="2" y="62" width="26" height="46" rx="12" fill="#F2455B" />
      <rect x="92" y="62" width="26" height="46" rx="12" fill="#F2455B" />
      <Face y={78} />
    </>
  ),
  camera: (
    <>
      <path d="M36 38L45 20H75L84 38Z" fill="#345FB8" />
      <rect x="12" y="26" width="20" height="14" rx="3" fill="#F2455B" />
      <rect x="4" y="34" width="112" height="88" rx="12" fill="#6FA8F5" />
      <circle cx="60" cy="78" r="36" fill="#F3F6FC" />
      <circle cx="60" cy="78" r="28" fill="#BFE6F5" />
      <circle cx="102" cy="48" r="6" fill="#FFFFFF" />
      <Face y={75} />
    </>
  ),
  printer: (
    <>
      <path d="M30 6H90V50H30Z" fill="#FFFFFF" />
      <path d="M42 18H78M42 29H78" stroke="#D3DCEE" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="6" y="42" width="108" height="62" rx="10" fill="#A9B4CC" />
      <path d="M24 94H96V131H24Z" fill="#FFFFFF" />
      <path d="M18 88H102V97H18Z" fill="#4A4468" />
      <path d="M36 110H84M36 120H70" stroke="#6FA8F5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="100" cy="54" r="4" fill="#2F9E6A" />
      <Face y={62} />
    </>
  ),
  speaker: (
    <>
      <rect x="20" y="4" width="80" height="130" rx="14" fill="#8E6BD8" />
      <circle cx="60" cy="32" r="17" fill="#6A49B0" />
      <circle cx="60" cy="32" r="9" fill="#B594E0" />
      <circle cx="60" cy="90" r="35" fill="#6A49B0" />
      <circle cx="60" cy="90" r="28" fill="#B594E0" />
      <Face y={87} />
    </>
  ),
  charger: (
    <>
      <path d="M40 1H50V16H40ZM70 1H80V16H70Z" fill="#A9B4CC" />
      <path d="M60 80V104Q60 126 82 126Q104 126 104 106" stroke="#F3F6FC" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="95" y="84" width="18" height="26" rx="4" fill="#4C7DE0" />
      <rect x="24" y="12" width="72" height="74" rx="14" fill="#F3F6FC" />
      <Face y={46} />
    </>
  ),
  videogames: (
    <>
      <path d="M30 38H90Q112 38 116 84Q118 114 104 114Q94 114 84 96H36Q26 114 16 114Q2 114 4 84Q8 38 30 38Z" fill="#4C7DE0" />
      <path d="M27 54V68M20 61H34" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="90" cy="56" r="5" fill="#FF8FA0" />
      <circle cx="101" cy="66" r="5" fill="#FFD34E" />
      <Face y={72} />
    </>
  ),
  keyboard: (
    <>
      <path d="M60 46Q60 28 78 28Q94 28 94 12" stroke="#A9B4CC" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="2" y="44" width="116" height="70" rx="10" fill="#D3DCEE" />
      <rect x="10" y="52" width="16" height="13" rx="3" fill="#FFFFFF" />
      <rect x="31" y="52" width="16" height="13" rx="3" fill="#FFFFFF" />
      <rect x="52" y="52" width="16" height="13" rx="3" fill="#FFFFFF" />
      <rect x="73" y="52" width="16" height="13" rx="3" fill="#FFFFFF" />
      <rect x="94" y="52" width="16" height="13" rx="3" fill="#FFFFFF" />
      <rect x="10" y="71" width="16" height="15" rx="3" fill="#FFFFFF" />
      <rect x="94" y="71" width="16" height="15" rx="3" fill="#FFFFFF" />
      <rect x="10" y="92" width="16" height="15" rx="3" fill="#FFFFFF" />
      <rect x="94" y="92" width="16" height="15" rx="3" fill="#FFFFFF" />
      <rect x="32" y="71" width="56" height="36" rx="5" fill="#FFFFFF" />
      <Face y={84} />
    </>
  ),
  computermouse: (
    <>
      <path d="M60 32Q60 12 78 12Q94 12 96 3" stroke="#A9B4CC" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M60 28C92 28 98 56 98 84C98 116 84 134 60 134C36 134 22 116 22 84C22 56 28 28 60 28Z" fill="#F3F6FC" />
      <path d="M60 30V66M23 67H97" stroke="#D3DCEE" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="54" y="38" width="12" height="20" rx="6" fill="#F2455B" />
      <Face y={92} />
    </>
  ),
  router: (
    <>
      <path d="M22 74V26M98 74V26" stroke="#4A4468" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M40 48Q60 30 80 48M50 60Q60 52 70 60" stroke="#4C7DE0" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="6" y="72" width="108" height="52" rx="10" fill="#F3F6FC" />
      <circle cx="22" cy="98" r="4" fill="#2F9E6A" />
      <circle cx="98" cy="98" r="4" fill="#2F9E6A" />
      <Face y={94} />
    </>
  ),
  memorycard: (
    <>
      <path d="M30 4H76L98 28V126Q98 134 90 134H30Q22 134 22 126V12Q22 4 30 4Z" fill="#4C7DE0" />
      <path d="M34 12H42V34H34ZM48 12H56V34H48ZM62 12H70V34H62Z" fill="#E8B95B" />
      <path d="M32 54H88V122H32Z" fill="#FFFFFF" />
      <Face y={84} />
    </>
  ),
  sofa: (
    <>
      <path d="M16 110H26V127H16ZM94 110H104V127H94Z" fill="#6B3420" />
      <path d="M14 62Q14 30 34 30H86Q106 30 106 62V100H14Z" fill="#5CC0B8" />
      <rect x="22" y="84" width="76" height="30" rx="8" fill="#8FDAD3" />
      <rect x="2" y="60" width="24" height="56" rx="11" fill="#3FA9A0" />
      <rect x="94" y="60" width="24" height="56" rx="11" fill="#3FA9A0" />
      <Face y={56} />
    </>
  ),
  bed: (
    <>
      <path d="M10 112H20V129H10ZM100 112H110V129H100Z" fill="#6B3420" />
      <rect x="6" y="26" width="108" height="64" rx="12" fill="#94552F" />
      <rect x="24" y="42" width="72" height="42" rx="14" fill="#FFFFFF" />
      <path d="M6 82H114V116H6Z" fill="#4C7DE0" />
      <path d="M6 80H114V91H6Z" fill="#BFE6F5" />
      <Face y={58} />
    </>
  ),
  table: (
    <>
      <path d="M18 60H29V134H18ZM91 60H102V134H91Z" fill="#94552F" />
      <path d="M8 42H112L107 92Q97 84 88 92Q78 100 69 92Q60 84 51 92Q42 100 32 92Q23 84 13 92Z" fill="#FF9DB9" />
      <rect x="3" y="34" width="114" height="13" rx="5" fill="#C97B45" />
      <Face y={64} />
    </>
  ),
  chair: (
    <>
      <path d="M34 62H43V78H34ZM77 62H86V78H77Z" fill="#C97B45" />
      <path d="M22 86H33V134H22ZM87 86H98V134H87Z" fill="#C97B45" />
      <rect x="24" y="4" width="72" height="62" rx="12" fill="#C97B45" />
      <rect x="16" y="74" width="88" height="16" rx="7" fill="#94552F" />
      <Face y={32} />
    </>
  ),
  wardrobe: (
    <>
      <path d="M18 126H30V136H18ZM90 126H102V136H90Z" fill="#6B3420" />
      <rect x="12" y="4" width="96" height="125" rx="6" fill="#C97B45" />
      <path d="M12 58H108M60 58V128" stroke="#9A5A2E" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="51" cy="92" r="4" fill="#FFF4DA" />
      <circle cx="69" cy="92" r="4" fill="#FFF4DA" />
      <Face y={28} />
    </>
  ),
  shelves: (
    <>
      <rect x="12" y="4" width="96" height="130" rx="5" fill="#C97B45" />
      <rect x="20" y="12" width="80" height="32" rx="2" fill="#FFF4DA" />
      <rect x="20" y="52" width="80" height="42" rx="2" fill="#FFF4DA" />
      <rect x="20" y="102" width="80" height="25" rx="2" fill="#FFF4DA" />
      <path d="M24 18H34V44H24Z" fill="#F2455B" />
      <path d="M36 22H46V44H36Z" fill="#4C7DE0" />
      <path d="M48 16H58V44H48Z" fill="#2F9E6A" />
      <circle cx="84" cy="33" r="11" fill="#5CC0B8" />
      <rect x="27" y="109" width="30" height="18" rx="3" fill="#8E6BD8" />
      <rect x="64" y="113" width="28" height="14" rx="3" fill="#E8902A" />
      <Face y={68} />
    </>
  ),
  pillow: (
    <>
      <path d="M14 38Q60 50 106 38Q118 38 113 54Q106 82 113 110Q118 126 104 124Q60 114 16 124Q2 126 7 110Q14 82 7 54Q2 38 14 38Z" fill="#F3F6FC" />
      <path d="M20 52Q30 56 34 66M100 110Q90 106 86 96" stroke="#A9B4CC" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={78} />
    </>
  ),
  blanket: (
    <>
      <path d="M20 120V134M40 120V134M60 120V134M80 120V134M100 120V134" stroke="#8E6BD8" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="6" y="84" width="108" height="42" rx="15" fill="#8E6BD8" />
      <rect x="6" y="36" width="108" height="58" rx="20" fill="#B594E0" />
      <path d="M18 108H102" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={61} />
    </>
  ),
  curtains: (
    <>
      <rect x="16" y="14" width="88" height="112" rx="2" fill="#BFE6F5" />
      <path d="M18 62H102" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 12H54Q52 68 22 90Q20 112 26 132H8Z" fill="#F2455B" />
      <path d="M112 12H66Q68 68 98 90Q100 112 94 132H112Z" fill="#F2455B" />
      <path d="M10 91H24M96 91H110" stroke="#E8902A" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="2" y="5" width="116" height="10" rx="5" fill="#6B3420" />
      <Face y={97} />
    </>
  ),
  rug: (
    <>
      <path d="M20 20V34M34 20V34M48 20V34M62 20V34M76 20V34M90 20V34M102 20V34M20 118V132M34 118V132M48 118V132M62 118V132M76 118V132M90 118V132M102 118V132" stroke="#FFF4DA" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="10" y="28" width="100" height="96" rx="3" fill="#E8533F" />
      <rect x="20" y="38" width="80" height="76" rx="2" fill="#FFF4DA" />
      <path d="M60 38L100 76L60 114L20 76Z" fill="#5CC0B8" />
      <rect x="36" y="58" width="48" height="38" rx="8" fill="#FFF4DA" />
      <Face y={74} />
    </>
  ),
  lamp: (
    <>
      <path d="M54 66H66V120H54Z" fill="#C97B45" />
      <rect x="30" y="117" width="60" height="15" rx="7" fill="#6B3420" />
      <path d="M36 6H84L108 72H12Z" fill="#FFF4DA" />
      <path d="M13 66H107L109 75H11Z" fill="#E8B95B" />
      <Face y={42} />
    </>
  ),
  mirror: (
    <>
      <path d="M42 112H78L92 136H28Z" fill="#6B3420" />
      <ellipse cx="60" cy="62" rx="48" ry="59" fill="#C97B45" />
      <ellipse cx="60" cy="62" rx="38" ry="49" fill="#BFE6F5" />
      <path d="M34 46Q40 28 52 22" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={66} />
    </>
  ),
  clock: (
    <>
      <circle cx="27" cy="20" r="14" fill="#4A4468" />
      <circle cx="93" cy="20" r="14" fill="#4A4468" />
      <path d="M34 118L26 132M86 118L94 132" stroke="#4A4468" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="60" cy="72" r="53" fill="#F2455B" />
      <circle cx="60" cy="72" r="42" fill="#FFFFFF" />
      <path d="M60 37V39M60 105V107M25 72H27M93 72H95" stroke="#A9B4CC" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M60 60V46M60 60L72 54" stroke="#4A1030" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={80} />
    </>
  ),
  candles: (
    <>
      <rect x="18" y="124" width="84" height="12" rx="6" fill="#4C7DE0" />
      <path d="M34 54H86V126H34Z" fill="#FF9DB9" />
      <path d="M34 50H86V70Q80 80 74 70Q68 62 62 74Q56 84 50 72Q44 62 34 72Z" fill="#FFFFFF" />
      <path d="M60 52V42" stroke="#6B3420" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M60 4C76 22 80 34 72 42Q60 50 48 42C40 34 44 22 60 4Z" fill="#F0702E" />
      <path d="M60 22Q69 36 60 42Q51 36 60 22Z" fill="#FFF3A6" />
      <Face y={98} />
    </>
  ),
  towels: (
    <>
      <rect x="6" y="96" width="108" height="34" rx="15" fill="#5CC0B8" />
      <rect x="6" y="48" width="108" height="54" rx="18" fill="#FFFFFF" />
      <rect x="12" y="22" width="96" height="32" rx="15" fill="#FF9DB9" />
      <path d="M24 38H96" stroke="#D6345A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18 114H102" stroke="#3FA9A0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={70} />
    </>
  ),
  storagebox: (
    <>
      <path d="M12 58H108L102 128Q102 132 98 132H22Q18 132 18 128Z" fill="#BFE6F5" />
      <rect x="4" y="40" width="112" height="20" rx="6" fill="#6FA8F5" />
      <rect x="44" y="110" width="32" height="9" rx="4" fill="#FFFFFF" />
      <Face y={82} />
    </>
  ),
  hammer: (
    <>
      <path d="M40 48H66V130Q66 137 59 137H47Q40 137 40 130Z" fill="#E8533F" />
      <path d="M12 10H80Q104 12 114 34Q98 32 88 44V54H12Q6 54 6 46V18Q6 10 12 10Z" fill="#A9B4CC" />
      <g transform="translate(-12 0)"><Face y={28} /></g>
    </>
  ),
  screwdriver: (
    <>
      <path d="M53 72H67V122L63 137H57L53 122Z" fill="#A9B4CC" />
      <path d="M34 12Q34 2 46 2H74Q86 2 86 12V64Q86 78 72 80H48Q34 78 34 64Z" fill="#F2455B" />
      <path d="M48 58V70M60 58V70M72 58V70" stroke="#C92B47" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={28} />
    </>
  ),
  drill: (
    <>
      <path d="M104 44H118" stroke="#A9B4CC" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M26 62H58L62 114H24Z" fill="#4A4468" />
      <rect x="56" y="68" width="14" height="18" rx="5" fill="#F2455B" />
      <path d="M90 30H107V58H90Z" fill="#4A4468" />
      <path d="M14 18H82Q96 18 96 32V56Q96 70 82 70H14Q2 70 2 56V32Q2 18 14 18Z" fill="#F0702E" />
      <rect x="14" y="108" width="58" height="24" rx="5" fill="#345FB8" />
      <g transform="translate(-12 0)"><Face y={40} /></g>
    </>
  ),
  saw: (
    <>
      <path d="M2 50L92 38V100L82 90L73 101L64 92L55 101L46 91L37 98L28 89L20 94L12 84L2 88Z" fill="#D3DCEE" />
      <path d="M86 30H106Q118 30 118 44V94Q118 108 106 108H86ZM96 54V84Q96 90 101 90Q106 90 106 84V54Q106 48 101 48Q96 48 96 54Z" fill="#C97B45" />
      <g transform="translate(-14 0)"><Face y={64} /></g>
    </>
  ),
  spanner: (
    <>
      <path d="M42 3V22L60 33L78 22V3C96 10 104 28 100 47C96 64 84 74 76 78V122Q76 137 60 137Q44 137 44 122V78C36 74 24 64 20 47C16 28 24 10 42 3Z" fill="#A9B4CC" />
      <circle cx="60" cy="118" r="7" fill="#F3F6FC" />
      <Face y={50} />
    </>
  ),
  screws: (
    <>
      <path d="M44 42H76V112L60 138L44 112Z" fill="#A9B4CC" />
      <path d="M41 60L79 51M41 76L79 67M41 92L79 83M45 108L76 99" stroke="#F3F6FC" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 32Q16 3 60 3Q104 3 104 32V46H16Z" fill="#A9B4CC" />
      <Face y={22} />
    </>
  ),
  paint: (
    <>
      <path d="M16 42Q10 4 60 4Q110 4 104 42" stroke="#A9B4CC" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 36H104V124Q60 140 16 124Z" fill="#F3F6FC" />
      <ellipse cx="60" cy="36" rx="44" ry="13" fill="#A9B4CC" />
      <ellipse cx="60" cy="36" rx="35" ry="9" fill="#6FA8F5" />
      <path d="M16 40Q60 58 104 40V62Q98 74 90 64Q82 56 76 68V76Q70 86 64 76V68Q56 60 46 68Q38 78 30 68Q22 58 16 66Z" fill="#6FA8F5" />
      <Face y={100} />
    </>
  ),
  ladder: (
    <>
      <path d="M34 6L16 134M86 6L104 134" stroke="#E8533F" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M32 22H88M22 92H98M18 116H102" stroke="#E8533F" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="26" y="36" width="68" height="40" rx="7" fill="#FF8B6E" />
      <Face y={50} />
    </>
  ),
  tape: (
    <>
      <path d="M54 102H116L109 112L116 122H54Z" fill="#C97B45" />
      <circle cx="54" cy="74" r="49" fill="#C97B45" />
      <circle cx="54" cy="74" r="31" fill="#FFF4DA" />
      <g transform="translate(-6 0)"><Face y={70} /></g>
    </>
  ),
  glue: (
    <>
      <path d="M50 3H70L77 36H43Z" fill="#F2455B" />
      <path d="M28 46Q28 34 40 34H80Q92 34 92 46V126Q92 134 84 134H36Q28 134 28 126Z" fill="#FFFFFF" />
      <path d="M28 58H92V68H28ZM28 106H92V116H28Z" fill="#4C7DE0" />
      <Face y={82} />
    </>
  ),
  lightbulbs: (
    <>
      <path d="M60 3C92 3 108 26 108 50C108 74 86 82 84 104H36C34 82 12 74 12 50C12 26 28 3 60 3Z" fill="#F3F6FC" />
      <path d="M48 104V86L60 78L72 86V104" stroke="#E8902A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M38 102H82V122Q82 132 72 132H48Q38 132 38 122Z" fill="#A9B4CC" />
      <path d="M38 113H82" stroke="#4A4468" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M28 44Q32 26 46 19" stroke="#BFE6F5" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={50} />
    </>
  ),
  powerstrip: (
    <>
      <path d="M60 100V116Q60 130 84 130H112" stroke="#4A4468" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="2" y="44" width="116" height="62" rx="14" fill="#F3F6FC" />
      <circle cx="22" cy="74" r="13" fill="#D3DCEE" />
      <circle cx="98" cy="74" r="13" fill="#D3DCEE" />
      <path d="M17 74H17.1M27 74H27.1M93 74H93.1M103 74H103.1" stroke="#4A4468" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="60" cy="55" r="4" fill="#F2455B" />
      <Face y={76} />
    </>
  ),
  locks: (
    <>
      <path d="M32 66V42Q32 12 60 12Q88 12 88 42V66" stroke="#A9B4CC" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="12" y="58" width="96" height="76" rx="14" fill="#E07F22" />
      <circle cx="60" cy="118" r="5" fill="#6B3420" />
      <Face y={87} />
    </>
  ),
  taps: (
    <>
      <rect x="2" y="20" width="12" height="56" rx="4" fill="#A9B4CC" />
      <path d="M34 28V12H48V28Z" fill="#A9B4CC" />
      <rect x="20" y="3" width="42" height="13" rx="6" fill="#F2455B" />
      <path d="M12 24H72Q112 24 112 68V86H78V76Q78 70 72 70H12Z" fill="#D3DCEE" />
      <path d="M95 94C106 110 108 114 105 121Q95 132 85 121C82 114 84 110 95 94Z" fill="#4C7DE0" />
      <g transform="translate(-12 0)"><Face y={42} /></g>
    </>
  ),
  buckets: (
    <>
      <path d="M16 48Q20 3 60 3Q100 3 104 48" stroke="#A9B4CC" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 46H108L96 128Q95 134 88 134H32Q25 134 24 128Z" fill="#F2455B" />
      <rect x="7" y="40" width="106" height="16" rx="6" fill="#FF8FA0" />
      <Face y={86} />
    </>
  ),
  toolbox: (
    <>
      <path d="M38 52V32H82V52" stroke="#4A4468" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="4" y="50" width="112" height="80" rx="9" fill="#F2455B" />
      <path d="M4 76V60Q4 50 14 50H106Q116 50 116 60V76Z" fill="#C22A45" />
      <rect x="49" y="69" width="22" height="14" rx="3" fill="#F3F6FC" />
      <Face y={98} />
    </>
  ),
  shirts: (
    <>
      <path d="M40 12L60 28L80 12L114 34L104 70L90 63V133H30V63L16 70L6 34Z" fill="#F3F6FC" />
      <path d="M40 12L60 29L47 43L31 18ZM80 12L60 29L73 43L89 18Z" fill="#B9CCEE" />
      <path d="M60 52V52.1M60 110V110.1M60 123V123.1" stroke="#A9B4CC" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={76} />
    </>
  ),
  trousers: (
    <>
      <path d="M25 5H95L106 134H67L60 64L53 134H14Z" fill="#4C7DE0" />
      <path d="M25 5H95L96 18H24Z" fill="#345FB8" />
      <Face y={36} />
    </>
  ),
  shorts: (
    <>
      <path d="M22 26H98L112 116H66L60 88L54 116H8Z" fill="#2F9E6A" />
      <path d="M22 26H98L100 40H20Z" fill="#1F7A50" />
      <path d="M56 40L52 50M64 40L68 50" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={64} />
    </>
  ),
  skirts: (
    <>
      <path d="M34 22H86L114 118Q101 130 88 120Q74 131 60 120Q46 131 32 120Q19 130 6 118Z" fill="#FF9DB9" />
      <path d="M36 52L24 108M84 52L96 108" stroke="#E8708F" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M33 14H87V32H33Z" fill="#D6345A" />
      <Face y={76} />
    </>
  ),
  dresses: (
    <>
      <path d="M30 4H41Q42 22 60 24Q78 22 79 4H90L86 54L114 126Q60 142 6 126L34 54Z" fill="#8E6BD8" />
      <path d="M34 50H86L90 62H30Z" fill="#6A49B0" />
      <Face y={88} />
    </>
  ),
  jackets: (
    <>
      <path d="M38 10H82L112 34L117 112H97V131H23V112H3L8 34Z" fill="#4DB37F" />
      <path d="M38 10H82L74 30H46Z" fill="#2F9E6A" />
      <path d="M60 32V54M60 100V129" stroke="#F3F6FC" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M34 106H48M72 106H86" stroke="#2F9E6A" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={74} />
    </>
  ),
  socks: (
    <>
      <path d="M28 6H80V68L106 94Q116 112 102 125Q84 138 68 125L36 98Q28 90 28 76Z" fill="#E8533F" />
      <path d="M26 4H82V22H26Z" fill="#FFFFFF" />
      <path d="M86 132Q114 126 109 99Q96 102 90 111Q84 120 86 132Z" fill="#FFFFFF" />
      <g transform="translate(-6 0)"><Face y={54} /></g>
    </>
  ),
  underwear: (
    <>
      <path d="M4 34H116V60Q84 74 78 112H42Q36 74 4 60Z" fill="#6FA8F5" />
      <path d="M4 34H116V47H4Z" fill="#FFFFFF" />
      <Face y={70} />
    </>
  ),
  caps: (
    <>
      <path d="M12 88Q8 28 60 26Q112 28 108 88Z" fill="#4C7DE0" />
      <path d="M10 86Q60 68 110 86Q118 102 109 109Q60 92 11 109Q2 102 10 86Z" fill="#345FB8" />
      <circle cx="60" cy="25" r="7" fill="#F2455B" />
      <Face y={53} />
    </>
  ),
  belts: (
    <>
      <rect x="2" y="52" width="116" height="44" rx="6" fill="#94552F" />
      <path d="M102 74H102.1M112 74H112.1" stroke="#FFF4DA" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="34" y="42" width="52" height="64" rx="5" fill="#E3A06C" />
      <path d="M34 42H86V106H34Z" stroke="#F3F6FC" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={70} />
    </>
  ),
  scarves: (
    <>
      <path d="M60 50H96V120H60Z" fill="#C22A45" />
      <path d="M66 120V130M78 120V130M90 120V130" stroke="#C22A45" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30 50H66V126H30Z" fill="#F2455B" />
      <path d="M35 126V137M48 126V137M61 126V137" stroke="#F2455B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M33 98H63M33 111H63" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="14" y="10" width="92" height="54" rx="26" fill="#F2455B" />
      <Face y={34} />
    </>
  ),
  swimwear: (
    <>
      <path d="M32 4H44Q46 34 60 36Q74 34 76 4H88L92 48Q84 72 100 100Q74 108 67 134H53Q46 108 20 100Q36 72 28 48Z" fill="#5CC0B8" />
      <circle cx="44" cy="98" r="4" fill="#FFFFFF" />
      <circle cx="60" cy="108" r="4" fill="#FFFFFF" />
      <circle cx="76" cy="98" r="4" fill="#FFFFFF" />
      <Face y={66} />
    </>
  ),
  sandals: (
    <>
      <rect x="24" y="3" width="72" height="132" rx="35" fill="#E8762E" />
      <rect x="33" y="12" width="54" height="114" rx="27" fill="#FFB37A" />
      <path d="M60 28Q34 42 29 68M60 28Q86 42 91 68" stroke="#4C7DE0" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={88} />
    </>
  ),
  heels: (
    <>
      <path d="M4 38Q26 30 37 50Q56 78 96 82Q118 86 117 116H56Q36 114 28 92L22 134H9Z" fill="#F2455B" />
      <g transform="translate(20 0)"><Face y={95} /></g>
    </>
  ),
  handbags: (
    <>
      <path d="M34 54Q34 12 60 12Q86 12 86 54" stroke="#6B3420" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 48H106L117 124Q117 132 108 132H12Q3 132 3 124Z" fill="#FF9DB9" />
      <path d="M14 48H106L109 70H11Z" fill="#D6345A" />
      <circle cx="60" cy="70" r="8" fill="#FFF4DA" />
      <Face y={97} />
    </>
  ),
  backpacks: (
    <>
      <path d="M46 16Q46 5 60 5Q74 5 74 16" stroke="#345FB8" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="6" y="72" width="20" height="52" rx="7" fill="#345FB8" />
      <rect x="94" y="72" width="20" height="52" rx="7" fill="#345FB8" />
      <path d="M18 50Q18 14 60 14Q102 14 102 50V124Q102 134 92 134H28Q18 134 18 124Z" fill="#4C7DE0" />
      <rect x="30" y="88" width="60" height="38" rx="8" fill="#6FA8F5" />
      <path d="M38 99H82" stroke="#345FB8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={54} />
    </>
  ),
  wallets: (
    <>
      <path d="M18 42V20H92V42Z" fill="#8CC78A" />
      <circle cx="55" cy="32" r="6" fill="#2F9E6A" />
      <rect x="6" y="34" width="108" height="88" rx="12" fill="#B5683A" />
      <path d="M76 62H114V94H76Q66 94 66 78Q66 62 76 62Z" fill="#8A4B2A" />
      <circle cx="81" cy="78" r="6" fill="#FFF4DA" />
      <g transform="translate(-24 0)"><Face y={74} /></g>
    </>
  ),
  glasses: (
    <>
      <circle cx="32" cy="42" r="21" fill="#BFE6F5" />
      <circle cx="88" cy="42" r="21" fill="#BFE6F5" />
      <circle cx="32" cy="42" r="21" stroke="#4A4468" strokeWidth="7" />
      <circle cx="88" cy="42" r="21" stroke="#4A4468" strokeWidth="7" />
      <path d="M53 38Q60 32 67 38" stroke="#4A4468" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="6" y="76" width="108" height="54" rx="24" fill="#8E6BD8" />
      <path d="M22 92Q26 86 34 85" stroke="#B594E0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={100} />
    </>
  ),
  watches: (
    <>
      <path d="M42 2H78L84 38H36ZM36 102H84L78 138H42Z" fill="#6B3420" />
      <rect x="98" y="63" width="14" height="14" rx="3" fill="#A9B4CC" />
      <circle cx="60" cy="70" r="43" fill="#D3DCEE" />
      <circle cx="60" cy="70" r="34" fill="#FFFFFF" />
      <path d="M60 42V43M60 98V99M32 70H33M87 70H88" stroke="#A9B4CC" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={67} />
    </>
  ),
  jewellery: (
    <>
      <circle cx="60" cy="96" r="35" stroke="#E07F22" strokeWidth="11" />
      <path d="M30 6H90L108 32L60 80L12 32Z" fill="#BFE6F5" />
      <path d="M12 32L30 6L36 32L60 80ZM108 32L90 6L84 32L60 80Z" fill="#8CCBE3" />
      <Face y={32} />
    </>
  ),
  umbrellas: (
    <>
      <path d="M60 10V3" stroke="#F2455B" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M60 68V120Q60 134 73 134Q86 133 86 119" stroke="#6B3420" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 74Q8 9 60 9Q112 9 116 74Q102 61 88 74Q74 61 60 74Q46 61 32 74Q18 61 4 74Z" fill="#F2455B" />
      <Face y={42} />
    </>
  ),
  suitcases: (
    <>
      <path d="M42 34V5H78V34" stroke="#A9B4CC" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="30" cy="130" r="8" fill="#4A4468" />
      <circle cx="90" cy="130" r="8" fill="#4A4468" />
      <rect x="10" y="28" width="100" height="99" rx="13" fill="#E8762E" />
      <path d="M28 42V114M92 42V114" stroke="#CF6410" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={74} />
    </>
  ),
  vitamins: (
    <>
      <path d="M22 30H98Q106 36 106 46V124Q106 134 96 134H24Q14 134 14 124V46Q14 36 22 30Z" fill="#E8762E" />
      <rect x="24" y="5" width="72" height="27" rx="6" fill="#F3F6FC" />
      <path d="M36 12V25M48 12V25M60 12V25M72 12V25M84 12V25" stroke="#A9B4CC" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 54H106V112H14Z" fill="#FFF4DA" />
      <path d="M50 72Q50 58 68 58Q68 72 50 72Z" fill="#2F9E6A" />
      <Face y={88} />
    </>
  ),
  plasters: (
    <>
      <rect x="2" y="44" width="116" height="54" rx="27" fill="#E59A72" />
      <rect x="34" y="44" width="52" height="54" rx="2" fill="#FFDCC2" />
      <path d="M15 62H15.1M15 80H15.1M25 71H25.1M95 71H95.1M105 62H105.1M105 80H105.1" stroke="#B86A42" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={67} />
    </>
  ),
  thermometer: (
    <>
      <path d="M49 98H71L66 137H54Z" fill="#A9B4CC" />
      <rect x="32" y="3" width="56" height="104" rx="24" fill="#F3F6FC" />
      <rect x="42" y="15" width="36" height="24" rx="5" fill="#BFE6F5" />
      <path d="M49 27H64" stroke="#F2455B" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={64} />
    </>
  ),
  facemasks: (
    <>
      <path d="M22 50Q-3 52 4 74Q8 92 24 88M98 50Q123 52 116 74Q112 92 96 88" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 44Q60 26 100 44V92Q60 122 20 92Z" fill="#8FCDE9" />
      <path d="M22 55Q60 38 98 55M24 94Q60 112 96 94" stroke="#5FA9D0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={72} />
    </>
  ),
  syrup: (
    <>
      <path d="M108 62V122" stroke="#D3DCEE" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="108" cy="48" rx="9" ry="13" fill="#D3DCEE" />
      <path d="M44 24H70V38Q92 46 92 64V126Q92 134 84 134H30Q22 134 22 126V64Q22 46 44 38Z" fill="#8A4B2A" />
      <rect x="40" y="5" width="34" height="21" rx="4" fill="#FFFFFF" />
      <path d="M22 64H92V120H22Z" fill="#FFFFFF" />
      <path d="M22 108H92V120H22Z" fill="#F2455B" />
      <g transform="translate(-3 0)"><Face y={82} /></g>
    </>
  ),
  eyedrops: (
    <>
      <path d="M54 2H66L72 28H48Z" fill="#F3F6FC" />
      <rect x="38" y="26" width="44" height="15" rx="4" fill="#4C7DE0" />
      <path d="M32 40H88Q96 46 96 54V124Q96 133 87 133H33Q24 133 24 124V54Q24 46 32 40Z" fill="#F3F6FC" />
      <path d="M60 98Q73 113 69 121Q60 130 51 121Q47 113 60 98Z" fill="#4C7DE0" />
      <Face y={70} />
    </>
  ),
  sunscreen: (
    <>
      <path d="M24 8H96L86 106H34Z" fill="#E8762E" />
      <path d="M22 4H98V15H22Z" fill="#CF5A10" />
      <rect x="34" y="104" width="52" height="30" rx="6" fill="#FFFFFF" />
      <path d="M60 24V28M60 88V92M30 58H34M86 58H90M39 37L42 40M81 37L78 40M39 79L42 76M81 79L78 76" stroke="#FFF3A6" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="60" cy="58" r="22" fill="#FFF3A6" />
      <Face y={55} />
    </>
  ),
  lotion: (
    <>
      <path d="M30 46Q26 30 46 28Q46 10 66 12Q84 16 76 29Q96 32 90 46Z" fill="#FFFFFF" />
      <path d="M14 62H106V112Q106 132 88 132H32Q14 132 14 112Z" fill="#FF9DB9" />
      <rect x="10" y="44" width="100" height="20" rx="7" fill="#FF7E9F" />
      <Face y={92} />
    </>
  ),
  perfume: (
    <>
      <rect x="44" y="3" width="32" height="22" rx="5" fill="#E07F22" />
      <path d="M50 24H70V38H50Z" fill="#D3DCEE" />
      <rect x="12" y="36" width="96" height="97" rx="13" fill="#EAD5FA" />
      <path d="M12 70Q36 61 60 70T108 70V120Q108 133 95 133H25Q12 133 12 120Z" fill="#C2A0EA" />
      <Face y={92} />
    </>
  ),
  toothbrush: (
    <>
      <path d="M34 2H86V28H34Z" fill="#FFFFFF" />
      <path d="M44 5V24M60 5V24M76 5V24" stroke="#6FA8F5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M44 70H76L71 129Q70 138 60 138Q50 138 49 129Z" fill="#5CC0B8" />
      <rect x="30" y="24" width="60" height="62" rx="18" fill="#5CC0B8" />
      <path d="M60 98V116" stroke="#3FA9A0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={50} />
    </>
  ),
  razor: (
    <>
      <path d="M38 38H82L77 126Q76 137 60 137Q44 137 43 126Z" fill="#4C7DE0" />
      <rect x="10" y="5" width="100" height="37" rx="7" fill="#D3DCEE" />
      <path d="M20 15H100M20 24H100M20 33H100" stroke="#A9B4CC" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M53 106H67M53 117H67" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={70} />
    </>
  ),
  mouthwash: (
    <>
      <path d="M40 30H80Q102 40 102 60V124Q102 134 92 134H28Q18 134 18 124V60Q18 40 40 30Z" fill="#6FCFC7" />
      <rect x="38" y="3" width="44" height="29" rx="5" fill="#4C7DE0" />
      <path d="M18 64H102V110H18Z" fill="#FFFFFF" />
      <circle cx="36" cy="52" r="5" fill="#FFFFFF" />
      <circle cx="50" cy="45" r="3.5" fill="#FFFFFF" />
      <Face y={82} />
    </>
  ),
  handsanitiser: (
    <>
      <path d="M54 20H66V42H54Z" fill="#4C7DE0" />
      <path d="M38 7H78Q88 7 88 19H62V25H50Q38 23 38 7Z" fill="#4C7DE0" />
      <path d="M30 38H90Q100 43 100 54V124Q100 134 90 134H30Q20 134 20 124V54Q20 43 30 38Z" fill="#BFE6F5" />
      <path d="M60 47V61M53 54H67" stroke="#F2455B" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 70H100V114H20Z" fill="#FFFFFF" />
      <Face y={86} />
    </>
  ),
  cottonbuds: (
    <>
      <path d="M32 54V20M46 54V14M60 54V18M74 54V14M88 54V20" stroke="#6FA8F5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="32" cy="16" rx="6" ry="10" fill="#FFFFFF" />
      <ellipse cx="46" cy="11" rx="6" ry="10" fill="#FFFFFF" />
      <ellipse cx="60" cy="16" rx="6" ry="10" fill="#FFFFFF" />
      <ellipse cx="74" cy="11" rx="6" ry="10" fill="#FFFFFF" />
      <ellipse cx="88" cy="16" rx="6" ry="10" fill="#FFFFFF" />
      <path d="M20 54H100V122Q100 133 89 133H31Q20 133 20 122Z" fill="#BFE6F5" />
      <rect x="14" y="46" width="92" height="16" rx="6" fill="#FFFFFF" />
      <Face y={90} />
    </>
  ),
  nailpolish: (
    <>
      <path d="M46 2H74L79 60H41Z" fill="#4A4468" />
      <rect x="16" y="56" width="88" height="78" rx="14" fill="#F2455B" />
      <path d="M28 74V90" stroke="#FFA9B5" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={92} />
    </>
  ),
  hairbrush: (
    <>
      <path d="M49 82H71L69 129Q68 138 60 138Q52 138 51 129Z" fill="#8E6BD8" />
      <rect x="20" y="2" width="80" height="88" rx="36" fill="#8E6BD8" />
      <rect x="30" y="11" width="60" height="70" rx="27" fill="#FFC2D4" />
      <path d="M46 24H46.1M60 20H60.1M74 24H74.1M46 70H46.1M60 74H60.1M74 70H74.1" stroke="#8E6BD8" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={43} />
    </>
  ),
  deodorant: (
    <>
      <path d="M98 16H110M97 8L108 2M97 24L108 30" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="32" y="4" width="56" height="32" rx="10" fill="#F3F6FC" />
      <rect x="24" y="32" width="72" height="102" rx="10" fill="#345FB8" />
      <path d="M24 54H96V110H24Z" fill="#FFFFFF" />
      <Face y={79} />
    </>
  ),
  bandages: (
    <>
      <path d="M56 100H116V120H56Z" fill="#F3F6FC" />
      <path d="M100 103V117M93 110H107" stroke="#F2455B" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="56" cy="72" r="48" fill="#F3F6FC" />
      <circle cx="56" cy="72" r="39" stroke="#D3DCEE" strokeWidth="4" />
      <circle cx="56" cy="72" r="31" fill="#FFFFFF" />
      <g transform="translate(-4 0)"><Face y={69} /></g>
    </>
  ),
  babybottle: (
    <>
      <path d="M60 2Q69 2 69 14Q71 24 84 32H36Q49 24 51 14Q51 2 60 2Z" fill="#F0A57A" />
      <rect x="28" y="28" width="64" height="19" rx="5" fill="#FF9DB9" />
      <path d="M30 46H90Q98 52 98 62V124Q98 134 88 134H32Q22 134 22 124V62Q22 52 30 46Z" fill="#FFFFFF" />
      <path d="M86 62H97M86 74H97M86 110H97M86 122H97" stroke="#6FA8F5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={92} />
    </>
  ),
  babyformula: (
    <>
      <path d="M16 26H104V124Q60 140 16 124Z" fill="#5FA9D0" />
      <rect x="10" y="10" width="100" height="22" rx="6" fill="#FFFFFF" />
      <path d="M16 46Q60 58 104 46V108Q60 120 16 108Z" fill="#FFFFFF" />
      <path d="M36 66C26 58 28 50 33 51Q36 52 36 55Q36 52 39 51C44 50 46 58 36 66Z" fill="#FF9DB9" />
      <path d="M84 66C74 58 76 50 81 51Q84 52 84 55Q84 52 87 51C92 50 94 58 84 66Z" fill="#FF9DB9" />
      <Face y={84} />
    </>
  ),
  babyfood: (
    <>
      <path d="M84 34L108 4" stroke="#5CC0B8" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22 44H98Q108 50 108 62V118Q108 133 92 133H28Q12 133 12 118V62Q12 50 22 44Z" fill="#E8762E" />
      <rect x="22" y="26" width="76" height="21" rx="5" fill="#2F9E6A" />
      <circle cx="60" cy="88" r="32" fill="#FFF4DA" />
      <Face y={85} />
    </>
  ),
  pram: (
    <>
      <path d="M104 60Q106 40 118 38" stroke="#4A4468" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M42 100L34 120M76 100L84 120" stroke="#4A4468" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 60Q8 10 62 8V60Z" fill="#8E6BD8" />
      <path d="M8 60H108Q106 106 68 106H48Q10 106 8 60Z" fill="#6FA8F5" />
      <circle cx="34" cy="122" r="14" fill="#4A4468" />
      <circle cx="34" cy="122" r="5" fill="#D3DCEE" />
      <circle cx="84" cy="122" r="14" fill="#4A4468" />
      <circle cx="84" cy="122" r="5" fill="#D3DCEE" />
      <Face y={77} />
    </>
  ),
  pacifier: (
    <>
      <circle cx="60" cy="110" r="21" stroke="#FF9DB9" strokeWidth="9" />
      <path d="M48 54C48 44 34 40 34 26C34 12 46 6 60 6C74 6 86 12 86 26C86 40 72 44 72 54Z" fill="#FFF3D6" />
      <path d="M45 26Q46 17 55 15" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M60 48C96 38 118 52 118 72C118 94 92 102 60 96C28 102 2 94 2 72C2 52 24 38 60 48Z" fill="#6FA8F5" />
      <Face y={68} />
    </>
  ),
  wetwipes: (
    <>
      <path d="M38 58C26 34 48 36 52 12C66 26 80 16 88 30C80 42 94 48 84 58Z" fill="#FFFFFF" />
      <rect x="6" y="52" width="108" height="78" rx="8" fill="#8FCDE9" />
      <rect x="24" y="52" width="72" height="15" rx="5" fill="#4C7DE0" />
      <path d="M22 82Q32 96 22 102Q12 96 22 82ZM98 82Q108 96 98 102Q88 96 98 82Z" fill="#FFFFFF" />
      <Face y={92} />
    </>
  ),
  babyclothes: (
    <>
      <path d="M40 10Q60 26 80 10L114 34L103 60L91 54V98Q75 104 71 130H49Q45 104 29 98V54L17 60L6 34Z" fill="#8FCDE9" />
      <path d="M40 11Q60 30 80 11" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M53 121H53.1M67 121H67.1" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={66} />
    </>
  ),
  cot: (
    <>
      <rect x="12" y="84" width="96" height="18" rx="4" fill="#6FA8F5" />
      <path d="M16 86Q14 70 30 70H40Q50 70 48 86Z" fill="#FFC2D4" />
      <path d="M26 62V108M43 62V108M60 62V108M77 62V108M94 62V108" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 20V130M111 20V130" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="6" y="28" width="108" height="36" rx="8" fill="#FFFFFF" />
      <rect x="6" y="100" width="108" height="14" rx="5" fill="#FFFFFF" />
      <Face y={42} />
    </>
  ),
  football: (
    <>
      <circle cx="60" cy="72" r="55" fill="#FFFFFF" />
      <path d="M60 16L79 29L72 45H48L41 29ZM5 66L20 57L31 71L25 90L9 93ZM115 66L100 57L89 71L95 90L111 93ZM38 123L45 107H75L82 123Q60 132 38 123Z" fill="#4A4468" />
      <Face y={72} />
    </>
  ),
  basketball: (
    <>
      <circle cx="60" cy="72" r="55" fill="#F07F2E" />
      <path d="M60 18V52M60 100V126M6 72H32M88 72H114M21 34Q43 72 21 110M99 34Q77 72 99 110" stroke="#7A3A14" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={70} />
    </>
  ),
  badminton: (
    <>
      <path d="M14 8L29 3L44 9L60 3L76 9L91 3L106 8L82 88H38Z" fill="#FFFFFF" />
      <path d="M36 12L48 84M60 9V84M84 12L72 84" stroke="#A9B4CC" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M34 90H86Q90 136 60 136Q30 136 34 90Z" fill="#E0A878" />
      <rect x="33" y="82" width="54" height="14" rx="4" fill="#F2455B" />
      <Face y={110} />
    </>
  ),
  tennis: (
    <>
      <circle cx="60" cy="72" r="54" fill="#A9CC3C" />
      <path d="M21 36Q48 72 21 108M99 36Q72 72 99 108" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={70} />
    </>
  ),
  goggles: (
    <>
      <path d="M10 54Q-1 24 34 22H86Q121 24 110 54" stroke="#4A4468" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 54Q4 36 24 36H96Q116 36 116 54V86Q116 108 92 108Q75 108 69 99Q60 90 51 99Q45 108 28 108Q4 108 4 86Z" fill="#4C7DE0" />
      <path d="M14 56Q14 46 26 46H94Q106 46 106 56V84Q106 97 91 97Q79 97 72 88Q60 78 48 88Q41 97 29 97Q14 97 14 84Z" fill="#BFE6F5" />
      <Face y={60} />
    </>
  ),
  dumbbells: (
    <>
      <path d="M10 76H110" stroke="#A9B4CC" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="1" y="52" width="16" height="48" rx="5" fill="#4A4468" />
      <rect x="103" y="52" width="16" height="48" rx="5" fill="#4A4468" />
      <rect x="12" y="34" width="24" height="84" rx="8" fill="#F2455B" />
      <rect x="84" y="34" width="24" height="84" rx="8" fill="#F2455B" />
      <rect x="34" y="52" width="52" height="48" rx="5" fill="#D3DCEE" />
      <Face y={72} />
    </>
  ),
  yogamat: (
    <>
      <path d="M34 100H118V117H34Z" fill="#6A49B0" />
      <rect x="4" y="44" width="112" height="64" rx="32" fill="#8E6BD8" />
      <path d="M26 50V102M94 50V102" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={72} />
    </>
  ),
  bicycles: (
    <>
      <circle cx="30" cy="94" r="25" fill="#FFFFFF" />
      <circle cx="30" cy="94" r="25" stroke="#4A4468" strokeWidth="7" />
      <circle cx="92" cy="94" r="23" stroke="#4A4468" strokeWidth="7" />
      <path d="M92 73V115M71 94H113" stroke="#A9B4CC" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M34 62L50 54H80L92 94M50 54L62 94L80 54" stroke="#F2455B" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M38 42H58" stroke="#4A4468" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M50 54L48 44" stroke="#F2455B" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M80 54L76 34H94" stroke="#4A4468" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(-30 0)"><Face y={91} /></g>
    </>
  ),
  helmet: (
    <>
      <path d="M22 92L44 124M98 92L76 124" stroke="#4A4468" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="40" y="119" width="40" height="12" rx="5" fill="#4A4468" />
      <path d="M6 86Q2 18 60 16Q118 18 114 86Q114 96 104 96H16Q6 96 6 86Z" fill="#5CC0B8" />
      <path d="M26 46Q36 30 48 26L44 44ZM94 46Q84 30 72 26L76 44ZM55 22H65V42H55Z" fill="#3FA9A0" />
      <Face y={66} />
    </>
  ),
  tent: (
    <>
      <path d="M60 16V4" stroke="#6B3420" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M60 10L118 124H2Z" fill="#E8533F" />
      <path d="M60 42L98 124H22Z" fill="#FFF4DA" />
      <Face y={98} />
    </>
  ),
  flask: (
    <>
      <rect x="36" y="2" width="48" height="26" rx="7" fill="#4A4468" />
      <rect x="28" y="24" width="64" height="110" rx="15" fill="#4DB37F" />
      <path d="M28 100H92V112H28Z" fill="#2F9E6A" />
      <path d="M40 42V54" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={72} />
    </>
  ),
  scooter: (
    <>
      <path d="M84 20L98 112" stroke="#A9B4CC" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M66 18H102" stroke="#4A4468" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="2" y="74" width="90" height="42" rx="12" fill="#F2455B" />
      <circle cx="22" cy="122" r="13" fill="#4A4468" />
      <circle cx="22" cy="122" r="5" fill="#D3DCEE" />
      <circle cx="98" cy="122" r="13" fill="#4A4468" />
      <circle cx="98" cy="122" r="5" fill="#D3DCEE" />
      <g transform="translate(-10 0)"><Face y={90} /></g>
    </>
  ),
  petcollar: (
    <>
      <circle cx="60" cy="50" r="41" stroke="#F2455B" strokeWidth="14" />
      <path d="M28 30H28.1M92 30H92.1M22 60H22.1M98 60H98.1M60 9V9.1" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="60" cy="106" r="30" fill="#D3DCEE" />
      <Face y={103} />
    </>
  ),
  catlitter: (
    <>
      <path d="M84 66L104 22" stroke="#F2455B" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 80Q28 56 50 66Q70 50 88 66Q104 60 110 80Z" fill="#F0D9AE" />
      <path d="M34 72H34.1M58 68H58.1M82 74H82.1" stroke="#C9A86A" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 76H116L106 128Q105 134 98 134H22Q15 134 14 128Z" fill="#4C7DE0" />
      <Face y={101} />
    </>
  ),
  pettoys: (
    <>
      <path d="M108 104Q124 80 106 58" stroke="#FF9DB9" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="32" cy="48" r="19" fill="#A9B4CC" />
      <circle cx="80" cy="46" r="19" fill="#A9B4CC" />
      <circle cx="32" cy="48" r="10" fill="#FF9DB9" />
      <circle cx="80" cy="46" r="10" fill="#FF9DB9" />
      <path d="M4 112Q4 48 58 48Q110 50 112 112Q112 118 106 118H10Q4 118 4 112Z" fill="#C3CCE0" />
      <g transform="translate(-3 0)"><Face y={82} /></g>
    </>
  ),
  fishtank: (
    <>
      <rect x="6" y="20" width="108" height="112" rx="8" fill="#E3F4FB" />
      <path d="M6 44Q24 36 42 44T78 44T114 44V122Q114 132 104 132H16Q6 132 6 122Z" fill="#6FA8F5" />
      <path d="M6 116H114V122Q114 132 104 132H16Q6 132 6 122Z" fill="#F0CFA2" />
      <path d="M20 116Q12 102 20 90M102 116Q110 104 102 94" stroke="#2F9E6A" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M84 78L106 58V98ZM24 78Q54 36 90 78Q54 120 24 78Z" fill="#F07F2E" />
      <rect x="2" y="14" width="116" height="13" rx="5" fill="#4A4468" />
      <g transform="translate(-4 0)"><Face y={75} /></g>
    </>
  ),
  plants: (
    <>
      <path d="M60 80C28 72 12 46 16 18C42 22 58 44 60 80ZM60 80C92 72 108 46 104 18C78 22 62 44 60 80Z" fill="#2F9E6A" />
      <path d="M60 80C42 54 44 22 60 2C76 22 78 54 60 80Z" fill="#4DB37F" />
      <path d="M28 86H92L84 130Q83 135 78 135H42Q37 135 36 130Z" fill="#E8533F" />
      <rect x="21" y="76" width="78" height="17" rx="5" fill="#CC4028" />
      <Face y={106} />
    </>
  ),
  wateringcan: (
    <>
      <path d="M84 60Q119 56 112 92Q108 111 88 111" stroke="#3FA9A0" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30 104L6 52L14 46L36 74Z" fill="#3FA9A0" />
      <path d="M0 54L20 38L25 45L5 61Z" fill="#3FA9A0" />
      <path d="M30 48H88L94 122Q94 131 85 131H33Q24 131 24 122Z" fill="#5CC0B8" />
      <rect x="27" y="43" width="64" height="12" rx="5" fill="#3FA9A0" />
      <Face y={88} />
    </>
  ),
  pottingsoil: (
    <>
      <path d="M20 8H100L106 126Q106 134 98 134H22Q14 134 14 126Z" fill="#4DB37F" />
      <path d="M20 8H100L101 24H19Z" fill="#2F9E6A" />
      <rect x="27" y="34" width="66" height="52" rx="4" fill="#FFF4DA" />
      <path d="M14 128Q18 100 42 106Q60 94 78 106Q102 100 106 128Q106 134 98 134H22Q14 134 14 128Z" fill="#6B3420" />
      <Face y={56} />
    </>
  ),
  notebooks: (
    <>
      <rect x="18" y="5" width="88" height="129" rx="8" fill="#4C7DE0" />
      <rect x="36" y="26" width="58" height="58" rx="5" fill="#FFF4DA" />
      <path d="M12 22H27M12 41H27M12 60H27M12 79H27M12 98H27M12 117H27" stroke="#D3DCEE" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(5 0)"><Face y={51} /></g>
    </>
  ),
  pens: (
    <>
      <rect x="40" y="3" width="40" height="34" rx="7" fill="#345FB8" />
      <path d="M37 108H83L66 133H54Z" fill="#A9B4CC" />
      <path d="M55 130H65L60 138Z" fill="#4A1030" />
      <rect x="36" y="32" width="48" height="80" rx="6" fill="#6FA8F5" />
      <path d="M86 12V40" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M80 10H88V46" stroke="#345FB8" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={66} />
    </>
  ),
  scissors: (
    <>
      <path d="M40 2L78 64L60 80L38 36Z" fill="#D3DCEE" />
      <path d="M80 2L42 64L60 80L82 36Z" fill="#A9B4CC" />
      <circle cx="28" cy="112" r="17" stroke="#F2455B" strokeWidth="12" />
      <circle cx="92" cy="112" r="17" stroke="#F2455B" strokeWidth="12" />
      <circle cx="60" cy="84" r="26" fill="#F2455B" />
      <Face y={81} />
    </>
  ),
  calculator: (
    <>
      <rect x="16" y="4" width="88" height="130" rx="11" fill="#8E6BD8" />
      <rect x="26" y="14" width="68" height="44" rx="5" fill="#CDE8C0" />
      <rect x="27" y="68" width="18" height="16" rx="4" fill="#FFFFFF" />
      <rect x="51" y="68" width="18" height="16" rx="4" fill="#FFFFFF" />
      <rect x="75" y="68" width="18" height="16" rx="4" fill="#FFFFFF" />
      <rect x="27" y="90" width="18" height="16" rx="4" fill="#FFFFFF" />
      <rect x="51" y="90" width="18" height="16" rx="4" fill="#FFFFFF" />
      <rect x="75" y="90" width="18" height="16" rx="4" fill="#FFFFFF" />
      <rect x="27" y="112" width="18" height="14" rx="4" fill="#FFFFFF" />
      <rect x="51" y="112" width="18" height="14" rx="4" fill="#FFFFFF" />
      <rect x="75" y="112" width="18" height="14" rx="4" fill="#F58222" />
      <Face y={31} />
    </>
  ),
  artsupplies: (
    <>
      <path d="M58 14C98 12 118 40 114 68C111 90 94 86 86 92C76 100 88 114 72 124C40 136 4 108 4 70C4 38 28 16 58 14Z" fill="#D9A06A" />
      <circle cx="32" cy="46" r="10" fill="#F2455B" />
      <circle cx="60" cy="32" r="10" fill="#4C7DE0" />
      <circle cx="90" cy="44" r="10" fill="#2F9E6A" />
      <path d="M84 132L106 100" stroke="#6B3420" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M102 106L112 80L117 96L110 110Z" fill="#FFFFFF" />
      <g transform="translate(-12 0)"><Face y={78} /></g>
    </>
  ),
  greetingcards: (
    <>
      <rect x="3" y="32" width="114" height="88" rx="8" fill="#FFFFFF" />
      <path d="M3 40L60 86L117 40Q116 32 109 32H11Q4 32 3 40Z" fill="#FFC2D4" />
      <path d="M60 70C42 56 44 42 53 43Q60 45 60 51Q60 45 67 43C76 42 78 56 60 70Z" fill="#F2455B" />
      <Face y={97} />
    </>
  ),
  gifts: (
    <>
      <path d="M60 40C28 38 18 8 38 6C54 6 58 24 60 40C62 24 66 6 82 6C102 8 92 38 60 40Z" fill="#F2455B" />
      <rect x="10" y="56" width="100" height="78" rx="6" fill="#8E6BD8" />
      <path d="M18 56H30V134H18ZM90 56H102V134H90Z" fill="#F2455B" />
      <rect x="4" y="36" width="112" height="26" rx="5" fill="#B594E0" />
      <path d="M54 36H66V62H54Z" fill="#F2455B" />
      <Face y={90} />
    </>
  ),
  balloons: (
    <>
      <path d="M60 108Q48 120 60 128T58 138" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M60 96L69 111H51Z" fill="#C22A45" />
      <path d="M60 3C94 3 108 28 104 54C99 82 77 99 60 101C43 99 21 82 16 54C12 28 26 3 60 3Z" fill="#F2455B" />
      <path d="M30 42Q34 24 47 17" stroke="#FFA9B5" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={54} />
    </>
  ),
  puzzles: (
    <>
      <path d="M8 46H42C32 26 42 12 56 12C70 12 80 26 70 46H96V76C110 64 119 75 119 88C119 101 110 112 96 100V132H8Z" fill="#5CC0B8" />
      <g transform="translate(-8 0)"><Face y={87} /></g>
    </>
  ),
  buildingblocks: (
    <>
      <rect x="16" y="34" width="24" height="22" rx="4" fill="#C22A45" />
      <rect x="48" y="34" width="24" height="22" rx="4" fill="#C22A45" />
      <rect x="80" y="34" width="24" height="22" rx="4" fill="#C22A45" />
      <rect x="6" y="48" width="108" height="80" rx="5" fill="#F2455B" />
      <Face y={85} />
    </>
  ),
  toycars: (
    <>
      <path d="M4 84Q6 70 24 68L38 40Q42 32 52 32H80Q90 32 94 40L104 66Q117 68 117 84V108H4Z" fill="#4C7DE0" />
      <path d="M41 66L50 44H65V66ZM72 44H82L92 66H72Z" fill="#BFE6F5" />
      <circle cx="28" cy="110" r="15" fill="#4A4468" />
      <circle cx="28" cy="110" r="6" fill="#D3DCEE" />
      <circle cx="92" cy="110" r="15" fill="#4A4468" />
      <circle cx="92" cy="110" r="6" fill="#D3DCEE" />
      <Face y={84} />
    </>
  ),
  musicalinstruments: (
    <>
      <path d="M54 14H66V68H54Z" fill="#6B3420" />
      <rect x="48" y="2" width="24" height="20" rx="4" fill="#94552F" />
      <path d="M60 54C78 54 84 64 82 76C80 86 98 88 98 106C98 127 82 137 60 137C38 137 22 127 22 106C22 88 40 86 38 76C36 64 42 54 60 54Z" fill="#C97B45" />
      <circle cx="60" cy="74" r="9" fill="#6B3420" />
      <Face y={102} />
    </>
  ),
  tickets: (
    <>
      <path d="M4 40H116V60Q103 62 103 74Q103 86 116 88V108H4V88Q17 86 17 74Q17 62 4 60Z" fill="#FF9DB9" />
      <path d="M92 48V53M92 64V69M92 80V85M92 96V100" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(-6 0)"><Face y={71} /></g>
    </>
  ),
  magazines: (
    <>
      <rect x="22" y="8" width="86" height="128" rx="4" fill="#C22A45" />
      <rect x="14" y="4" width="88" height="128" rx="4" fill="#F2455B" />
      <rect x="23" y="13" width="70" height="15" rx="3" fill="#FFFFFF" />
      <rect x="23" y="36" width="70" height="56" rx="3" fill="#FFC2D4" />
      <path d="M26 104H84M26 118H68" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(-2 0)"><Face y={62} /></g>
    </>
  ),
  petrol: (
    <>
      <path d="M78 92H88Q95 92 95 100V112Q95 121 103 121Q111 121 111 112V50L98 34" stroke="#4A4468" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="10" y="8" width="72" height="122" rx="8" fill="#F2455B" />
      <rect x="19" y="18" width="54" height="46" rx="4" fill="#F3F6FC" />
      <rect x="4" y="124" width="84" height="11" rx="4" fill="#4A4468" />
      <path d="M46 76Q60 96 54 107Q46 115 38 107Q32 96 46 76Z" fill="#FFFFFF" />
      <g transform="translate(-14 0)"><Face y={37} /></g>
    </>
  ),
  tyres: (
    <>
      <circle cx="60" cy="72" r="57" fill="#4A4468" />
      <circle cx="60" cy="72" r="47" stroke="#7D76A0" strokeWidth="5" />
      <circle cx="60" cy="72" r="35" fill="#D3DCEE" />
      <path d="M60 43V43.1M60 101V101.1M31 72H31.1M89 72H89.1" stroke="#A9B4CC" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={69} />
    </>
  ),
  sponges: (
    <>
      <circle cx="30" cy="30" r="11" fill="#FFFFFF" />
      <circle cx="52" cy="18" r="7" fill="#FFFFFF" />
      <circle cx="54" cy="36" r="5" fill="#FFFFFF" />
      <rect x="4" y="44" width="112" height="78" rx="13" fill="#FF9DB9" />
      <path d="M4 96H116V109Q116 122 103 122H17Q4 122 4 109Z" fill="#2F9E6A" />
      <circle cx="20" cy="60" r="5" fill="#E8708F" />
      <circle cx="100" cy="58" r="5" fill="#E8708F" />
      <circle cx="94" cy="80" r="4" fill="#E8708F" />
      <circle cx="26" cy="82" r="3.5" fill="#E8708F" />
      <Face y={68} />
    </>
  ),
  binbags: (
    <>
      <path d="M46 30C18 44 6 72 8 106Q10 135 34 135H86Q110 135 112 106C114 72 102 44 74 30Z" fill="#9A94BC" />
      <path d="M42 32L28 8L47 14L60 3L73 14L92 8L78 32Q60 42 42 32Z" fill="#6E678F" />
      <path d="M43 33Q60 43 77 33" stroke="#F2455B" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={86} />
    </>
  ),
  brooms: (
    <>
      <path d="M60 5V66" stroke="#C97B45" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M28 78H92L110 135H10Z" fill="#E0913A" />
      <path d="M26 118L23 133M43 120L42 133M60 120V133M77 120L78 133M94 118L97 133" stroke="#B5661C" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="22" y="62" width="76" height="20" rx="7" fill="#F2455B" />
      <Face y={97} />
    </>
  ),
  mops: (
    <>
      <path d="M60 5V58" stroke="#4C7DE0" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M34 64H86Q110 88 112 124Q102 139 93 128Q85 139 77 128Q69 139 60 128Q51 139 43 128Q35 139 27 128Q18 139 8 124Q10 88 34 64Z" fill="#F3F6FC" />
      <rect x="34" y="50" width="52" height="19" rx="7" fill="#4C7DE0" />
      <path d="M30 92Q24 106 24 120M90 92Q96 106 96 120" stroke="#A9B4CC" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={90} />
    </>
  ),
  rubbergloves: (
    <>
      <path d="M32 134V86L10 62Q4 51 15 47Q24 45 34 59V23Q34 13 43 13Q52 13 52 23V14Q52 4 61 4Q70 4 70 14V22Q70 13 79 13Q88 13 88 23V36Q88 29 97 29Q106 31 106 42V92Q104 104 98 110V134Z" fill="#FF9DB9" />
      <path d="M27 118H103V136H27Z" fill="#D6345A" />
      <g transform="translate(10 0)"><Face y={82} /></g>
    </>
  ),
  foil: (
    <>
      <path d="M12 80V34Q12 24 22 24H98Q108 24 108 34V80Z" fill="#A9B4CC" />
      <path d="M30 24H46L26 72H12V66ZM64 24H74L54 72H44ZM92 24H100L80 72H72Z" fill="#E6ECF7" />
      <path d="M4 76L12 66L20 76L28 66L36 76L44 66L52 76L60 66L68 76L76 66L84 76L92 66L100 76L108 66L116 76V84H4Z" fill="#6E678F" />
      <rect x="2" y="78" width="116" height="48" rx="6" fill="#4C7DE0" />
      <circle cx="104" cy="102" r="11" fill="#D3DCEE" />
      <circle cx="104" cy="102" r="4.5" fill="#6E678F" />
      <g transform="translate(-10 0)">
        <Face y={96} />
      </g>
    </>
  ),
  foodcontainers: (
    <>
      <path d="M10 62H110L102 120Q101 126 94 126H26Q19 126 18 120Z" fill="#BFE6F5" />
      <path d="M15 102Q30 92 45 102T75 102T105 102L102 120Q101 126 94 126H26Q19 126 18 120Z" fill="#8CC78A" />
      <rect x="3" y="44" width="114" height="19" rx="7" fill="#F2455B" />
      <Face y={78} />
    </>
  ),
  insectspray: (
    <>
      <path d="M3 22L27 36M27 22L3 36M2 29H28" stroke="#4A1030" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="15" cy="29" rx="8" ry="11" fill="#4A4468" />
      <path d="M40 38V20Q40 8 52 8H76Q88 8 88 20V38Z" fill="#F3F6FC" />
      <rect x="32" y="34" width="64" height="100" rx="9" fill="#2F9E6A" />
      <path d="M32 58H96V110H32Z" fill="#FFFFFF" />
      <g transform="translate(4 0)"><Face y={81} /></g>
    </>
  ),
  airfreshener: (
    <>
      <path d="M50 52L28 6M60 52V3M70 52L92 6" stroke="#C97B45" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M40 58H80Q106 66 106 92V120Q106 133 93 133H27Q14 133 14 120V92Q14 66 40 58Z" fill="#DCC4F5" />
      <rect x="40" y="46" width="40" height="16" rx="5" fill="#8E6BD8" />
      <Face y={94} />
    </>
  ),
  hangers: (
    <>
      <path d="M60 44V34Q77 29 75 15Q71 3 59 4Q47 6 47 17" stroke="#A9B4CC" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M60 36L117 92Q121 110 106 110H14Q-1 110 3 92Z" fill="#C97B45" />
      <Face y={82} />
    </>
  ),
  laundrypowder: (
    <>
      <path d="M92 12L107 22V124L92 134Z" fill="#6A49B0" />
      <path d="M16 12H92V134H16Z" fill="#8E6BD8" />
      <rect x="24" y="30" width="60" height="54" rx="4" fill="#FFFFFF" />
      <circle cx="36" cy="108" r="10" fill="#FFFFFF" />
      <circle cx="56" cy="118" r="7" fill="#FFFFFF" />
      <circle cx="74" cy="104" r="12" fill="#FFFFFF" />
      <g transform="translate(-6 0)"><Face y={53} /></g>
    </>
  ),
  fryingpan: (
    <>
      <path d="M82 50L110 16" stroke="#6B3420" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="50" cy="84" r="47" fill="#4A4468" />
      <circle cx="50" cy="84" r="38" fill="#8B85AC" />
      <path d="M50 52Q78 50 82 76Q86 102 62 110Q38 118 24 102Q12 84 24 66Q34 52 50 52Z" fill="#FFFFFF" />
      <circle cx="51" cy="82" r="23" fill="#FFB640" />
      <g transform="translate(-9 0)"><Face y={79} /></g>
    </>
  ),
  knives: (
    <>
      <path d="M42 90H78V130Q78 138 70 138H50Q42 138 42 130Z" fill="#6B3420" />
      <path d="M60 104V104.1M60 120V120.1" stroke="#E8B95B" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M38 3Q86 18 86 88H38Z" fill="#F3F6FC" />
      <rect x="34" y="84" width="54" height="10" rx="3" fill="#A9B4CC" />
      <g transform="translate(2 0)"><Face y={60} /></g>
    </>
  ),
  cutlery: (
    <>
      <path d="M26 52V131" stroke="#A9B4CC" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 6H16V34H23V6H29V34H36V6H43V42Q43 60 26 60Q9 60 9 42Z" fill="#A9B4CC" />
      <path d="M84 68V131" stroke="#F3F6FC" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="84" cy="40" rx="32" ry="37" fill="#F3F6FC" />
      <g transform="translate(24 0)"><Face y={37} /></g>
    </>
  ),
  plates: (
    <>
      <circle cx="60" cy="72" r="57" fill="#F3F6FC" />
      <circle cx="60" cy="72" r="48" stroke="#6FA8F5" strokeWidth="5" />
      <circle cx="60" cy="72" r="40" fill="#D3DCEE" />
      <circle cx="60" cy="72" r="36" fill="#FFFFFF" />
      <Face y={69} />
    </>
  ),
  mugs: (
    <>
      <path d="M86 56Q118 53 113 82Q109 104 84 102" stroke="#5CC0B8" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 36H92V120Q92 132 80 132H22Q10 132 10 120Z" fill="#5CC0B8" />
      <rect x="10" y="34" width="82" height="11" rx="5" fill="#3FA9A0" />
      <path d="M36 24Q28 16 36 5M60 24Q52 16 60 5" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(-9 0)"><Face y={82} /></g>
    </>
  ),
  choppingboard: (
    <>
      <path d="M20 30H46V16Q46 3 60 3Q74 3 74 16V30H100Q109 30 109 39V125Q109 134 100 134H20Q11 134 11 125V39Q11 30 20 30Z" fill="#C98A4B" />
      <circle cx="60" cy="17" r="6" fill="#6B3420" />
      <path d="M24 46H50M24 56H38M70 120H96" stroke="#A56A2E" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={84} />
    </>
  ),
  cabbage: (
    <>
      <circle cx="60" cy="74" r="53" fill="#B5DB96" />
      <path d="M8 72Q2 124 60 133Q28 98 34 46Q12 52 8 72ZM112 72Q118 124 60 133Q92 98 86 46Q108 52 112 72Z" fill="#5DAA62" />
      <path d="M60 26V56M60 42L45 32M60 42L75 32" stroke="#EAF5D8" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={78} />
    </>
  ),
  ginger: (
    <>
      <path d="M20 84Q6 62 24 53Q36 48 42 57Q38 28 56 24Q76 22 75 49Q92 34 106 49Q115 66 96 80Q115 92 106 111Q93 124 79 109Q66 128 43 119Q24 109 31 95Q26 96 20 84Z" fill="#C99455" />
      <path d="M22 66Q28 61 34 67M52 37Q58 32 65 38M92 107Q98 104 99 97" stroke="#96652E" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={79} />
    </>
  ),
  beans: (
    <>
      <g transform="rotate(-24 60 76)">
        <path d="M112 72Q122 66 124 56" stroke="#2F9E6A" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-6 66Q14 54 60 54Q106 54 120 70Q108 104 60 106Q10 104 -6 66Z" fill="#2F9E6A" />
        <circle cx="20" cy="76" r="12" fill="#B5DB96" />
        <circle cx="100" cy="76" r="11" fill="#B5DB96" />
      </g>
      <circle cx="60" cy="80" r="23" fill="#B5DB96" />
      <Face y={77} />
    </>
  ),
  peppers: (
    <>
      <path d="M60 38Q58 20 69 11" stroke="#2F9E6A" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M60 38C74 22 110 30 108 66C106 106 93 137 76 132Q68 127 60 133Q52 127 44 132C27 137 14 106 12 66C10 30 46 22 60 38Z" fill="#E0322F" />
      <path d="M38 46Q29 62 33 98M82 46Q91 62 87 98" stroke="#B52222" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={78} />
    </>
  ),
  sweetpotatoes: (
    <>
      <path d="M8 98Q-3 70 30 50Q62 28 98 20Q118 18 111 40Q102 86 70 110Q34 134 8 98Z" fill="#B85450" />
      <path d="M28 68L37 63M84 40L93 37M72 98L80 91M24 98L31 101" stroke="#8E3834" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(-6 0)"><Face y={74} /></g>
    </>
  ),
  springonions: (
    <>
      <path d="M40 72L18 5H35L50 60L52 2H69L70 60L85 5H102L80 72Z" fill="#2F9E6A" />
      <path d="M44 128V137M60 130V138M76 128V137" stroke="#EAF5D8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M38 66H82Q84 98 90 116Q90 132 60 132Q30 132 30 116Q36 98 38 66Z" fill="#F4FAE8" />
      <rect x="34" y="64" width="52" height="12" rx="4" fill="#F2455B" />
      <Face y={100} />
    </>
  ),
  papaya: (
    <>
      <path d="M60 3C86 3 94 36 104 66C116 106 92 137 60 137C28 137 4 106 16 66C26 36 34 3 60 3Z" fill="#E8762E" />
      <path d="M60 15C78 15 84 42 92 68C101 102 84 125 60 125C36 125 19 102 28 68C36 42 42 15 60 15Z" fill="#FFB273" />
      <path d="M53 86H53.1M67 86H67.1M60 95H60.1M50 102H50.1M70 102H70.1M60 111H60.1" stroke="#4A1030" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={54} />
    </>
  ),
  kiwi: (
    <>
      <circle cx="60" cy="74" r="55" fill="#8F6B38" />
      <circle cx="60" cy="74" r="47" fill="#A9CC5C" />
      <circle cx="60" cy="74" r="26" fill="#EAF5D8" />
      <path d="M60 38V41M60 107V110M24 74H27M93 74H96M35 49L37 51M85 49L83 51M35 99L37 97M85 99L83 97" stroke="#4A1030" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={71} />
    </>
  ),
  cherries: (
    <>
      <path d="M36 78Q40 30 74 11M86 82Q90 40 74 11" stroke="#2F9E6A" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M74 12Q92 -3 114 12Q98 32 74 12Z" fill="#2F9E6A" />
      <circle cx="88" cy="102" r="27" fill="#C22A45" />
      <circle cx="38" cy="98" r="35" fill="#F2455B" />
      <g transform="translate(-22 0)"><Face y={95} /></g>
    </>
  ),
  peaches: (
    <>
      <path d="M60 36C92 16 116 46 112 80C108 115 80 135 60 135C40 135 12 115 8 80C4 46 28 16 60 36Z" fill="#FF9478" />
      <path d="M60 37Q50 48 52 62" stroke="#E86A50" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M60 34Q66 6 98 8Q94 35 60 34Z" fill="#2F9E6A" />
      <Face y={88} />
    </>
  ),
  blueberries: (
    <>
      <circle cx="80" cy="38" r="29" fill="#5068C0" />
      <circle cx="92" cy="88" r="26" fill="#5068C0" />
      <path d="M71 32L80 39L89 32M80 39V48" stroke="#2F428E" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M50 42Q20 40 14 12Q46 12 50 42Z" fill="#2F9E6A" />
      <circle cx="46" cy="92" r="41" fill="#8098EA" />
      <g transform="translate(-14 0)"><Face y={90} /></g>
    </>
  ),
  coconut: (
    <>
      <path d="M82 40L98 6" stroke="#F2455B" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="60" cy="76" r="55" fill="#7E5230" />
      <circle cx="60" cy="76" r="45" fill="#FFFFFF" />
      <circle cx="60" cy="76" r="34" fill="#DFF1FA" />
      <Face y={73} />
    </>
  ),
  dragonfruit: (
    <>
      <path d="M32 34L10 14L50 22ZM88 34L110 14L70 22ZM16 70L0 50L20 52ZM104 70L120 50L100 52ZM60 20L48 2L60 7L72 2Z" fill="#6DB36A" />
      <path d="M60 14C98 20 114 54 110 86C106 119 82 135 60 135C38 135 14 119 10 86C6 54 22 20 60 14Z" fill="#DB3A82" />
      <circle cx="60" cy="80" r="38" fill="#FFFFFF" />
      <path d="M60 51V51.1M42 60H42.1M78 60H78.1M33 78H33.1M87 78H87.1M42 104H42.1M60 110H60.1M78 104H78.1" stroke="#4A1030" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={78} />
    </>
  ),
  crab: (
    <>
      <path d="M24 92L5 101M28 106L11 121M96 92L115 101M92 106L109 121" stroke="#D9462E" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 66C0 52 2 24 22 19L24 35L38 24C45 44 36 60 26 68ZM100 66C120 52 118 24 98 19L96 35L82 24C75 44 84 60 94 68Z" fill="#D9462E" />
      <ellipse cx="60" cy="84" rx="44" ry="34" fill="#E8533F" />
      <Face y={81} />
    </>
  ),
  clams: (
    <>
      <path d="M42 110H78L86 132H34Z" fill="#DB8260" />
      <path d="M60 120C18 118 0 84 6 58C12 30 38 18 60 18C82 18 108 30 114 58C120 84 102 118 60 120Z" fill="#FFC2A6" />
      <path d="M60 24V50M34 31L44 54M86 31L76 54M13 54L32 72M107 54L88 72" stroke="#E08E6C" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={84} />
    </>
  ),
  squid: (
    <>
      <path d="M34 84Q34 110 20 126M50 84V132M70 84V132M86 84Q86 110 100 126" stroke="#E8829E" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M34 28L6 54L32 62ZM86 28L114 54L88 62Z" fill="#E8829E" />
      <path d="M60 2C86 20 98 50 94 90H26C22 50 34 20 60 2Z" fill="#FFAFC2" />
      <Face y={62} />
    </>
  ),
  bacon: (
    <>
      <path d="M14 26Q37 8 60 26T106 26V112Q83 130 60 112T14 112Z" fill="#CF4052" />
      <path d="M16 46Q38 30 60 46T104 46M16 104Q38 88 60 104T104 104" stroke="#FFD3C6" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={69} />
    </>
  ),
  salt: (
    <>
      <path d="M30 38Q30 6 60 6Q90 6 90 38Z" fill="#A9B4CC" />
      <path d="M48 22H48.1M60 17H60.1M72 22H72.1" stroke="#4A4468" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30 36H90L101 124Q101 134 91 134H29Q19 134 19 124Z" fill="#FFFFFF" />
      <path d="M24 96H96L99 112H21Z" fill="#6FA8F5" />
      <Face y={66} />
    </>
  ),
  doughnuts: (
    <>
      <circle cx="60" cy="72" r="55" fill="#C97B45" />
      <circle cx="60" cy="72" r="47" fill="#FF8FB0" />
      <path d="M30 44L36 40M84 110L90 106M26 84L28 91" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M60 32H67M94 62L96 69M50 110L57 113" stroke="#4C7DE0" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M84 38L90 43M32 104L37 109M20 62L22 56" stroke="#FFF3A6" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="60" cy="72" r="24" fill="#FFF4DA" />
      <Face y={69} />
    </>
  ),
  buns: (
    <>
      <path d="M8 92H112Q112 120 96 120H24Q8 120 8 92Z" fill="#B86A2A" />
      <path d="M6 92C6 48 32 28 60 28C88 28 114 48 114 92Q114 106 98 106H22Q6 106 6 92Z" fill="#DD9548" />
      <path d="M38 48L42 45M50 38H54M68 40H72M82 50L86 54" stroke="#FFE3B0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={76} />
    </>
  ),
  popcorn: (
    <>
      <circle cx="28" cy="50" r="15" fill="#FFF4DA" />
      <circle cx="46" cy="34" r="16" fill="#FFF3A6" />
      <circle cx="68" cy="28" r="16" fill="#FFF4DA" />
      <circle cx="90" cy="46" r="15" fill="#FFF3A6" />
      <circle cx="58" cy="50" r="15" fill="#FFFFFF" />
      <circle cx="76" cy="54" r="12" fill="#FFF4DA" />
      <path d="M20 60H100L89 134H31Z" fill="#FFFFFF" />
      <path d="M20 60H37L44 134H31ZM83 60H100L89 134H76Z" fill="#F2455B" />
      <Face y={92} />
    </>
  ),
  waffles: (
    <>
      <rect x="8" y="20" width="104" height="104" rx="17" fill="#D58A42" />
      <path d="M34 28V116M86 28V116M60 28V44M60 100V116M16 46H104M16 98H104M16 72H28M92 72H104" stroke="#A65E1E" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="30" y="47" width="60" height="48" rx="9" fill="#E8A255" />
      <Face y={67} />
    </>
  ),
  sandwich: (
    <>
      <path d="M4 102L60 10L116 102Z" fill="#C97B45" />
      <path d="M18 98L60 28L102 98Z" fill="#FFF4DA" />
      <rect x="6" y="118" width="108" height="15" rx="6" fill="#C97B45" />
      <rect x="10" y="110" width="100" height="11" rx="4" fill="#CF4052" />
      <path d="M4 100H116Q113 114 102 109Q92 117 81 109Q71 117 60 109Q49 117 39 109Q28 117 18 109Q7 114 4 100Z" fill="#5DB36A" />
      <Face y={76} />
    </>
  ),
  hotdog: (
    <>
      <rect x="5" y="58" width="110" height="66" rx="30" fill="#D58A42" />
      <rect x="0" y="38" width="120" height="38" rx="19" fill="#BE4A34" />
      <path d="M14 56Q23 47 32 56T50 56T68 56T86 56T106 56" stroke="#FFF3A6" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={92} />
    </>
  ),
  salad: (
    <>
      <path d="M8 74Q0 46 24 45Q28 20 52 31Q66 11 86 31Q110 28 108 51Q121 60 112 74Z" fill="#5DB36A" />
      <circle cx="40" cy="54" r="11" fill="#E8533F" />
      <circle cx="78" cy="52" r="12" fill="#EAF5D8" />
      <circle cx="58" cy="36" r="6" fill="#2F9E6A" />
      <path d="M4 68H116Q114 114 86 130H34Q6 114 4 68Z" fill="#F3F6FC" />
      <Face y={91} />
    </>
  ),
  roastchicken: (
    <>
      <path d="M90 64L104 42" stroke="#C97B45" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="105" cy="30" r="8" fill="#FFFFFF" />
      <circle cx="115" cy="40" r="8" fill="#FFFFFF" />
      <path d="M1 106H119L107 127H13Z" fill="#F3F6FC" />
      <path d="M10 88Q10 40 58 40Q108 40 108 88Q108 114 60 114Q10 114 10 88Z" fill="#C97B45" />
      <path d="M26 68Q32 56 44 52" stroke="#E3A06C" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22 92Q28 104 42 104" stroke="#A65E1E" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(2 0)"><Face y={76} /></g>
    </>
  ),
  satay: (
    <>
      <path d="M60 3V138" stroke="#8A6A34" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="30" y="12" width="60" height="34" rx="12" fill="#C97B45" />
      <rect x="30" y="90" width="60" height="32" rx="12" fill="#C97B45" />
      <rect x="26" y="42" width="68" height="52" rx="15" fill="#B5683A" />
      <path d="M42 22L52 33M68 22L78 33M42 102L52 113M68 102L78 113" stroke="#7A3A1A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={63} />
    </>
  ),
  spirits: (
    <>
      <path d="M48 14H72V34H92Q104 37 104 50V124Q104 134 94 134H26Q16 134 16 124V50Q16 37 28 34H48Z" fill="#C4702A" />
      <rect x="46" y="2" width="28" height="16" rx="4" fill="#6B3420" />
      <path d="M16 58H104V110H16Z" fill="#FFF4DA" />
      <path d="M26 66H94M26 102H94" stroke="#E8B95B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Face y={80} />
    </>
  ),
};
