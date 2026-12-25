import { CrossIcon } from '../art/Icons';
import { SAMPLE_RECEIPT, shop } from '../data';
import { back, go } from '../router';
import { amount, paidTotal } from '../savings';
import { snap, update } from '../store';
import { Screen } from './Screen';

/** A picture of the sample receipt stands in for the camera, so nothing asks for permission. */
export function Camera() {
  const { items } = SAMPLE_RECEIPT;
  const total = amount(paidTotal(SAMPLE_RECEIPT));
  const shopName = shop(SAMPLE_RECEIPT.shop).name;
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
        <g className="paper-photo" transform="rotate(-3 195 354)" fill="#4A1030" fontSize="16">
          <rect x="81" y="158" width="228" height="392" rx="3" fill="#FFFFFF" />
          <text x="195" y="203" textAnchor="middle" fontSize="22" fontWeight="600">{shopName}</text>
          {items.map((item, i) => (
            <g key={item.id} transform={`translate(0 ${236 + i * 32})`}>
              <text x="101">{item.printed}</text>
              <text x="289" textAnchor="end">{amount(item.paid)}</text>
            </g>
          ))}
          <path d="M101 482H289" stroke="#D9B7C2" strokeWidth="2" strokeDasharray="6 4" />
          <g fontSize="20" fontWeight="600">
            <text x="101" y="516">Total</text>
            <text x="289" y="516" textAnchor="end">{total}</text>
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
