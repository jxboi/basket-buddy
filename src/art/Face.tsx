/** The same small face on every drawing of an item. */
export const Face = ({ y }: { y: number }) => (
  <g data-face="" transform={`translate(0 ${y})`}>
    <ellipse cx="47" cy="0" rx="4" ry="5.4" fill="#4A1030" />
    <ellipse cx="73" cy="0" rx="4" ry="5.4" fill="#4A1030" />
    <path d="M53 10Q60 16 67 10" stroke="#4A1030" strokeWidth="3.4" strokeLinecap="round" />
  </g>
);
