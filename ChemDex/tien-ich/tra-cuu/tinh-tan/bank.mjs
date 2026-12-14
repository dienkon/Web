export const title = "Kết tủa và ion tham gia";
export const description =
  "Đối chiếu kết tủa theo pha rắn của sản phẩm. Không dùng số lượng phản ứng thay cho tích số tan.";
import catalog from "../../../shared/reaction-catalog.generated.json" with { type: "json" };
const entries = catalog.entries;
export const rows = entries
  .filter((x) => x.family === "precipitation")
  .flatMap((x) =>
    x.products
      .filter((p) => p.phase === "s")
      .map((p) => ({
        group: p.formula,
        title: x.equation,
        detail: [
          x.ionic.equation,
          x.conditions.description_vi,
          x.observation_vi,
        ].join("\n"),
      })),
  );
