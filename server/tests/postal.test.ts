import { expect, test } from 'bun:test';
import { postalOf } from '../src/postal';

const HERE = '570101';

test('the ways a receipt prints the postal code, in the field of the reader and in the address', () => {
  for (const printed of ['570101', '(570101)', 'S570101', 'S(570101)', 'S (570101)', '(S) 570101', '(S)570101', 'S 570101', 's570101', 'S-570101', 'SG 570101', 'S\'pore 570101', 'S’PORE (570101)', 'Spore 570101', 'Singapore 570101', 'SINGAPORE-570101', 'Singapore, 570101', 'Singapore570101', 'Singapore S570101', 'Singapore (570101)', 'Postal Code: 570101', 'S(570 101)', 'S570 101', 'Singapore 570 101']) {
    expect(postalOf(printed, ''), printed).toBe(HERE);
    for (const street of ['Blk 101 Bishan Street 11 #01-23', '1 Jurong West Central 2, #B1-01/02']) {
      for (const [before, after] of [[' ', ''], [', ', '.'], [' ', ' Tel: 6234 5678'], [' ', ' TEL 62345678 GST REG NO M2-0012345-6']]) {
        const address = `${street}${before}${printed}${after}`;
        expect(postalOf('', address), address).toBe(HERE);
      }
    }
  }
  expect(postalOf('570 101', '')).toBe(HERE);
});

test('addresses as they stand on receipts', () => {
  const known: [address: string, postal: string | null][] = [
    ['NTUC FAIRPRICE CO-OPERATIVE LTD BISHAN 510 BISHAN ST 13 #01-520 S570510', '570510'],
    ['Junction 8, 9 Bishan Place #B1-01 Singapore 579837', '579837'],
    ['Sheng Siong Supermarket Pte Ltd, Blk 85 Dawson Road #01-02, S(141085) UEN 198303090N', '141085'],
    ['Giant Tampines, 21 Tampines North Drive 2 #03-01 Singapore 528765 Tel 6788 2222', '528765'],
    ['290 Orchard Road #B1-07 Paragon S238859 Co. Reg. No. 197301234W', '238859'],
    ['Jewel Changi Airport, 78 Airport Boulevard, #B2-205/206/207, Singapore 819666', '819666'],
    ['1 Kim Seng Promenade, #B1-07/08, (237994)', '237994'],
    ['Blk 768 Woodlands Ave 6 730768', '730768'],
    ['3 Gateway Drive #01-04 608532 Tel:67345678 Fax:67345679', '608532'],
    ['1 Raffles Place S 048616', '048616'],
    ['1 Joo Koon Circle Singapore 629117', '629117'],
    // Other numbers beside it
    ['Outlet 570101, 1 Jurong West S(640104)', '640104'],
    ['Outlet 640104, Bishan Street 11 S(570101)', HERE],
    ['#01-123456 S(570101)', HERE],
    ['Store 123456 Blk 1 Bishan St 11 570101', HERE],
    ['Blk 1 Bishan St 11 #01-2345 570101 Receipt No: 004512', HERE],
    ['POS 000123 1 Bishan Road Singapore 570101 Order 998877', HERE],
    ['1 Bishan Road S570101. Tel 623456', HERE],
    ['123 456 Bishan Road Singapore 570 101', HERE],
    // Not clear, or none
    ['HQ: 1 Joo Koon Circle S629117. Outlet: 1 Bishan Road S570101', null],
    ['1 Bishan Road 570101 281226', null],
    ['Blk 123 456 Bishan Road', null],
    ['Bishan 570 101', null],
    ['Outlet 570101, Bishan Road', null],
    ['Outlet no. 570101', null],
    ['Tel: 623456', null],
    ['#01-123456', null],
    ['# 123456', null],
    ['Tel 62345678 / 9123 4567', null],
    ['Singapore Tel 62345678', null],
    ['Singapore 6234 5678', null],
    ['Singapore 62345678', null],
    ['GST Reg No 200012345M', null],
    ['S/N 123456-7', null],
    ['Bishan Street 11', null],
    ['', null],
  ];
  for (const [address, postal] of known) expect(postalOf('', address), address).toBe(postal);
});

test('what the reader took for the postal code, beside the address', () => {
  const known: [code: string, address: string, postal: string | null][] = [
    ['#01-2345', 'S(570101)', HERE],
    ['#01-2345', '', null],
    ['Blk 123 456', '', null],
    ['Blk 123 456', '1 Bishan Road Singapore 570101', HERE],
    ['01-23 45', '', null],
    ['S 5701', 'Tel 91234567', null],
    ['62345678', '', null],
    ['none', '1 Bishan Road S570101', HERE],
    ['570101', '1 Bishan Road', HERE],
    ['570101', 'Outlet 640104, 1 Bishan Road', HERE],
    // Another one is for a delivery
    ['570101', '1 Bishan Road S570101. Deliver to Bedok S460012', HERE],
    // They do not agree
    ['570101', 'Outlet 570101, 1 Jurong West S(640104)', null],
  ];
  for (const [code, address, postal] of known) expect(postalOf(code, address), `${code} | ${address}`).toBe(postal);
});
