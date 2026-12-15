// Inspect the representation that actually loaded. A failed source download
// can leave an illustrative fallback even when the catalog has coordinates.
export function geometryPolicy(record, model) {
  const source = record.structure;
  const generated = !!model?.generated || !source || source.dimension !== "3d";
  const result = (kind, measure, label) => ({
    kind, measure, label,
    phase: generated ? null : source.referenceGeometry?.phase ?? (source.format === "cif" ? "solid" : null),
    provenance: generated ? "ChemDex" : source.provenance ?? null,
    source: generated ? null : source.source ?? null,
  });
  if (record.material) return result("material", "none", "Vật liệu minh họa. Không đo hình học.");
  if (model?.mode === "atom") return result("atom", "none", "Nguyên tử đơn lẻ. Không có cặp nguyên tử để đo.");
  if (model?.mode === "composition") return result("composition", "none",
    "Sơ đồ thành phần. Vị trí chỉ để đếm nguyên tử, không dùng để đo khoảng cách hay góc.");
  if (model?.componentLayout || model?.mode === "ions") return result("components", model?.groups ? "within-group" : "none",
    model?.groups ? "Các nhóm tách rời. Chỉ đo minh họa trong cùng một nhóm." : "Thành phần ion. Không đo vị trí giữa các ion.");
  if (generated) return result("approximate", "illustrative", "Tọa độ sinh gần đúng. Số đo chỉ để minh họa.");
  if (source.format === "cif") return result("crystal", "model", "Ô mạng tinh thể. Đo trên các vị trí đang hiển thị.");
  if (source.referenceGeometry) return result("reference", "model", "Hình học tham chiếu. Kiểm tra pha và nguồn trước khi so sánh.");
  return result("coordinates", "model", "Đo trên cấu dạng trong tệp nguồn. Tọa độ có thể do máy tính tạo.");
}
