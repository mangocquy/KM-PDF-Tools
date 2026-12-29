#!/usr/bin/env python3
"""Sinh bảng entity IFC (IFC4X3_ADD2) cho hộp thoại "Export to IFC As" và chèn vào src/bim/model.js
giữa hai dấu /*IFC-DATA-BEGIN*/ và /*IFC-DATA-END*/.  Chỉ chạy khi cần cập nhật (cần: pip install ifcopenshell).
Mỗi dòng: độ_sâu|Tên|cờ|PredefinedType(cách nhau bằng dấu cách)|giá_trị_chỉ_có_ở_IFC4X3|bố_cục_thuộc_tính
 cờ: a = trừu tượng (không có nút chọn), x = entity chỉ có từ IFC4X3."""
import re, sys, ifcopenshell.ifcopenshell_wrapper as w
S = w.schema_by_name('IFC4X3_ADD2'); S4 = w.schema_by_name('IFC4')
E = {e.name(): e for e in S.entities()}; E4 = {e.name(): e for e in S4.entities()}
HIDE = {'IfcAnnotation', 'IfcWallStandardCase', 'IfcBuilding', 'IfcBuildingStorey'}   # Revit không liệt kê các lớp này
kids = {}
for n, e in E.items():
    if e.supertype(): kids.setdefault(e.supertype().name(), []).append(n)
def enum(e):
    for a in e.all_attributes():
        if a.name() == 'PredefinedType':
            t = a.type_of_attribute()
            for f in (lambda: t.declared_type().enumeration_items(), lambda: t.type_of_declaration().declared_type().enumeration_items()):
                try: return list(f())
                except Exception: pass
    return None
def lay(e):
    return ''.join('T' if a.name() == 'Tag' else 'P' if a.name() == 'PredefinedType' else '$' for a in list(e.all_attributes())[7:])
lines = []
def walk(n, d):
    if n in HIDE: return
    e = E[n]; abs_ = e.is_abstract(); p = enum(e); p4 = enum(E4[n]) if n in E4 else None
    fl = ('a' if abs_ else '') + ('x' if n not in E4 else '')
    l = lay(e); dflt = 'TP' if p else 'T' if 'Tag' in [a.name() for a in e.all_attributes()] else ''
    lines.append('|'.join([str(d), n, fl, ' '.join(p or []), ' '.join(v for v in (p or []) if p4 is not None and v not in p4) if p4 is not None else '', l if l != dflt else '']))
    for k in sorted(kids.get(n, [])): walk(k, d + 1)
for root in ('IfcProduct', 'IfcTypeProduct'):
    lines.append('0|' + root + '|ah|||'); [walk(k, 1) for k in sorted(kids[root])]
lines.append('0|IfcGroup|ah|||'); walk('IfcGroup', 1)
block = "/*IFC-DATA-BEGIN*/\n  const IFC_DATA = [\n" + ',\n'.join("    '" + l + "'" for l in lines) + "\n  ].join('\\n');\n  /*IFC-DATA-END*/"
path = sys.argv[1] if len(sys.argv) > 1 else 'src/bim/model.js'
src = open(path, encoding='utf-8').read()
if '/*IFC-DATA-BEGIN*/' in src: src = re.sub(r'/\*IFC-DATA-BEGIN\*/.*?/\*IFC-DATA-END\*/', lambda m: block, src, flags=re.S)
else: print('chưa có dấu IFC-DATA-BEGIN trong', path); sys.exit(1)
open(path, 'w', encoding='utf-8').write(src); print(len(lines), 'dòng')
