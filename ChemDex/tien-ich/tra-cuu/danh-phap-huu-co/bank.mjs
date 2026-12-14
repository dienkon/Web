export const title = "Tên và đồng phân hữu cơ";
export const description =
  "Mạch thẳng được sinh theo quy tắc. Các ví dụ đồng phân liên kết với hồ sơ trong kho, không liệt kê hết đồng phân lập thể.";
import groups from "../../../shared/molecular-isomers.json" with { type: "json" };
const stems = [
  "meth",
  "eth",
  "prop",
  "but",
  "pent",
  "hex",
  "hept",
  "oct",
  "non",
  "dec",
  "undec",
  "dodec",
  "tridec",
  "tetradec",
  "pentadec",
  "hexadec",
  "heptadec",
  "octadec",
  "nonadec",
  "icos",
];
const series = [
  ["Ankan", "ane", "CH3", 1],
  ["Ancol", "ol", "OH", 1],
  ["Axit", "anoic acid", "COOH", 1],
  ["Anđehit", "anal", "CHO", 1],
  ["Anken", "ene", "CH=CH2", 2],
  ["Ankin", "yne", "C≡CH", 2],
];
export const rows = [
  ...Object.values(groups).flatMap((g) =>
    g.examples.map((x) => ({
      group: "Đồng phân",
      title: g.formula + " · " + (x.iupacName || x.name),
      detail: x.condensed + " · " + x.name + "\n" + x.feature,
    })),
  ),
  ...series.flatMap(([group, suffix, tail, min]) =>
    stems.flatMap((stem, i) => {
      const n = i + 1;
      if (n < min) return [];
      const end =
        suffix === "ol"
          ? n < 3
            ? "anol"
            : "an-1-ol"
          : min === 2 && n >= 4
            ? "-1-" + suffix
            : suffix;
      const name = stem + end;
      const tailCarbon = suffix === "ol" ? 0 : min;
      const chain = n - tailCarbon;
      const prefix =
        chain <= 0
          ? ""
          : chain === 1
            ? "CH3"
            : chain === 2
              ? "CH3CH2"
              : "CH3(CH2)" + (chain - 1);
      const condensed = prefix
        ? prefix + tail
        : suffix === "ane"
          ? "CH4"
          : min === 2
            ? suffix === "ene"
              ? "CH2=CH2"
              : "HC≡CH"
            : "H" + tail;
      return [
        {
          group,
          name,
          condensed,
          title: name + " · " + condensed,
          detail:
            "Mạch chính " +
            n +
            " carbon · gốc tên " +
            stem +
            " · đuôi " +
            end +
            ". " +
            (min === 2
              ? "Đánh số từ đầu gần liên kết bội nhất."
              : suffix === "ol"
                ? "Nhóm OH nằm ở đầu mạch."
                : suffix === "ane"
                  ? "Hydrocarbon no, mạch thẳng."
                  : "Carbon của nhóm chức được tính trong mạch chính."),
        },
      ];
    }),
  ),
];
