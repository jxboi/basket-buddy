import { CrossIcon } from '../art/Icons';
import { RECEIPTS, shop } from '../data';
import { back, go } from '../router';
import { amount, paidTotal } from '../savings';
import { snap, update, useApp } from '../store';
import { Screen } from './Screen';

/** How tall the paper can be between the corners, once it is tilted. */
const TALLEST = 416;

/** A picture of the sample receipt stands in for the camera, so nothing asks for permission. */
export function Camera() {
  const receipt = RECEIPTS[useApp().inView];
  const { items } = receipt;
  const total = amount(paidTotal(receipt));
  const shopName = shop(receipt.shop).name;
  // Lines sit closer on a long receipt, and paper too tall for the corners is seen from further away
  const line = items.length > 8 ? 25 : 32;
  const rows = 78 + (items.length - 1) * line;
  const height = rows + 90;
  const scale = Math.min(1, TALLEST / height);
  const said = [`Sample receipt from ${shopName}`, ...items.map(i => `${i.printed} ${amount(i.paid)}`), `Total ${total}`];
  const takePhoto = () => {
    update(s => snap(s, new Date()));
    go('loading');
  };
  return (
    <Screen name="camera" label="Camera">
      <button type="button" className="icon-button" aria-label="Close camera" onClick={() => back('')}>
        <CrossIcon />
      </button>
      <svg className="view" role="img" aria-label={said.join(', ')} viewBox="42 118 306 460" fill="none">
        <path
          d="M46 166V148A26 26 0 0 1 72 122H90M300 122H318A26 26 0 0 1 344 148V166M344 530V548A26 26 0 0 1 318 574H300M90 574H72A26 26 0 0 1 46 548V530"
          stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round"
        />
        <g className="paper-photo" transform={`translate(195 354) rotate(-3) scale(${scale}) translate(-114 ${-height / 2})`} fill="#4A1030" fontSize="16">
          <rect width="228" height={height} rx="3" fill="#FFFFFF" />
          <text x="114" y="45" textAnchor="middle" fontSize="22" fontWeight="600">{shopName}</text>
          {items.map((item, i) => (
            <g key={item.id} transform={`translate(0 ${78 + i * line})`}>
              <text x="20">{item.printed}</text>
              <text x="208" textAnchor="end">{amount(item.paid)}</text>
            </g>
          ))}
          <path d={`M20 ${rows + 22}H208`} stroke="#D9B7C2" strokeWidth="2" strokeDasharray="6 4" />
          <g fontSize="20" fontWeight="600">
            <text x="20" y={rows + 56}>Total</text>
            <text x="208" y={rows + 56} textAnchor="end">{total}</text>
          </g>
        </g>
      </svg>
      <div className="sheet">
        <h1>Fit the whole receipt</h1>
        <button type="button" className="shutter" aria-label="Take photo" onClick={takePhoto}><i /></button>
      </div>
    </Screen>
  );
}
