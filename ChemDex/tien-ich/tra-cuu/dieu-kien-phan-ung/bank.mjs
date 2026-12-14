export const title = "Điều kiện theo từng phản ứng";
export const description =
  "Tìm theo công thức, chất xúc tác hoặc hiện tượng. Các mục mô tả bối cảnh hóa học, không phải hướng dẫn thực nghiệm.";
import catalog from "../../../shared/reaction-catalog.generated.json" with { type: "json" };
const entries = catalog.entries;
export const rows = entries.map((r) => ({
  group: r.topic_vi,
  title: r.equation,
  detail: [
    r.conditions.description_vi,
    r.observation_vi,
    r.explanation_vi,
    ...(r.caveats || []),
  ]
    .filter(Boolean)
    .join("\n"),
}));
