"""Compare non-KAV source cells, resolving shared strings and ignoring recalculated caches."""
import json
import pathlib
import sys
import zipfile
import xml.etree.ElementTree as ET

NS = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
REL = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'

def read_book(file):
    result = {}
    with zipfile.ZipFile(file) as archive:
        strings = [''.join(node.itertext()) for node in ET.fromstring(archive.read('xl/sharedStrings.xml')).findall('s:si', NS)]
        relationships = {node.attrib['Id']: node.attrib['Target'] for node in ET.fromstring(archive.read('xl/_rels/workbook.xml.rels'))}
        workbook = ET.fromstring(archive.read('xl/workbook.xml'))
        for sheet in workbook.find('s:sheets', NS):
            if 'KAV' in sheet.attrib['name']:
                continue
            target = relationships[sheet.attrib[REL]]
            target = target.lstrip('/') if target.startswith('/') else 'xl/' + target
            cells = {}
            for cell in ET.fromstring(archive.read(target)).findall('s:sheetData/s:row/s:c', NS):
                formula = cell.find('s:f', NS)
                value = cell.find('s:v', NS)
                inline = cell.find('s:is', NS)
                if formula is not None:
                    normalized = (formula.text or '').replace('_xlfn.', '').replace('_xlws.', '')
                    cells[cell.attrib['r']] = ('formula', normalized)
                elif value is not None:
                    text = strings[int(value.text)] if cell.attrib.get('t') == 's' else value.text
                    cells[cell.attrib['r']] = ('value', text)
                elif inline is not None:
                    cells[cell.attrib['r']] = ('value', ''.join(inline.itertext()))
            result[sheet.attrib['name']] = cells
    return result

source = pathlib.Path('C:/Users/Duong Thanh Dien/OneDrive/Excel/Kinh Doanh.xlsx')
copies = sorted(pathlib.Path('artifacts').glob('excel-*/Kinh-Doanh-TEST-COPY.xlsx'))
before, after = read_book(source), read_book(copies[-1])
differences = []
for name, cells in before.items():
    for address in cells.keys() | after[name].keys():
        if cells.get(address) != after[name].get(address):
            differences.append({'sheet': name, 'cell': address})
print(json.dumps({'nonKavSheets': len(before), 'changedCells': differences, 'preserved': not differences}))
sys.exit(1 if differences else 0)
