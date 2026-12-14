export const title = "Nhận biết qua hiện tượng";
export const description =
  "Chỉ lấy phản ứng có mô tả màu đã ghi nhận trong danh mục. Màu có thể phụ thuộc pH, nồng độ và trạng thái của mẫu.";
import catalog from "../../../shared/reaction-catalog.generated.json" with { type: "json" };
const entries = catalog.entries;
export const rows = entries
  .filter(
    (x) =>
      !/(chưa gán|chưa có dữ liệu)/i.test(x.observation_vi) &&
      /(trắng|xanh|đỏ|nâu|tím|hồng|đen|vàng|không màu|da cam)/i.test(
        x.observation_vi,
      ),
  )
  .map((x) => ({
    group: x.topic_vi,
    title: x.observation_vi,
    detail:
      x.equation + "\n" + x.conditions.description_vi + "\n" + x.explanation_vi,
  }));
