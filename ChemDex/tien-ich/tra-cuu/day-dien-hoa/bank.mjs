export const title = "Cặp kim loại và phản ứng thế";
export const description =
  "Tìm bằng ký hiệu kim loại hoặc công thức muối. Phản ứng thế có thể phụ thuộc môi trường và tình trạng bề mặt.";
import catalog from "../../../shared/reaction-catalog.generated.json" with { type: "json" };
const entries = catalog.entries;
export const rows = entries
  .filter((x) => x.family === "displacement")
  .map((x) => ({
    group: x.reactants.find((p) => p.phase === "s")?.formula || x.topic_vi,
    title: x.equation,
    detail: [
      x.ionic.equation,
      x.explanation_vi,
      x.conditions.description_vi,
      x.observation_vi,
    ].join("\n"),
  }));
