import { expect, test } from 'bun:test';
import { postalOf } from '../src/postal';

const HERE = '570101';

test('the ways a receipt prints the postal code, in the field of the reader and in the address', () => {
  for (const printed of ['S570101', 'S(570101)', 'S (570101)', '(S) 570101', '(S)570101', 'S 570101', 's570101', 'S-570101', 'SG 570101', 'S\'pore 570101', 'S’PORE (570101)', 'Spore 570101', 'Singapore 570101', 'SINGAPORE-570101', 'Singapore, 570101', 'Singapore570101', 'Singapore S570101', 'Singapore (570101)', 'Postal Code: 570101', 'S(570 101)', 'S570 101', 'Singapore 570 101']) {
    expect(postalOf(printed, ''), printed).toBe(HERE);
    for (const street of ['Blk 101 Bishan Street 11 #01-23', '1 Jurong West Central 2, #B1-01/02', 'Outlet 640104, 1 Bishan Road', 'Store Code 012345 101 Bishan St 12 #01-2345']) {
      for (const [before, after] of [[' ', ''], [', ', '.'], [' ', '. Tel: 6234 5678'], [' ', ' TEL 62345678 GST REG NO M2-0012345-6'], [' ', ' Trans 004512 281226']]) {
        const address = `${street}${before}${printed}${after}`;
        for (const code of ['', '570101', '570 101', printed, '#01-2345']) expect(postalOf(code, address), `${code} | ${address}`).toBe(HERE);
        // The reader took another number
        expect(postalOf('640104', address), address).toBeNull();
      }
    }
  }
});

test('addresses as they stand on receipts', () => {
  const known: [address: string, postal: string | null][] = [
    ['NTUC FAIRPRICE CO-OPERATIVE LTD BISHAN 510 BISHAN ST 13 #01-520 S570510', '570510'],
    ['Junction 8, 9 Bishan Place #B1-01 Singapore 579837', '579837'],
    ['Sheng Siong Supermarket Pte Ltd, Blk 85 Dawson Road #01-02, S(141085) UEN 198303090N', '141085'],
    ['Giant Tampines, 21 Tampines North Drive 2 #03-01 Singapore 528765 Tel 6788 2222', '528765'],
    ['Giant Tampines, 21 Tampines North Drive 2 Singapore 528765 67882222', '528765'],
    ['290 Orchard Road #B1-07 Paragon S238859 Co. Reg. No. 197301234W', '238859'],
    ['Jewel Changi Airport, 78 Airport Boulevard, #B2-205/206/207, Singapore 819666', '819666'],
    ['1 Raffles Place S 048616', '048616'],
    ['#01-123456 S(570101)', HERE],
    ['POS 000123 1 Bishan Road Singapore 570101 Order 998877', HERE],
    ['1 Bishan Road #01-23S570101', HERE],
    // Phone numbers
    ['Singapore 800 123 4567', null],
    ['Singapore 1800 123 4567', null],
    ['Singapore 656 234 5678', null],
    ['Singapore 6234 5678', null],
    ['Singapore 62345678', null],
    ['Singapore Tel 62345678', null],
    // A head office, or two codes
    ['HQ: 1 Joo Koon Circle Singapore 640104. Outlet: 101 Bishan St 12 570101', null],
    ['Head Office: 1 Joo Koon Circle S629117', null],
    ['Registered address 1 Joo Koon Circle S629117', null],
    ['1 Joo Koon Circle S629117. Outlet: 1 Bishan Road S570101', null],
    // Without a mark it can be anything
    ...['Outlet', 'Outlet Code', 'Outlet no.', 'Store', 'Store Code', 'Trans', 'Bill', 'Txn', 'Staff', 'Site', 'S/N', 'Tel', 'Receipt No:', 'Today\'s', '#', '#01', '#01-', 'Blk 1 Bishan St 11', ''].map((word): [string, null] => [`101 Bishan St 12 ${word} 640104`, null]),
    ['Blk 123 456 Bishan Road', null],
    ['1 Kim Seng Promenade (237994)', null],
    ['GST Reg No 200012345M', null],
    ['Bishan Street 11', null],
    ['', null],
  ];
  for (const [address, postal] of known) expect(postalOf('', address), address).toBe(postal);
});

test('what the reader took for the postal code, beside an address without a clear one', () => {
  const known: [code: string, address: string, postal: string | null][] = [
    ['570101', '', HERE],
    ['570 101', '1 Bishan Road', HERE],
    ['570101', 'Outlet 640104, 1 Bishan Road Tel 6257 0101', HERE],
    ['#01-2345', '', null],
    ['Blk 123 456', '', null],
    ['01-23 45', '', null],
    ['S 5701', 'Tel 91234567', null],
    ['62345678', '', null],
    // It took the number of something else
    ['012345', '101 Bishan St 12 #01-2345', null],
    ['012345', '101 Bishan St 12 #01-2345 570101', null],
    ['640104', 'Outlet 640104, 101 Bishan St 12 570101', null],
    ['640104', 'Outlet 640104, 101 Bishan St 12', null],
    ['640104', '101 Bishan St 12 Outlet Code 640104', null],
    ['640104', 'HQ: 1 Joo Koon Circle Singapore 640104. Outlet: 101 Bishan St 12 570101', null],
    ['640104', 'HQ: 1 Joo Koon Circle. Outlet: 101 Bishan St 12 570101', null],
    // One of the two is for a delivery, and it does not say which
    ['460012', '1 Bishan Road S570101. Deliver to Bedok S460012', null],
  ];
  for (const [code, address, postal] of known) expect(postalOf(code, address), `${code} | ${address}`).toBe(postal);
});
