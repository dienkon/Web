/**
 * KAV Auto Study — Test suite Chương 1 (Ứng dụng đạo hàm) & Chương 4 (Xác suất có điều kiện)
 * Khan Academy Việt Nam — "Toán lớp 12".
 *
 * Chạy:   node tests/test_ch1_ch4.js            (toàn bộ)
 *         node tests/test_ch1_ch4.js critical   (lọc theo id / slug chứa chuỗi)
 *         node tests/test_ch1_ch4.js --verbose  (in chi tiết kết quả solver)
 *
 * Mỗi test mô phỏng đúng dữ liệu `info` mà content.js truyền vào `KAVSolver.solveFullQuestion(info, slug)`:
 *   rawQuestionContent : Perseus markdown (`$...$` LaTeX, `[[☃ radio 1]]`, bảng `| ... |`)
 *   choices            : [{ content }]
 *   widgetType         : 'radio' | 'numeric-input' | 'expression'
 *   multipleSelect     : true nếu "Chọn tất cả các đáp án đúng"
 *   inputCount         : số ô nhập (bài 5 phần nhiều widget)
 *
 * Kỳ vọng (expect):
 *   { type: 'radio', index }                    — chọn đúng 1 đáp án
 *   { type: 'multi', indices }                  — chọn đúng tập đáp án (multipleSelect)
 *   { type: 'input', value, decimals? }         — giá trị số (phân số chấp nhận được);
 *                                                 nếu có `decimals`, chuỗi kết quả PHẢI là số thập phân làm tròn đúng
 *   { type: 'multi_widget', inputs: [...], index } — các ô nhập + câu hỏi radio cuối
 *
 * Tất cả đáp án đã được tính tay & kiểm tra lại (xem docs/part_ch1_ch4.md).
 */
'use strict';

const path = require('path');
const KAVSolver = require(path.join(__dirname, '..', 'src', 'solver.js'));

const R = String.raw;
const ch = (arr) => arr.map((c) => ({ content: c }));

// ---------------------------------------------------------------------------
// Ngữ cảnh dùng chung cho các câu "Giải thích ý nghĩa xác suất của biến cố hợp"
// ---------------------------------------------------------------------------
const CTX_SOCCER = R`Một trường trung học phổ thông chọn ngẫu nhiên một học sinh. Gọi $A$ là biến cố học sinh được chọn chơi bóng đá. Gọi $B$ là biến cố học sinh được chọn học lớp $12$.`;

const CHOICES_SOCCER_BASIC = [
  R`Xác suất học sinh được chọn chơi bóng đá và học lớp $12$`,
  R`Xác suất học sinh được chọn chơi bóng đá hoặc học lớp $12$`,
  R`Xác suất học sinh được chọn chơi bóng đá, biết rằng học sinh đó học lớp $12$`,
  R`Xác suất học sinh được chọn học lớp $12$, biết rằng học sinh đó chơi bóng đá`
];

const CHOICES_SOCCER_COMPLEMENT = [
  R`Xác suất học sinh được chọn không chơi bóng đá và không học lớp $12$`,
  R`Xác suất học sinh được chọn không chơi bóng đá hoặc không học lớp $12$`,
  R`Xác suất học sinh được chọn chơi bóng đá và học lớp $12$`,
  R`Xác suất học sinh được chọn không chơi bóng đá, biết rằng học sinh đó không học lớp $12$`
];

const CHOICES_SOCCER_COND_COMPLEMENT = [
  R`Xác suất học sinh được chọn không chơi bóng đá, biết rằng học sinh đó học lớp $12$`,
  R`Xác suất học sinh được chọn học lớp $12$, biết rằng học sinh đó không chơi bóng đá`,
  R`Xác suất học sinh được chọn không chơi bóng đá và học lớp $12$`,
  R`Xác suất học sinh được chọn chơi bóng đá, biết rằng học sinh đó không học lớp $12$`
];

// Bảng hai chiều: phương tiện đến trường (200 học sinh)
const TABLE_TRANSPORT = R`Bảng dưới đây thể hiện kết quả khảo sát $200$ học sinh về phương tiện đến trường.

| | Đi xe buýt | Đi xe đạp | Đi bộ | Tổng |
|:---:|:---:|:---:|:---:|:---:|
| Lớp $10$ | $30$ | $25$ | $15$ | $70$ |
| Lớp $11$ | $20$ | $35$ | $15$ | $70$ |
| Lớp $12$ | $25$ | $20$ | $15$ | $60$ |
| Tổng | $75$ | $80$ | $45$ | $200$ |
`;

// Bảng 2x2 không có hàng/cột tổng
const TABLE_PETS = R`Một lớp học có $60$ học sinh được hỏi xem có nuôi thú cưng hay không. Kết quả được cho trong bảng sau.

| | Có nuôi thú cưng | Không nuôi thú cưng |
|---|---|---|
| Nam | $12$ | $18$ |
| Nữ | $20$ | $10$ |
`;

// Bảng nam/nữ thích bóng đá — ĐỘC LẬP (30/50 = 48/80)
const TABLE_SOCCER_INDEP = R`| | Thích bóng đá | Không thích bóng đá | Tổng |
|:-:|:-:|:-:|:-:|
| Nam | $30$ | $20$ | $50$ |
| Nữ | $18$ | $12$ | $30$ |
| Tổng | $48$ | $32$ | $80$ |
`;

// Bảng nam/nữ thích bóng đá — PHỤ THUỘC (35/50 = 0,7 ≠ 48/80 = 0,6)
const TABLE_SOCCER_DEP = R`| | Thích bóng đá | Không thích bóng đá | Tổng |
|:-:|:-:|:-:|:-:|
| Nam | $35$ | $15$ | $50$ |
| Nữ | $13$ | $17$ | $30$ |
| Tổng | $48$ | $32$ | $80$ |
`;

const FIVE_PART_TAIL = R`

$P(A) = $ [[☃ numeric-input 1]]

$P(B) = $ [[☃ numeric-input 2]]

$P(A \cap B) = $ [[☃ numeric-input 3]]

$P(A \mid B) = $ [[☃ numeric-input 4]]

Hai biến cố $A$ và $B$ có độc lập không?

[[☃ radio 1]]`;

const INDEP_YES_NO = [
  R`Có, $A$ và $B$ độc lập vì $P(A \mid B) = P(A)$.`,
  R`Không, $A$ và $B$ không độc lập vì $P(A \mid B) \neq P(A)$.`
];

// ===========================================================================
// DANH SÁCH TEST
// ===========================================================================
const TESTS = [
  // =========================================================================
  // CHƯƠNG 1 — e/find-critical-points
  // "Tìm các điểm mà tại đó đạo hàm bằng 0 hoặc không xác định"
  // =========================================================================
  {
    id: 'c1-fcp-poly-multi',
    slug: 'find-critical-points',
    desc: "Đa thức bậc 3: f'(x)=3(x-1)(x-3) → x=1, x=3 (multi-select)",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=x^3-6x^2+9x+2$.

Tại những giá trị nào của $x$ thì đạo hàm của $f$ bằng $0$ hoặc không xác định?

**Chọn tất cả các đáp án đúng:**

[[☃ radio 1]]`,
      choices: ch([R`$x=-1$`, R`$x=1$`, R`$x=2$`, R`$x=3$`]),
      widgetType: 'radio',
      multipleSelect: true
    },
    expect: { type: 'multi', indices: [1, 3] }
  },
  {
    id: 'c1-fcp-rational-asymptote',
    slug: 'find-critical-points',
    desc: "Phân thức x²/(x-1): f'=(x²-2x)/(x-1)² → 0 và 2; x=1 KHÔNG thuộc TXĐ nên không chọn",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=\frac{x^2}{x-1}$.

Tại những giá trị nào của $x$ thì đạo hàm của $f$ bằng $0$ hoặc không xác định (và $f$ xác định tại đó)?

**Chọn tất cả các đáp án đúng:**

[[☃ radio 1]]`,
      choices: ch([R`$x=0$`, R`$x=1$`, R`$x=2$`, R`$x=-1$`]),
      widgetType: 'radio',
      multipleSelect: true
    },
    expect: { type: 'multi', indices: [0, 2] }
  },
  {
    id: 'c1-fcp-cusp-x23',
    slug: 'find-critical-points',
    desc: "Lũy thừa hữu tỉ x^{5/3}-5x^{2/3}: f'=(5/3)x^{-1/3}(x-2) → x=0 (không xác định), x=2 (bằng 0)",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=x^{\frac{5}{3}}-5x^{\frac{2}{3}}$.

Tại những giá trị nào của $x$ thì đạo hàm của $f$ bằng $0$ hoặc không xác định?

**Chọn tất cả các đáp án đúng:**

[[☃ radio 1]]`,
      choices: ch([R`$x=0$`, R`$x=2$`, R`$x=5$`, R`$x=-2$`]),
      widgetType: 'radio',
      multipleSelect: true
    },
    expect: { type: 'multi', indices: [0, 1] }
  },
  {
    id: 'c1-fcp-cusp-single',
    slug: 'find-critical-points',
    desc: "Căn bậc ba (x-2)^{2/3}: chỉ x=2 (đạo hàm không xác định) — chọn 1 đáp án",
    info: {
      rawQuestionContent: R`Cho hàm số $g(x)=\sqrt[3]{(x-2)^2}$.

Đạo hàm của $g$ bằng $0$ hoặc không xác định tại giá trị nào của $x$?

[[☃ radio 1]]`,
      choices: ch([R`$x=0$`, R`$x=2$`, R`$x=-2$`, R`Không có giá trị nào`]),
      widgetType: 'radio',
      multipleSelect: false
    },
    expect: { type: 'radio', index: 1 }
  },
  {
    id: 'c1-fcp-vertical-tangent',
    slug: 'find-critical-points',
    desc: "x-3∛x: f'=1-x^{-2/3} → x=±1 (bằng 0) và x=0 (tiếp tuyến đứng, đạo hàm vô hạn)",
    info: {
      rawQuestionContent: R`Cho hàm số $h(x)=x-3\sqrt[3]{x}$.

Tại những giá trị nào của $x$ thì đạo hàm của $h$ bằng $0$ hoặc không xác định?

**Chọn tất cả các đáp án đúng:**

[[☃ radio 1]]`,
      choices: ch([R`$x=-1$`, R`$x=0$`, R`$x=1$`, R`$x=8$`]),
      widgetType: 'radio',
      multipleSelect: true
    },
    expect: { type: 'multi', indices: [0, 1, 2] }
  },
  {
    id: 'c1-fcp-trig-open',
    slug: 'find-critical-points',
    desc: "sin x + cos x trên 0<x<2π: f'=cos x - sin x → π/4, 5π/4",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=\sin(x)+\cos(x)$ với $0<x<2\pi$.

Tại những giá trị nào của $x$ thì đạo hàm của $f$ bằng $0$ hoặc không xác định?

**Chọn tất cả các đáp án đúng:**

[[☃ radio 1]]`,
      choices: ch([R`$x=\frac{\pi}{4}$`, R`$x=\frac{\pi}{2}$`, R`$x=\frac{5\pi}{4}$`, R`$x=\frac{3\pi}{4}$`]),
      widgetType: 'radio',
      multipleSelect: true
    },
    expect: { type: 'multi', indices: [0, 2] }
  },
  {
    id: 'c1-fcp-trig-closed',
    slug: 'find-critical-points',
    desc: "2cos x + x trên 0≤x≤2π: f'=1-2sin x → π/6, 5π/6 (x=0 là đầu mút, f'(0)=1≠0)",
    info: {
      rawQuestionContent: R`Cho hàm số $g(x)=2\cos(x)+x$ với $0\le x\le 2\pi$.

Tại những giá trị nào của $x$ thì đạo hàm của $g$ bằng $0$ hoặc không xác định?

**Chọn tất cả các đáp án đúng:**

[[☃ radio 1]]`,
      choices: ch([R`$x=0$`, R`$x=\frac{\pi}{6}$`, R`$x=\frac{5\pi}{6}$`, R`$x=\frac{7\pi}{6}$`]),
      widgetType: 'radio',
      multipleSelect: true
    },
    expect: { type: 'multi', indices: [1, 2] }
  },
  {
    id: 'c1-fcp-abs-corner',
    slug: 'find-critical-points',
    desc: "|x-3|+2: điểm gãy x=3 (đạo hàm không xác định)",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=|x-3|+2$.

Đạo hàm của $f$ bằng $0$ hoặc không xác định tại giá trị nào của $x$?

[[☃ radio 1]]`,
      choices: ch([R`$x=3$`, R`$x=-3$`, R`$x=2$`, R`Không có giá trị nào`]),
      widgetType: 'radio',
      multipleSelect: false
    },
    expect: { type: 'radio', index: 0 }
  },
  {
    id: 'c1-fcp-none',
    slug: 'find-critical-points',
    desc: "x³+3x+1: f'=3x²+3>0 → không có điểm nào",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=x^3+3x+1$.

Đạo hàm của $f$ bằng $0$ hoặc không xác định tại giá trị nào của $x$?

[[☃ radio 1]]`,
      choices: ch([R`$x=0$`, R`$x=1$`, R`$x=-1$`, R`Không có giá trị nào`]),
      widgetType: 'radio',
      multipleSelect: false
    },
    expect: { type: 'radio', index: 3 }
  },
  {
    id: 'c1-fcp-count',
    slug: 'find-critical-points',
    desc: "ĐẾM số điểm: x⁴-8x²+3 có f'=4x(x²-4) → 3 điểm (đáp án là SỐ LƯỢNG, không phải hoành độ!)",
    info: {
      rawQuestionContent: R`Cho hàm số $g(x)=x^4-8x^2+3$.

Hàm số $g$ có bao nhiêu điểm mà tại đó đạo hàm bằng $0$ hoặc không xác định?

[[☃ radio 1]]`,
      choices: ch([R`$0$`, R`$1$`, R`$2$`, R`$3$`]),
      widgetType: 'radio',
      multipleSelect: false
    },
    expect: { type: 'radio', index: 3 }
  },
  {
    id: 'c1-fcp-exp-product',
    slug: 'find-critical-points',
    desc: "x²·e^{-x}: f'=x(2-x)e^{-x} → x=0 và x=2 (multi-select)",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=x^2 e^{-x}$.

Tại những giá trị nào của $x$ thì đạo hàm của $f$ bằng $0$ hoặc không xác định?

**Chọn tất cả các đáp án đúng:**

[[☃ radio 1]]`,
      choices: ch([R`$x=0$`, R`$x=1$`, R`$x=2$`, R`$x=-2$`]),
      widgetType: 'radio',
      multipleSelect: true
    },
    expect: { type: 'multi', indices: [0, 2] }
  },

  // =========================================================================
  // CHƯƠNG 1 — e/critical-numbers  ("Điểm cực đại & điểm cực tiểu")
  // =========================================================================
  {
    id: 'c1-cn-poly-max',
    slug: 'critical-numbers',
    desc: "x³-3x²+1: f'=3x(x-2) → cực đại tại x=0",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=x^3-3x^2+1$.

Hàm số $f$ đạt cực đại tại giá trị nào của $x$?

[[☃ radio 1]]`,
      choices: ch([R`$x=-2$`, R`$x=0$`, R`$x=1$`, R`$x=2$`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 1 }
  },
  {
    id: 'c1-cn-poly-min',
    slug: 'critical-numbers',
    desc: "x³-3x²+1 → cực tiểu tại x=2",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=x^3-3x^2+1$.

Hàm số $f$ đạt cực tiểu tại giá trị nào của $x$?

[[☃ radio 1]]`,
      choices: ch([R`$x=-2$`, R`$x=0$`, R`$x=1$`, R`$x=2$`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 3 }
  },
  {
    id: 'c1-cn-product-max',
    slug: 'critical-numbers',
    desc: "(x-2)(x-3)²: f'=(x-3)(3x-7) → cực đại tại x=7/3",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=(x-2)(x-3)^2$.

Hàm số $f$ đạt cực đại tại giá trị nào của $x$?

[[☃ radio 1]]`,
      choices: ch([R`$x=2$`, R`$x=\frac{7}{3}$`, R`$x=3$`, R`Không có giá trị nào`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 1 }
  },
  {
    id: 'c1-cn-product-min',
    slug: 'critical-numbers',
    desc: "(x-2)(x-3)² → cực tiểu tại x=3",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=(x-2)(x-3)^2$.

Hàm số $f$ đạt cực tiểu tại giá trị nào của $x$?

[[☃ radio 1]]`,
      choices: ch([R`$x=2$`, R`$x=\frac{7}{3}$`, R`$x=3$`, R`Không có giá trị nào`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 2 }
  },
  {
    id: 'c1-cn-quartic-min-multi',
    slug: 'critical-numbers',
    desc: "x⁴-2x²: cực tiểu tại x=-1 VÀ x=1 (multi-select)",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=x^4-2x^2$.

Hàm số $f$ đạt cực tiểu tại những giá trị nào của $x$?

**Chọn tất cả các đáp án đúng:**

[[☃ radio 1]]`,
      choices: ch([R`$x=-1$`, R`$x=0$`, R`$x=1$`, R`$x=2$`]),
      widgetType: 'radio',
      multipleSelect: true
    },
    expect: { type: 'multi', indices: [0, 2] }
  },
  {
    id: 'c1-cn-exp-min',
    slug: 'critical-numbers',
    desc: "x·eˣ: f'=(x+1)eˣ → cực tiểu tại x=-1",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=xe^{x}$.

Hàm số $f$ đạt cực tiểu tại giá trị nào của $x$?

[[☃ radio 1]]`,
      choices: ch([R`$x=-1$`, R`$x=0$`, R`$x=1$`, R`Không có giá trị nào`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 0 }
  },
  {
    id: 'c1-cn-exp-nomax',
    slug: 'critical-numbers',
    desc: "x·eˣ: KHÔNG có cực đại",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=xe^{x}$.

Hàm số $f$ đạt cực đại tại giá trị nào của $x$?

[[☃ radio 1]]`,
      choices: ch([R`$x=-1$`, R`$x=0$`, R`$x=1$`, R`Không có giá trị nào`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 3 }
  },
  {
    id: 'c1-cn-rational-max',
    slug: 'critical-numbers',
    desc: "x+4/x: f'=1-4/x² → cực đại tại x=-2 (x=0 ngoài TXĐ)",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=x+\frac{4}{x}$.

Hàm số $f$ đạt cực đại tại giá trị nào của $x$?

[[☃ radio 1]]`,
      choices: ch([R`$x=-2$`, R`$x=0$`, R`$x=2$`, R`$x=4$`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 0 }
  },
  {
    id: 'c1-cn-rational-maxvalue',
    slug: 'critical-numbers',
    desc: "x+4/x: GIÁ TRỊ cực đại = f(-2) = -4",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=x+\frac{4}{x}$.

Giá trị cực đại của hàm số $f$ là bao nhiêu?

[[☃ radio 1]]`,
      choices: ch([R`$-4$`, R`$4$`, R`$-2$`, R`$2$`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 0 }
  },
  {
    id: 'c1-cn-numeric-input',
    slug: 'critical-numbers',
    desc: "x⁴-4x³: f'=4x²(x-3); x=0 KHÔNG đổi dấu → cực tiểu duy nhất x=3 (ô nhập số)",
    info: {
      rawQuestionContent: R`Cho hàm số $g(x)=x^4-4x^3$.

Hàm số $g$ đạt cực tiểu tại $x=$ [[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 3 }
  },
  {
    id: 'c1-cn-cusp-min',
    slug: 'critical-numbers',
    desc: "(x-1)^{2/3}+2: điểm nhọn x=1 (f' không xác định nhưng f đổi chiều giảm→tăng) → cực tiểu tại x=1",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=(x-1)^{\frac{2}{3}}+2$.

Hàm số $f$ đạt cực tiểu tại giá trị nào của $x$?

[[☃ radio 1]]`,
      choices: ch([R`$x=0$`, R`$x=1$`, R`$x=2$`, R`Không có giá trị nào`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 1 }
  },

  // =========================================================================
  // CHƯƠNG 1 — e/extreme-value-theorem
  // "Giá trị lớn nhất và giá trị nhỏ nhất của hàm số trên một đoạn"
  // =========================================================================
  {
    id: 'c1-evt-max-endpoint',
    slug: 'extreme-value-theorem',
    desc: "x³-3x+1 trên [0;2]: f(0)=1, f(1)=-1, f(2)=3 → GTLN=3 (tại đầu mút)",
    info: {
      rawQuestionContent: R`Giá trị lớn nhất của hàm số $f(x)=x^3-3x+1$ trên đoạn $[0;2]$ là

[[☃ radio 1]]`,
      choices: ch([R`$1$`, R`$-1$`, R`$3$`, R`$5$`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 2 }
  },
  {
    id: 'c1-evt-min-numeric',
    slug: 'extreme-value-theorem',
    desc: "x³-3x+1 trên [0;2] → GTNN=-1 tại x=1 (ô nhập số)",
    info: {
      rawQuestionContent: R`Giá trị nhỏ nhất của hàm số $f(x)=x^3-3x+1$ trên đoạn $[0;2]$ là [[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: -1 }
  },
  {
    id: 'c1-evt-min-location',
    slug: 'extreme-value-theorem',
    desc: "x³-3x+1 trên [0;2] → đạt GTNN tại x=1 (hỏi HOÀNH ĐỘ)",
    info: {
      rawQuestionContent: R`Trên đoạn $[0;2]$, hàm số $f(x)=x^3-3x+1$ đạt giá trị nhỏ nhất tại giá trị nào của $x$?

[[☃ radio 1]]`,
      choices: ch([R`$x=0$`, R`$x=1$`, R`$x=2$`, R`$x=\sqrt{3}$`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 1 }
  },
  {
    id: 'c1-evt-le-notation',
    slug: 'extreme-value-theorem',
    desc: "x⁴-2x²+3 trên -2≤x≤1: f(-2)=11 → GTLN=11",
    info: {
      rawQuestionContent: R`Cho hàm số $f(x)=x^4-2x^2+3$. Giá trị lớn nhất của $f$ trên đoạn $-2 \le x \le 1$ là

[[☃ radio 1]]`,
      choices: ch([R`$2$`, R`$3$`, R`$11$`, R`$6$`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 2 }
  },
  {
    id: 'c1-evt-trig-max',
    slug: 'extreme-value-theorem',
    desc: "x+2cos x trên [0;π]: f'=1-2sin x → GTLN = π/6+√3 tại x=π/6",
    info: {
      rawQuestionContent: R`Giá trị lớn nhất của hàm số $f(x)=x+2\cos x$ trên đoạn $[0;\pi]$ là

[[☃ radio 1]]`,
      choices: ch([R`$\frac{\pi}{6}+\sqrt{3}$`, R`$2$`, R`$\pi-2$`, R`$\frac{5\pi}{6}-\sqrt{3}$`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 0 }
  },
  {
    id: 'c1-evt-trig-min',
    slug: 'extreme-value-theorem',
    desc: "x+2cos x trên [0;π] → GTNN = 5π/6-√3 tại x=5π/6",
    info: {
      rawQuestionContent: R`Giá trị nhỏ nhất của hàm số $f(x)=x+2\cos x$ trên đoạn $[0;\pi]$ là

[[☃ radio 1]]`,
      choices: ch([R`$\frac{\pi}{6}+\sqrt{3}$`, R`$2$`, R`$\pi-2$`, R`$\frac{5\pi}{6}-\sqrt{3}$`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 3 }
  },
  {
    id: 'c1-evt-rational-numeric',
    slug: 'extreme-value-theorem',
    desc: "(x²+4)/x trên [1;4]: f(1)=5, f(2)=4, f(4)=5 → GTNN=4 (ô nhập số)",
    info: {
      rawQuestionContent: R`Giá trị nhỏ nhất của hàm số $f(x)=\frac{x^2+4}{x}$ trên đoạn $[1;4]$ là [[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 4 }
  },
  {
    id: 'c1-evt-continuity-concept',
    slug: 'extreme-value-theorem',
    desc: "Định lý: chỉ hàm LIÊN TỤC trên đoạn [-1;1] mới chắc chắn có GTLN & GTNN → 1/(x-2)",
    info: {
      rawQuestionContent: R`Hàm số nào dưới đây chắc chắn có giá trị lớn nhất và giá trị nhỏ nhất trên đoạn $[-1;1]$?

[[☃ radio 1]]`,
      choices: ch([R`$f(x)=\frac{1}{x}$`, R`$g(x)=\frac{1}{x-2}$`, R`$h(x)=\frac{1}{x+1}$`, R`$k(x)=\frac{1}{4x^2-1}$`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 1 }
  },
  {
    id: 'c1-evt-cusp-interval',
    slug: 'extreme-value-theorem',
    desc: "x^{2/3} trên [-1;8]: GTNN = 0 tại điểm nhọn x=0 (f'(0) không xác định)",
    info: {
      rawQuestionContent: R`Giá trị nhỏ nhất của hàm số $f(x)=x^{\frac{2}{3}}$ trên đoạn $[-1;8]$ là

[[☃ radio 1]]`,
      choices: ch([R`$-1$`, R`$0$`, R`$1$`, R`$4$`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 1 }
  },

  // =========================================================================
  // CHƯƠNG 1 — e/extreme-values-from-graphs
  // "GTLN, GTNN của hàm số trên toàn tập xác định"
  // =========================================================================
  {
    id: 'c1-evg-xexp-max',
    slug: 'extreme-values-from-graphs',
    desc: "x·e^{-2x} trên ℝ: f'=e^{-2x}(1-2x) → GTLN = 1/(2e) tại x=1/2",
    info: {
      rawQuestionContent: R`Giá trị lớn nhất của hàm số $f(x)=xe^{-2x}$ trên $\mathbb{R}$ là

[[☃ radio 1]]`,
      choices: ch([R`$\frac{1}{2e}$`, R`$\frac{1}{e}$`, R`$\frac{1}{2}$`, R`Hàm số không có giá trị lớn nhất`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 0 }
  },
  {
    id: 'c1-evg-xexp-nomin',
    slug: 'extreme-values-from-graphs',
    desc: "x·e^{-2x}: f→-∞ khi x→-∞ → KHÔNG có GTNN",
    info: {
      rawQuestionContent: R`Giá trị nhỏ nhất của hàm số $f(x)=xe^{-2x}$ trên $\mathbb{R}$ là

[[☃ radio 1]]`,
      choices: ch([R`$0$`, R`$-\frac{1}{2e}$`, R`$-1$`, R`Hàm số không có giá trị nhỏ nhất`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 3 }
  },
  {
    id: 'c1-evg-parabola-max-numeric',
    slug: 'extreme-values-from-graphs',
    desc: "-x²+4x → GTLN = 4 tại x=2 (ô nhập số)",
    info: {
      rawQuestionContent: R`Giá trị lớn nhất của hàm số $f(x)=-x^2+4x$ trên tập xác định của nó là [[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 4 }
  },
  {
    id: 'c1-evg-parabola-nomin',
    slug: 'extreme-values-from-graphs',
    desc: "-x²+4x → KHÔNG có GTNN",
    info: {
      rawQuestionContent: R`Giá trị nhỏ nhất của hàm số $f(x)=-x^2+4x$ trên $\mathbb{R}$ là

[[☃ radio 1]]`,
      choices: ch([R`$0$`, R`$4$`, R`$-4$`, R`Hàm số không có giá trị nhỏ nhất`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 3 }
  },
  {
    id: 'c1-evg-rational-min',
    slug: 'extreme-values-from-graphs',
    desc: "4x/(x²+1): f'=4(1-x²)/(x²+1)² → GTNN = -2 tại x=-1 (tiệm cận ngang y=0)",
    info: {
      rawQuestionContent: R`Giá trị nhỏ nhất của hàm số $f(x)=\frac{4x}{x^2+1}$ trên $\mathbb{R}$ là

[[☃ radio 1]]`,
      choices: ch([R`$-2$`, R`$-1$`, R`$0$`, R`Hàm số không có giá trị nhỏ nhất`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 0 }
  },
  {
    id: 'c1-evg-quartic-nomax',
    slug: 'extreme-values-from-graphs',
    desc: "x⁴-8x²+1 → KHÔNG có GTLN (GTNN = -15)",
    info: {
      rawQuestionContent: R`Giá trị lớn nhất của hàm số $f(x)=x^4-8x^2+1$ trên $\mathbb{R}$ là

[[☃ radio 1]]`,
      choices: ch([R`$1$`, R`$-15$`, R`$0$`, R`Hàm số không có giá trị lớn nhất`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 3 }
  },
  {
    id: 'c1-evg-quartic-min-numeric',
    slug: 'extreme-values-from-graphs',
    desc: "x⁴-8x²+1 → GTNN = -15 tại x=±2 (ô nhập số)",
    info: {
      rawQuestionContent: R`Giá trị nhỏ nhất của hàm số $f(x)=x^4-8x^2+1$ trên $\mathbb{R}$ là [[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: -15 }
  },
  {
    id: 'c1-evg-sqrt-domain-min',
    slug: 'extreme-values-from-graphs',
    desc: "√(4-x²), TXĐ [-2;2]: GTNN = 0 tại ĐẦU MÚT TXĐ x=±2",
    info: {
      rawQuestionContent: R`Giá trị nhỏ nhất của hàm số $f(x)=\sqrt{4-x^2}$ trên tập xác định của nó là

[[☃ radio 1]]`,
      choices: ch([R`$0$`, R`$2$`, R`$-2$`, R`Hàm số không có giá trị nhỏ nhất`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 0 }
  },
  {
    id: 'c1-evg-sqrt-domain-max',
    slug: 'extreme-values-from-graphs',
    desc: "√(4-x²) → GTLN = 2 tại x=0",
    info: {
      rawQuestionContent: R`Giá trị lớn nhất của hàm số $f(x)=\sqrt{4-x^2}$ trên tập xác định của nó là

[[☃ radio 1]]`,
      choices: ch([R`$0$`, R`$2$`, R`$4$`, R`Hàm số không có giá trị lớn nhất`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 1 }
  },
  {
    id: 'c1-evg-bell-asymptote-nomin',
    slug: 'extreme-values-from-graphs',
    desc: "1/(x²+1) > 0 với mọi x và tiến về 0 khi x→±∞ (không bao giờ đạt 0) → KHÔNG có GTNN!",
    info: {
      rawQuestionContent: R`Giá trị nhỏ nhất của hàm số $f(x)=\frac{1}{x^2+1}$ trên $\mathbb{R}$ là

[[☃ radio 1]]`,
      choices: ch([R`$0$`, R`$1$`, R`$-1$`, R`Hàm số không có giá trị nhỏ nhất`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 3 }
  },

  // =========================================================================
  // CHƯƠNG 1 — Quiz / Bài kiểm tra chương: đơn điệu & bảng xét dấu f'
  // =========================================================================
  {
    id: 'c1-unit-decreasing-interval',
    slug: 'unit-test-ch1',
    desc: "x³-3x: f'=3(x²-1)<0 trên (-1;1) → nghịch biến trên (-1;1)",
    info: {
      rawQuestionContent: R`Hàm số $f(x)=x^3-3x$ nghịch biến trên khoảng nào dưới đây?

[[☃ radio 1]]`,
      choices: ch([R`$(-1;1)$`, R`$(-\infty;-1)$`, R`$(1;+\infty)$`, R`$(-\infty;+\infty)$`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 0 }
  },
  {
    id: 'c1-unit-increasing-from-derivative',
    slug: 'unit-test-ch1',
    desc: "Cho f'(x)=(x-1)(x+2)²: f'>0 ⇔ x>1 → đồng biến trên (1;+∞)",
    info: {
      rawQuestionContent: R`Cho hàm số $f$ có đạo hàm $f'(x)=(x-1)(x+2)^2$ với mọi $x \in \mathbb{R}$. Hàm số $f$ đồng biến trên khoảng nào dưới đây?

[[☃ radio 1]]`,
      choices: ch([R`$(-\infty;-2)$`, R`$(-2;1)$`, R`$(1;+\infty)$`, R`$(-\infty;1)$`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 2 }
  },
  {
    id: 'c1-unit-count-extrema-from-derivative',
    slug: 'unit-test-ch1',
    desc: "Cho f'(x)=x(x-2)²(x+3): f' đổi dấu tại x=0 và x=-3 (x=2 nghiệm kép) → 2 điểm cực trị",
    info: {
      rawQuestionContent: R`Cho hàm số $f$ có đạo hàm $f'(x)=x(x-2)^2(x+3)$ với mọi $x \in \mathbb{R}$. Số điểm cực trị của hàm số $f$ là

[[☃ radio 1]]`,
      choices: ch([R`$1$`, R`$2$`, R`$3$`, R`$4$`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 1 }
  },

  // =========================================================================
  // CHƯƠNG 4 — e/interpret-probabilities-compound-events
  // "Giải thích ý nghĩa xác suất của biến cố hợp"
  // =========================================================================
  {
    id: 'c4-interp-intersection',
    slug: 'interpret-probabilities-compound-events',
    desc: "P(A ∩ B) → '... và ...'",
    info: {
      rawQuestionContent: `${CTX_SOCCER}\n\n` + R`Biểu thức $P(A \cap B)$ biểu thị điều gì?

[[☃ radio 1]]`,
      choices: ch(CHOICES_SOCCER_BASIC),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 0 }
  },
  {
    id: 'c4-interp-union',
    slug: 'interpret-probabilities-compound-events',
    desc: "P(A ∪ B) → '... hoặc ...'",
    info: {
      rawQuestionContent: `${CTX_SOCCER}\n\n` + R`Biểu thức $P(A \cup B)$ biểu thị điều gì?

[[☃ radio 1]]`,
      choices: ch(CHOICES_SOCCER_BASIC),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 1 }
  },
  {
    id: 'c4-interp-cond-AgivenB',
    slug: 'interpret-probabilities-compound-events',
    desc: "P(A | B) → 'A, biết rằng B' (thứ tự quan trọng!)",
    info: {
      rawQuestionContent: `${CTX_SOCCER}\n\n` + R`Biểu thức $P(A \mid B)$ biểu thị điều gì?

[[☃ radio 1]]`,
      choices: ch(CHOICES_SOCCER_BASIC),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 2 }
  },
  {
    id: 'c4-interp-cond-BgivenA',
    slug: 'interpret-probabilities-compound-events',
    desc: "P(B | A) (dạng thanh đứng '|') → 'B, biết rằng A'",
    info: {
      rawQuestionContent: `${CTX_SOCCER}\n\n` + R`Biểu thức $P(B|A)$ biểu thị điều gì?

[[☃ radio 1]]`,
      choices: ch(CHOICES_SOCCER_BASIC),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 3 }
  },
  {
    id: 'c4-interp-complement-intersection',
    slug: 'interpret-probabilities-compound-events',
    desc: "P(A^C ∩ B^C) → 'không ... và không ...'",
    info: {
      rawQuestionContent: `${CTX_SOCCER}\n\n` + R`Biểu thức $P(A^C \cap B^C)$ biểu thị điều gì?

[[☃ radio 1]]`,
      choices: ch(CHOICES_SOCCER_COMPLEMENT),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 0 }
  },
  {
    id: 'c4-interp-overline-cond',
    slug: 'interpret-probabilities-compound-events',
    desc: "P(Ā | B) với \\overline{A} → 'không A, biết rằng B'",
    info: {
      rawQuestionContent: `${CTX_SOCCER}\n\n` + R`Biểu thức $P(\overline{A} \mid B)$ biểu thị điều gì?

[[☃ radio 1]]`,
      choices: ch(CHOICES_SOCCER_COND_COMPLEMENT),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 0 }
  },
  {
    id: 'c4-interp-cond-given-complement',
    slug: 'interpret-probabilities-compound-events',
    desc: "P(B | A^C) → 'B, biết rằng không A'",
    info: {
      rawQuestionContent: `${CTX_SOCCER}\n\n` + R`Biểu thức $P(B \mid A^C)$ biểu thị điều gì?

[[☃ radio 1]]`,
      choices: ch(CHOICES_SOCCER_COND_COMPLEMENT),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 1 }
  },
  {
    id: 'c4-interp-reverse-notation',
    slug: 'interpret-probabilities-compound-events',
    desc: "Ngược lại: lời → kí hiệu. 'nuôi mèo, biết rằng nuôi chó' = P(M | D)",
    info: {
      rawQuestionContent: R`Chọn ngẫu nhiên một người trong khu phố. Gọi $D$ là biến cố người được chọn nuôi chó và $M$ là biến cố người được chọn nuôi mèo.

Biểu thức nào dưới đây biểu diễn xác suất người được chọn nuôi mèo, biết rằng người đó nuôi chó?

[[☃ radio 1]]`,
      choices: ch([R`$P(D \mid M)$`, R`$P(M \mid D)$`, R`$P(D \cap M)$`, R`$P(D \cup M)$`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 1 }
  },

  // =========================================================================
  // CHƯƠNG 4 — e/identifying-dependent-and-independent-events
  // "Biến cố phụ thuộc và biến cố độc lập"
  // =========================================================================
  {
    id: 'c4-indep-deck-heart-face',
    slug: 'identifying-dependent-and-independent-events',
    desc: "Bộ 52 lá: A=lá cơ, B=lá hình người → 1/4, 3/13, 3/52, 1/4 → ĐỘC LẬP (đáp án 'Đúng/Sai')",
    info: {
      rawQuestionContent: R`Một lá bài được rút ngẫu nhiên từ bộ bài tiêu chuẩn $52$ lá. Gọi $A$ là biến cố rút được lá cơ. Gọi $B$ là biến cố rút được lá hình người (J, Q, K).` + FIVE_PART_TAIL,
      choices: ch([
        R`Đúng, $A$ và $B$ độc lập vì $P(A \mid B) = P(A)$.`,
        R`Sai, $A$ và $B$ không độc lập vì $P(A \mid B) \neq P(A)$.`
      ]),
      widgetType: 'radio',
      inputCount: 4
    },
    expect: { type: 'multi_widget', inputs: [1 / 4, 3 / 13, 3 / 52, 1 / 4], index: 0 }
  },
  {
    id: 'c4-indep-deck-red-heart',
    slug: 'identifying-dependent-and-independent-events',
    desc: "Bộ 52 lá: A=lá màu đỏ, B=lá cơ → 1/2, 1/4, 1/4, 1 → PHỤ THUỘC (đáp án 'Có/Không')",
    info: {
      rawQuestionContent: R`Một lá bài được rút ngẫu nhiên từ bộ bài tiêu chuẩn $52$ lá. Gọi $A$ là biến cố rút được lá màu đỏ. Gọi $B$ là biến cố rút được lá cơ.` + FIVE_PART_TAIL,
      choices: ch(INDEP_YES_NO),
      widgetType: 'radio',
      inputCount: 4
    },
    expect: { type: 'multi_widget', inputs: [1 / 2, 1 / 4, 1 / 4, 1], index: 1 }
  },
  {
    id: 'c4-indep-deck-ace-black',
    slug: 'identifying-dependent-and-independent-events',
    desc: "Bộ 52 lá: A=lá Át, B=lá màu đen → 1/13, 1/2, 1/26, 1/13 → ĐỘC LẬP",
    info: {
      rawQuestionContent: R`Một lá bài được rút ngẫu nhiên từ bộ bài tiêu chuẩn $52$ lá. Gọi $A$ là biến cố rút được lá Át. Gọi $B$ là biến cố rút được lá màu đen.` + FIVE_PART_TAIL,
      choices: ch(INDEP_YES_NO),
      widgetType: 'radio',
      inputCount: 4
    },
    expect: { type: 'multi_widget', inputs: [1 / 13, 1 / 2, 1 / 26, 1 / 13], index: 0 }
  },
  {
    id: 'c4-indep-dice',
    slug: 'identifying-dependent-and-independent-events',
    desc: "Xúc xắc: A=số chẵn {2,4,6}, B=lớn hơn 4 {5,6} → 1/2, 1/3, 1/6, 1/2 → ĐỘC LẬP",
    info: {
      rawQuestionContent: R`Gieo một con xúc xắc $6$ mặt cân đối và đồng chất. Gọi $A$ là biến cố số chấm xuất hiện là số chẵn. Gọi $B$ là biến cố số chấm xuất hiện lớn hơn $4$.` + FIVE_PART_TAIL,
      choices: ch(INDEP_YES_NO),
      widgetType: 'radio',
      inputCount: 4
    },
    expect: { type: 'multi_widget', inputs: [1 / 2, 1 / 3, 1 / 6, 1 / 2], index: 0 }
  },
  {
    id: 'c4-indep-dice-dependent',
    slug: 'identifying-dependent-and-independent-events',
    desc: "Xúc xắc: A=số lẻ {1,3,5}, B=nhỏ hơn 4 {1,2,3} → 1/2, 1/2, 1/3, 2/3 → PHỤ THUỘC",
    info: {
      rawQuestionContent: R`Gieo một con xúc xắc $6$ mặt cân đối và đồng chất. Gọi $A$ là biến cố số chấm xuất hiện là số lẻ. Gọi $B$ là biến cố số chấm xuất hiện nhỏ hơn $4$.` + FIVE_PART_TAIL,
      choices: ch(INDEP_YES_NO),
      widgetType: 'radio',
      inputCount: 4
    },
    expect: { type: 'multi_widget', inputs: [1 / 2, 1 / 2, 1 / 3, 2 / 3], index: 1 }
  },
  {
    id: 'c4-indep-two-coins',
    slug: 'identifying-dependent-and-independent-events',
    desc: "Tung 2 đồng xu: A=đồng 1 ngửa, B=đúng một mặt ngửa → 1/2, 1/2, 1/4, 1/2 → ĐỘC LẬP",
    info: {
      rawQuestionContent: R`Tung hai đồng xu cân đối và đồng chất. Gọi $A$ là biến cố đồng xu thứ nhất xuất hiện mặt ngửa. Gọi $B$ là biến cố có đúng một đồng xu xuất hiện mặt ngửa.` + FIVE_PART_TAIL,
      choices: ch(INDEP_YES_NO),
      widgetType: 'radio',
      inputCount: 4
    },
    expect: { type: 'multi_widget', inputs: [1 / 2, 1 / 2, 1 / 4, 1 / 2], index: 0 }
  },
  {
    id: 'c4-indep-table-5part',
    slug: 'identifying-dependent-and-independent-events',
    desc: "Bảng 2 chiều 5 phần: A=nam, B=thích bóng đá → 5/8, 3/5, 3/8, 5/8 → ĐỘC LẬP",
    info: {
      rawQuestionContent: R`Một câu lạc bộ khảo sát $80$ thành viên về việc có thích bóng đá hay không. Kết quả được cho trong bảng sau.

` + TABLE_SOCCER_INDEP + R`
Chọn ngẫu nhiên một thành viên. Gọi $A$ là biến cố thành viên được chọn là nam. Gọi $B$ là biến cố thành viên được chọn thích bóng đá.` + FIVE_PART_TAIL,
      choices: ch(INDEP_YES_NO),
      widgetType: 'radio',
      inputCount: 4
    },
    expect: { type: 'multi_widget', inputs: [5 / 8, 3 / 5, 3 / 8, 5 / 8], index: 0 }
  },
  {
    id: 'c4-indep-table-single-indep',
    slug: 'identifying-dependent-and-independent-events',
    desc: "Bảng 2 chiều 1 câu: P(thích|nam)=30/50=0,6=P(thích)=48/80 → ĐỘC LẬP",
    info: {
      rawQuestionContent: R`Một câu lạc bộ khảo sát $80$ thành viên về việc có thích bóng đá hay không. Kết quả được cho trong bảng sau.

` + TABLE_SOCCER_INDEP + R`
Chọn ngẫu nhiên một thành viên. Biến cố "thành viên được chọn là nam" và biến cố "thành viên được chọn thích bóng đá" có độc lập không?

[[☃ radio 1]]`,
      choices: ch([
        R`Có, hai biến cố độc lập vì $P(\text{thích bóng đá} \mid \text{nam}) = P(\text{thích bóng đá})$.`,
        R`Không, hai biến cố phụ thuộc vì $P(\text{thích bóng đá} \mid \text{nam}) \neq P(\text{thích bóng đá})$.`
      ]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 0 }
  },
  {
    id: 'c4-indep-table-single-dep',
    slug: 'identifying-dependent-and-independent-events',
    desc: "Bảng 2 chiều 1 câu: P(thích|nam)=35/50=0,7 ≠ 0,6 → PHỤ THUỘC",
    info: {
      rawQuestionContent: R`Một câu lạc bộ khảo sát $80$ thành viên về việc có thích bóng đá hay không. Kết quả được cho trong bảng sau.

` + TABLE_SOCCER_DEP + R`
Chọn ngẫu nhiên một thành viên. Biến cố "thành viên được chọn là nam" và biến cố "thành viên được chọn thích bóng đá" có độc lập không?

[[☃ radio 1]]`,
      choices: ch([
        R`Có, hai biến cố độc lập vì $P(\text{thích bóng đá} \mid \text{nam}) = P(\text{thích bóng đá})$.`,
        R`Không, hai biến cố phụ thuộc vì $P(\text{thích bóng đá} \mid \text{nam}) \neq P(\text{thích bóng đá})$.`
      ]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 1 }
  },
  {
    id: 'c4-indep-given-joint',
    slug: 'identifying-dependent-and-independent-events',
    desc: "P(A)=0,4; P(B)=0,5; P(A∩B)=0,2 = 0,4·0,5 → ĐỘC LẬP",
    info: {
      rawQuestionContent: R`Cho hai biến cố $A$ và $B$ với $P(A)=0{,}4$, $P(B)=0{,}5$ và $P(A \cap B)=0{,}2$.

Hai biến cố $A$ và $B$ có độc lập không?

[[☃ radio 1]]`,
      choices: ch([R`Có, $A$ và $B$ độc lập.`, R`Không, $A$ và $B$ phụ thuộc.`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 0 }
  },
  {
    id: 'c4-indep-given-conditional',
    slug: 'identifying-dependent-and-independent-events',
    desc: "P(A)=0,45; P(B)=0,6; P(A|B)=0,3 ≠ P(A) → PHỤ THUỘC",
    info: {
      rawQuestionContent: R`Cho hai biến cố $A$ và $B$ với $P(A)=0{,}45$, $P(B)=0{,}6$ và $P(A \mid B)=0{,}3$.

Hai biến cố $A$ và $B$ có độc lập không?

[[☃ radio 1]]`,
      choices: ch([R`Có, $A$ và $B$ độc lập.`, R`Không, $A$ và $B$ phụ thuộc.`]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 1 }
  },
  {
    id: 'c4-indep-word-percent',
    slug: 'identifying-dependent-and-independent-events',
    desc: "60% ăn sáng, 25% đi xe buýt, 15% cả hai: 0,6·0,25=0,15 → ĐỘC LẬP",
    info: {
      rawQuestionContent: R`Ở một trường học, $60\%$ học sinh ăn sáng ở nhà, $25\%$ học sinh đi xe buýt đến trường và $15\%$ học sinh vừa ăn sáng ở nhà vừa đi xe buýt đến trường.

Gọi $A$ là biến cố học sinh được chọn ngẫu nhiên ăn sáng ở nhà và $B$ là biến cố học sinh đó đi xe buýt đến trường. Hai biến cố $A$ và $B$ có độc lập không?

[[☃ radio 1]]`,
      choices: ch([
        R`Độc lập, vì $P(A \cap B) = P(A) \cdot P(B)$.`,
        R`Phụ thuộc, vì $P(A \cap B) \neq P(A) \cdot P(B)$.`
      ]),
      widgetType: 'radio'
    },
    expect: { type: 'radio', index: 0 }
  },

  // =========================================================================
  // CHƯƠNG 4 — e/probability-general-multiplication
  // "Áp dụng dạng tổng quát của quy tắc nhân xác suất"
  // =========================================================================
  {
    id: 'c4-mult-percent-escaped',
    slug: 'probability-general-multiplication',
    desc: "60% nữ × 25% đeo kính = 0,15 (phần trăm viết dạng LaTeX `\\%`)",
    info: {
      rawQuestionContent: R`Trong một lớp học, $60\%$ học sinh là nữ. Trong số các học sinh nữ, có $25\%$ học sinh đeo kính.

Chọn ngẫu nhiên một học sinh trong lớp. Xác suất để học sinh đó là nữ và đeo kính là bao nhiêu?

Làm tròn đến hàng phần trăm.

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 0.15, decimals: 2 }
  },
  {
    id: 'c4-mult-decimal-comma',
    slug: 'probability-general-multiplication',
    desc: "3% lỗi × 0{,}9 phát hiện = 0,027 (làm tròn hàng phần nghìn)",
    info: {
      rawQuestionContent: R`Một nhà máy có $3\%$ sản phẩm bị lỗi. Nếu một sản phẩm bị lỗi thì máy kiểm tra phát hiện ra lỗi đó với xác suất $0{,}9$.

Chọn ngẫu nhiên một sản phẩm. Tính xác suất sản phẩm đó bị lỗi và bị máy kiểm tra phát hiện.

Làm tròn đến hàng phần nghìn.

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 0.027, decimals: 3 }
  },
  {
    id: 'c4-mult-fractions',
    slug: 'probability-general-multiplication',
    desc: "P(mưa T7)=2/5, P(mưa CN | mưa T7)=3/4 → 3/10",
    info: {
      rawQuestionContent: R`Xác suất trời mưa vào thứ Bảy là $\frac{2}{5}$. Nếu thứ Bảy trời mưa thì xác suất Chủ nhật cũng mưa là $\frac{3}{4}$.

Xác suất trời mưa vào cả thứ Bảy và Chủ nhật là bao nhiêu?

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 3 / 10 }
  },
  {
    id: 'c4-mult-two-aces',
    slug: 'probability-general-multiplication',
    desc: "Rút lần lượt 2 lá không hoàn lại, cả hai là Át: 4/52 · 3/51 = 1/221",
    info: {
      rawQuestionContent: R`Rút lần lượt hai lá bài không hoàn lại từ một bộ bài tiêu chuẩn $52$ lá.

Xác suất để cả hai lá bài đều là lá Át là bao nhiêu?

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 1 / 221 }
  },
  {
    id: 'c4-mult-rounding-half-up',
    slug: 'probability-general-multiplication',
    desc: "70% × 35% = 0,245 → làm tròn hàng phần trăm = 0,25 (lỗi dấu phẩy động: 0.7*0.35=0.24499…)",
    info: {
      rawQuestionContent: R`Có $70\%$ khách hàng của một cửa hàng là thành viên. Trong số các khách hàng là thành viên, $35\%$ sử dụng phiếu giảm giá.

Chọn ngẫu nhiên một khách hàng. Xác suất khách hàng đó là thành viên và sử dụng phiếu giảm giá là bao nhiêu?

Làm tròn đến hàng phần trăm.

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 0.25, decimals: 2 }
  },
  {
    id: 'c4-mult-three-stage',
    slug: 'probability-general-multiplication',
    desc: "Ba giai đoạn: 0,8 × 0,5 × 0,25 = 0,1",
    info: {
      rawQuestionContent: R`Một ứng viên phải vượt qua ba vòng phỏng vấn. Xác suất vượt qua vòng $1$ là $0{,}8$. Nếu đã qua vòng $1$, xác suất qua vòng $2$ là $0{,}5$. Nếu đã qua vòng $1$ và vòng $2$, xác suất qua vòng $3$ là $0{,}25$.

Xác suất ứng viên vượt qua cả ba vòng là bao nhiêu?

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 0.1 }
  },
  {
    id: 'c4-mult-reverse',
    slug: 'probability-general-multiplication',
    desc: "Ngược: P(A)=0,6; P(A∩B)=0,42 → P(B|A)=0,42/0,6=0,7 (KHÔNG phải tích!)",
    info: {
      rawQuestionContent: R`Cho $P(A)=0{,}6$ và $P(A \cap B)=0{,}42$.

Tính $P(B \mid A)$.

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 0.7 }
  },

  // =========================================================================
  // CHƯƠNG 4 — e/dependent_probability  ("Xác suất có điều kiện" — rút bi/bóng)
  // =========================================================================
  {
    id: 'c4-dep-red-then-blue',
    slug: 'dependent_probability',
    desc: "3 đỏ, 2 xanh, 6 vàng; không đặt lại; đỏ rồi xanh: 3/11 · 2/10 = 3/55",
    info: {
      rawQuestionContent: R`Một túi chứa $3$ viên bi đỏ, $2$ viên bi xanh và $6$ viên bi vàng. Bạn lấy ngẫu nhiên lần lượt hai viên bi mà không đặt lại.

Xác suất để viên bi thứ nhất màu đỏ và viên bi thứ hai màu xanh là bao nhiêu?

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 3 / 55 }
  },
  {
    id: 'c4-dep-both-red-digit-count',
    slug: 'dependent_probability',
    desc: "5 đỏ, 4 xanh; lấy '$2$ quả bóng không hoàn lại'; cả hai đỏ: 5/9 · 4/8 = 5/18",
    info: {
      rawQuestionContent: R`Một hộp có $5$ quả bóng đỏ và $4$ quả bóng xanh. Lấy ngẫu nhiên lần lượt $2$ quả bóng không hoàn lại.

Xác suất để cả hai quả bóng đều màu đỏ là bao nhiêu?

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 5 / 18 }
  },
  {
    id: 'c4-dep-with-replacement',
    slug: 'dependent_probability',
    desc: "4 đỏ, 6 trắng; CÓ đặt lại; trắng rồi đỏ: 6/10 · 4/10 = 6/25",
    info: {
      rawQuestionContent: R`Một túi có $4$ viên bi đỏ và $6$ viên bi trắng. Lấy ngẫu nhiên một viên bi, ghi lại màu rồi đặt lại vào túi, sau đó lấy tiếp một viên bi.

Xác suất để lần thứ nhất lấy được bi trắng và lần thứ hai lấy được bi đỏ là bao nhiêu?

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 6 / 25 }
  },
  {
    id: 'c4-dep-with-replacement-same',
    slug: 'dependent_probability',
    desc: "2 đỏ, 3 xanh; có hoàn lại; cả hai lần xanh: (3/5)² = 9/25",
    info: {
      rawQuestionContent: R`Một túi có $2$ viên bi đỏ và $3$ viên bi xanh. Lấy ngẫu nhiên một viên bi, ghi lại màu rồi hoàn lại vào túi, sau đó lấy tiếp một viên bi.

Xác suất để cả hai lần đều lấy được bi xanh là bao nhiêu?

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 9 / 25 }
  },
  {
    id: 'c4-dep-different-colors',
    slug: 'dependent_probability',
    desc: "3 đỏ, 5 xanh; không hoàn lại; hai viên KHÁC MÀU: 2·(3·5)/(8·7) = 15/28",
    info: {
      rawQuestionContent: R`Một túi có $3$ viên bi đỏ và $5$ viên bi xanh. Lấy ngẫu nhiên lần lượt hai viên bi không hoàn lại.

Xác suất để hai viên bi lấy được khác màu là bao nhiêu?

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 15 / 28 }
  },
  {
    id: 'c4-dep-same-color-socks',
    slug: 'dependent_probability',
    desc: "6 tất đen, 4 tất trắng; không hoàn lại; CÙNG MÀU: (6·5+4·3)/(10·9) = 7/15",
    info: {
      rawQuestionContent: R`Trong ngăn kéo có $6$ chiếc tất đen và $4$ chiếc tất trắng. Lấy ngẫu nhiên lần lượt hai chiếc tất không hoàn lại.

Xác suất để hai chiếc tất lấy được cùng màu là bao nhiêu?

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 7 / 15 }
  },
  {
    id: 'c4-dep-three-draws',
    slug: 'dependent_probability',
    desc: "7 xanh, 5 đỏ; lấy $3$ viên không hoàn lại; cả ba xanh: 7·6·5/(12·11·10) = 7/44",
    info: {
      rawQuestionContent: R`Một túi có $7$ viên bi xanh và $5$ viên bi đỏ. Lấy ngẫu nhiên lần lượt $3$ viên bi không hoàn lại.

Xác suất để cả ba viên bi đều màu xanh là bao nhiêu?

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 7 / 44 }
  },

  // =========================================================================
  // CHƯƠNG 4 — e/calculating-conditional-probability ("Tính xác suất có điều kiện")
  // =========================================================================
  {
    id: 'c4-cond-table-3x3',
    slug: 'calculating-conditional-probability',
    desc: "Bảng 3×3 có tổng: P(lớp 12 | xe buýt) = 25/75 = 1/3",
    info: {
      rawQuestionContent: TABLE_TRANSPORT + R`
Chọn ngẫu nhiên một học sinh trong số này. Biết rằng học sinh đó đi xe buýt, xác suất học sinh đó học lớp $12$ là bao nhiêu?

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 1 / 3 }
  },
  {
    id: 'c4-cond-table-3x3-rounded',
    slug: 'calculating-conditional-probability',
    desc: "Bảng 3×3: P(đi bộ | lớp 10) = 15/70 ≈ 0,21 (làm tròn hàng phần trăm)",
    info: {
      rawQuestionContent: TABLE_TRANSPORT + R`
Chọn ngẫu nhiên một học sinh lớp $10$ trong số này. Tính xác suất học sinh đó đi bộ đến trường.

Làm tròn đến hàng phần trăm.

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 0.21, decimals: 2 }
  },
  {
    id: 'c4-cond-table-2x2-notation',
    slug: 'calculating-conditional-probability',
    desc: "Bảng 2×2 không có tổng: P(có nuôi thú cưng | nữ) = 20/30 = 2/3",
    info: {
      rawQuestionContent: TABLE_PETS + R`
Chọn ngẫu nhiên một học sinh trong lớp. Tính $P(\text{có nuôi thú cưng} \mid \text{nữ})$.

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 2 / 3 }
  },
  {
    id: 'c4-cond-table-2x2-reverse',
    slug: 'calculating-conditional-probability',
    desc: "Bảng 2×2: P(nữ | có nuôi thú cưng) = 20/32 = 5/8",
    info: {
      rawQuestionContent: TABLE_PETS + R`
Chọn ngẫu nhiên một học sinh trong lớp. Biết rằng học sinh đó có nuôi thú cưng, xác suất học sinh đó là nữ là bao nhiêu?

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 5 / 8 }
  },
  {
    id: 'c4-cond-word-decimals',
    slug: 'calculating-conditional-probability',
    desc: "P(vani ∩ sundae)=0,12; P(sundae)=0,4 → P(vani | sundae) = 0,3",
    info: {
      rawQuestionContent: R`Tại một quán kem, xác suất một khách hàng gọi kem vani và bánh sundae là $0{,}12$. Xác suất một khách hàng gọi bánh sundae là $0{,}4$.

Tính xác suất một khách hàng gọi kem vani, biết rằng khách hàng đó gọi bánh sundae.

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 0.3 }
  },
  {
    id: 'c4-cond-word-three-numbers',
    slug: 'calculating-conditional-probability',
    desc: "40% Pháp, 30% Đức, 10% cả hai → P(Pháp | Đức) = 0,1/0,3 ≈ 0,33 (3 số liệu — phải chọn đúng 2)",
    info: {
      rawQuestionContent: R`Ở một trường đại học, $40\%$ sinh viên học tiếng Pháp, $30\%$ sinh viên học tiếng Đức và $10\%$ sinh viên học cả tiếng Pháp và tiếng Đức.

Chọn ngẫu nhiên một sinh viên. Biết rằng sinh viên đó học tiếng Đức, tính xác suất sinh viên đó học tiếng Pháp.

Làm tròn đến hàng phần trăm.

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 0.33, decimals: 2 }
  },
  {
    id: 'c4-cond-formula-fractions',
    slug: 'calculating-conditional-probability',
    desc: "P(A∩B)=1/6; P(B)=1/2 → P(A|B) = 1/3",
    info: {
      rawQuestionContent: R`Cho hai biến cố $A$ và $B$ với $P(A \cap B)=\frac{1}{6}$ và $P(B)=\frac{1}{2}$.

$P(A \mid B) = $ [[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 1 / 3 }
  },

  // =========================================================================
  // CHƯƠNG 4 — Bài kiểm tra chương: sơ đồ cây / xác suất toàn phần / Bayes
  // =========================================================================
  {
    id: 'c4-unit-total-probability',
    slug: 'unit-test-ch4',
    desc: "Xác suất toàn phần: 0,6·0,02 + 0,4·0,05 = 0,032",
    info: {
      rawQuestionContent: R`Một nhà máy có hai dây chuyền sản xuất. Dây chuyền I sản xuất $60\%$ tổng số sản phẩm với tỉ lệ phế phẩm là $2\%$. Dây chuyền II sản xuất $40\%$ tổng số sản phẩm với tỉ lệ phế phẩm là $5\%$.

Chọn ngẫu nhiên một sản phẩm của nhà máy. Tính xác suất sản phẩm đó là phế phẩm.

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 0.032 }
  },
  {
    id: 'c4-unit-bayes',
    slug: 'unit-test-ch4',
    desc: "Bayes: P(II | phế phẩm) = 0,02/0,032 = 0,625",
    info: {
      rawQuestionContent: R`Một nhà máy có hai dây chuyền sản xuất. Dây chuyền I sản xuất $60\%$ tổng số sản phẩm với tỉ lệ phế phẩm là $2\%$. Dây chuyền II sản xuất $40\%$ tổng số sản phẩm với tỉ lệ phế phẩm là $5\%$.

Chọn ngẫu nhiên một sản phẩm và thấy đó là phế phẩm. Tính xác suất sản phẩm đó do dây chuyền II sản xuất.

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 0.625 }
  },
  {
    id: 'c4-unit-bayes-medical',
    slug: 'unit-test-ch4',
    desc: "Xét nghiệm y tế (Bayes): 1% mắc bệnh, độ nhạy 95%, dương tính giả 5% → P(bệnh | +) = 0,0095 / 0,059 ≈ 0,16",
    info: {
      rawQuestionContent: R`Một căn bệnh hiếm gặp có tỉ lệ mắc trong cộng đồng là $1\%$. Một xét nghiệm chẩn đoán cho kết quả dương tính ở $95\%$ số người thực sự mắc bệnh, nhưng cũng cho kết quả dương tính giả ở $5\%$ số người không mắc bệnh.

Chọn ngẫu nhiên một người và thấy kết quả xét nghiệm là dương tính. Tính xác suất người đó thực sự mắc bệnh.

Làm tròn đến hàng phần trăm.

[[☃ numeric-input 1]]`,
      choices: [],
      widgetType: 'numeric-input'
    },
    expect: { type: 'input', value: 0.16, decimals: 2 }
  }
];

// ===========================================================================
// BỘ KIỂM TRA KẾT QUẢ
// ===========================================================================
function parseAnswerNumber(raw) {
  if (raw === undefined || raw === null) return NaN;
  let s = String(raw).trim().replace(/\$/g, '').replace(/\{,\}/g, '.').replace(/(\d),(\d)/g, '$1.$2');
  s = s.replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '($1)/($2)');
  s = s.replace(/\s+/g, '');
  if (!/^[-+0-9.()/*]+$/.test(s) || s === '') return NaN;
  try {
    // eslint-disable-next-line no-new-func
    const v = Function(`"use strict"; return (${s});`)();
    return typeof v === 'number' ? v : NaN;
  } catch (_) {
    return NaN;
  }
}

function answerText(res) {
  if (!res) return undefined;
  if (res.plainNumeric !== undefined && res.plainNumeric !== null) return String(res.plainNumeric);
  if (res.latex !== undefined && res.latex !== null) return String(res.latex);
  if (Array.isArray(res.keystrokes)) return res.keystrokes.filter((k) => k.length === 1).join('');
  return undefined;
}

function selectedIndices(res) {
  if (!res) return [];
  if (Array.isArray(res.choiceIndices) && res.choiceIndices.length > 0) return [...res.choiceIndices].sort((a, b) => a - b);
  if (Number.isInteger(res.choiceIndex) && res.choiceIndex >= 0) return [res.choiceIndex];
  return [];
}

function checkNumber(text, expected, decimals) {
  const v = parseAnswerNumber(text);
  if (!Number.isFinite(v)) return `không đọc được số từ "${text}"`;
  if (decimals !== undefined) {
    const want = expected.toFixed(decimals).replace(/0+$/, '').replace(/\.$/, '');
    const norm = String(text).trim().replace(',', '.');
    const normTrim = norm.includes('.') ? norm.replace(/0+$/, '').replace(/\.$/, '') : norm;
    if (normTrim !== want) return `cần số thập phân "${want}" (làm tròn ${decimals} chữ số), nhận "${text}"`;
    return null;
  }
  if (Math.abs(v - expected) > 1e-6) return `cần ${expected}, nhận "${text}" (= ${v})`;
  return null;
}

function evaluate(test, res) {
  const exp = test.expect;
  if (!res || !res.ok) return `solver không giải được (${res && res.reason ? res.reason : 'null'})`;
  switch (exp.type) {
    case 'radio': {
      const sel = selectedIndices(res);
      if (sel.length !== 1 || sel[0] !== exp.index) return `cần chọn [${exp.index}], nhận [${sel.join(',')}] (action=${res.action})`;
      return null;
    }
    case 'multi': {
      const sel = selectedIndices(res);
      const want = [...exp.indices].sort((a, b) => a - b);
      if (sel.join(',') !== want.join(',')) return `cần chọn [${want.join(',')}], nhận [${sel.join(',')}] (action=${res.action})`;
      return null;
    }
    case 'input': {
      return checkNumber(answerText(res), exp.value, exp.decimals);
    }
    case 'multi_widget': {
      if (!Array.isArray(res.inputs)) return `cần action multi_widget với inputs[], nhận action=${res.action}`;
      for (let i = 0; i < exp.inputs.length; i++) {
        const err = checkNumber(res.inputs[i], exp.inputs[i]);
        if (err) return `ô nhập #${i + 1}: ${err}`;
      }
      if (exp.index !== undefined && res.choiceIndex !== exp.index) {
        return `câu radio cuối: cần [${exp.index}], nhận [${res.choiceIndex}]`;
      }
      return null;
    }
    default:
      return `expect.type không hợp lệ: ${exp.type}`;
  }
}

function run() {
  const args = process.argv.slice(2);
  const verbose = args.includes('--verbose') || args.includes('-v');
  const filters = args.filter((a) => !a.startsWith('-'));
  const selected = TESTS.filter((t) => filters.length === 0 || filters.some((f) => t.id.includes(f) || t.slug.includes(f)));

  let pass = 0;
  const failures = [];
  const bySlug = new Map();

  for (const t of selected) {
    let res;
    let err;
    try {
      res = KAVSolver.solveFullQuestion({ inputCount: 1, multipleSelect: false, ...t.info }, t.slug);
      err = evaluate(t, res);
    } catch (e) {
      err = `EXCEPTION: ${e && e.message ? e.message : e}`;
    }
    const stat = bySlug.get(t.slug) || { pass: 0, total: 0 };
    stat.total++;
    if (!err) {
      pass++;
      stat.pass++;
      console.log(`  \u2714 ${t.id}`);
    } else {
      failures.push({ t, err });
      console.log(`  \u2718 ${t.id} — ${t.desc}\n      → ${err}`);
    }
    if (verbose && res) {
      const brief = { ok: res.ok, action: res.action, choiceIndex: res.choiceIndex, choiceIndices: res.choiceIndices, latex: res.latex, plainNumeric: res.plainNumeric, inputs: res.inputs };
      console.log(`      solver: ${JSON.stringify(brief)}`);
      if (Array.isArray(res.steps)) res.steps.forEach((s) => console.log(`        · ${s}`));
    }
    bySlug.set(t.slug, stat);
  }

  console.log('\n=== Tổng kết theo bài (slug) ===');
  for (const [slug, s] of bySlug) {
    console.log(`  ${s.pass === s.total ? '\u2714' : '\u2718'} ${slug.padEnd(48)} ${s.pass}/${s.total}`);
  }
  console.log(`\nKẾT QUẢ: ${pass}/${selected.length} đạt, ${failures.length} lỗi.`);
  process.exitCode = failures.length > 0 ? 1 : 0;
}

module.exports = { TESTS, evaluate, parseAnswerNumber };

if (require.main === module) run();
