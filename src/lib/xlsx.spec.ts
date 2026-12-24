import { strToU8, zipSync } from 'fflate';

import { readSpreadsheetBytes, readXlsxBytes } from './xlsx';

describe('readXlsxBytes', () => {
  it('reads shared strings, inline strings and numbers from the first sheet', () => {
    const zip = zipSync({
      'xl/sharedStrings.xml': strToU8(
        '<sst><si><t>Adı</t></si><si><t>Soyadı</t></si><si><r><t>Ay</t></r><r><t>şe</t></r></si><si><t>Kaya &amp; Co</t></si></sst>'
      ),
      'xl/worksheets/sheet1.xml': strToU8(
        '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>' +
          '<row r="2"><c r="A2" t="s"><v>2</v></c><c r="C2" t="s"><v>3</v></c><c r="D2"><v>12</v></c></row>' +
          '<row r="3"><c r="B3" t="inlineStr"><is><t>Ali</t></is></c></row><row r="4"></row></sheetData></worksheet>'
      ),
    });
    expect(readXlsxBytes(zip)).toEqual([
      ['Adı', 'Soyadı'],
      ['Ayşe', '', 'Kaya & Co', '12'],
      ['', 'Ali'],
    ]);
  });

  it('falls back to CSV for text files', () => {
    expect(readSpreadsheetBytes('liste.csv', strToU8('Adı;Soyadı\nAli;Kaya\n'))).toEqual([
      ['Adı', 'Soyadı'],
      ['Ali', 'Kaya'],
    ]);
  });
});
