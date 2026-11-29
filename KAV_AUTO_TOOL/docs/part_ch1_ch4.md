# Hướng Dẫn Giải Chi Tiết Toán Lớp 12 (Khan Academy Việt Nam) — Chương 1 & Chương 4

Tài liệu này trình bày đầy đủ kiến thức cốt lõi, công thức chuẩn, quy trình giải từng bước, các bẫy sai lầm thường gặp và ví dụ minh họa sát thực tế cho toàn bộ **Chương 1 (Ứng dụng đạo hàm để khảo sát và vẽ đồ thị của hàm số)** và **Chương 4 (Xác suất có điều kiện)** trên hệ thống **Khan Academy Việt Nam — Toán lớp 12 (Kết nối tri thức với cuộc sống)**.

---

## PHẦN I. CHƯƠNG 1 — ỨNG DỤNG ĐẠO HÀM ĐỂ KHẢO SÁT VÀ VẼ ĐỒ THỊ CỦA HÀM SỐ

### Tổng quan cấu trúc Chương 1 trên Khan Academy Việt Nam

| STT | Loại | Tên mục học tập | Slug định danh | Trọng tâm kiến thức |
|:---:|:---:|---|---|---|
| 1 | Bài tập (`/e/`) | Tìm các điểm mà tại đó đạo hàm bằng 0 hoặc không xác định | `find-critical-points` | Điểm tới hạn (critical numbers): $f'(c)=0$ hoặc $f'(c)$ không xác định với $c \in D_f$ |
| 2 | Bài tập (`/e/`) | Điểm cực đại & điểm cực tiểu | `critical-numbers` | Dấu hiệu 1 (đổi dấu $f'$) và Dấu hiệu 2 ($f''$) để tìm điểm cực đại, cực tiểu |
| 3 | Quiz (`/quiz/`) | Bài kiểm tra nhỏ 1 (Chương 1) | `...-quiz-1` | Tổng hợp tính đơn điệu, điểm tới hạn và cực trị địa phương |
| 4 | Bài tập (`/e/`) | Giá trị lớn nhất và giá trị nhỏ nhất của hàm số trên một đoạn | `extreme-value-theorem` | Định lý Weierstrass (EVT) và quy tắc tìm $\max_{[a;b]} f$, $\min_{[a;b]} f$ |
| 5 | Bài tập (`/e/`) | GTLN, GTNN của hàm số trên toàn tập xác định | `extreme-values-from-graphs` | Cực trị toàn cục trên $\mathbb{R}$ hoặc miền xác định tự nhiên; phát hiện hàm không bị chặn / tiệm cận |
| 6 | Quiz (`/quiz/`) | Bài kiểm tra nhỏ 2 (Chương 1) | `...-quiz-2` | Tổng hợp GTLN, GTNN trên đoạn $[a;b]$ và trên toàn tập xác định |
| 7 | Unit Test (`/test/`) | Bài kiểm tra lớn Chương 1 (Tinh thông) | `...-unit-test` | Toàn bộ Chương 1: khoảng đồng biến/nghịch biến, điểm tới hạn, cực trị, GTLN/GTNN, tiệm cận |

---

### Bài 1. Tìm các điểm mà tại đó đạo hàm bằng 0 hoặc không xác định (`find-critical-points`)

#### 1. Định nghĩa toán học chuẩn
Cho hàm số $y = f(x)$ có tập xác định $D$. Số thực $c$ được gọi là **điểm tới hạn** (hay điểm mà tại đó đạo hàm bằng $0$ hoặc không xác định) của hàm số $f$ nếu thỏa mãn **đồng thời hai điều kiện**:
1. **$c \in D$** (hàm số $f$ **phải xác định** tại $x = c$ — đây là điều kiện tiên quyết!).
2. **$f'(c) = 0$** hoặc **$f'(c)$ không tồn tại** (điểm nhọn, điểm gãy, tiếp tuyến thẳng đứng).

> **Lưu ý đặc biệt quan trọng (Bẫy tiệm cận đứng):**
> Nếu $f(x) = \dfrac{x^2}{x - 1}$ thì $f'(x) = \dfrac{x^2 - 2x}{(x - 1)^2}$ không xác định tại $x = 1$. Tuy nhiên $x = 1 \notin D = \mathbb{R} \setminus \{1\}$, nên **$x = 1$ KHÔNG phải điểm tới hạn**! Chỉ $x = 0$ và $x = 2$ là các điểm cần chọn.

#### 2. Quy trình giải từng bước
- **Bước 1 (Tìm tập xác định $D$):** Kiểm tra mẫu thức $\neq 0$, biểu thức dưới căn bậc chẵn $\ge 0$, biểu thức trong $\ln(\cdot) > 0$, hoặc miền cho trước (ví dụ $0 < x < 2\pi$ hay $[a;b]$). Lưu ý: trên khoảng mở $(a;b)$ không lấy đầu mút; tại đầu mút của đoạn $[a;b]$, Khan Academy chỉ xét các điểm nội bộ trừ khi đạo hàm thực sự bằng $0$.
- **Bước 2 (Tính đạo hàm $f'(x)$):** Dùng các quy tắc đạo hàm cơ bản:
  - $(x^\alpha)' = \alpha x^{\alpha - 1}$ (với căn bậc lẻ $\sqrt[3]{x^k} = x^{k/3}$, chú ý khi số mũ sau đạo hàm âm thì $x=0$ làm mẫu bằng $0$ nhưng $f(0)$ vẫn xác định!).
  - $\left(\dfrac{u}{v}\right)' = \dfrac{u'v - uv'}{v^2}$, $(uv)' = u'v + uv'$.
  - $(\sin x)' = \cos x$, $(\cos x)' = -\sin x$, $(e^{kx})' = k e^{kx}$, $(\ln x)' = \dfrac{1}{x}$.
- **Bước 3 (Giải $f'(x) = 0$ và tìm điểm làm $f'(x)$ không xác định):**
  - Giải tử số của $f'(x)$ bằng $0$.
  - Giải mẫu số của $f'(x)$ bằng $0$ (như $x^{-1/3} = \dfrac{1}{\sqrt[3]{x}}$ tại $x=0$) hoặc biểu thức trong trị tuyệt đối $|u(x)| = 0$.
- **Bước 4 (Đối chiếu với $D$):** Loại bỏ mọi giá trị không thuộc $D$. Nếu đề hỏi *"có bao nhiêu điểm..."*, đếm số lượng nghiệm hợp lệ thay vì chọn giá trị hoành độ.

#### 3. Các dạng bài & Ví dụ minh họa thực tế

- **Ví dụ 1.1 (Đa thức — Chọn nhiều đáp án):**
  Cho $f(x) = x^3 - 6x^2 + 9x + 2$. Tìm các giá trị $x$ mà $f'(x) = 0$ hoặc không xác định.
  - **Giải:** $D = \mathbb{R}$. Ta có $f'(x) = 3x^2 - 12x + 9 = 3(x - 1)(x - 3)$.
  - $f'(x) = 0 \Leftrightarrow x = 1$ hoặc $x = 3$ (cả hai thuộc $\mathbb{R}$). **Đáp án:** $x = 1$ và $x = 3$.

- **Ví dụ 1.2 (Hàm phân thức — Loại nghiệm mẫu không thuộc TXĐ):**
  Cho $f(x) = \dfrac{x^2}{x - 1}$.
  - **Giải:** $D = \mathbb{R} \setminus \{1\}$. Đạo hàm:
    $$f'(x) = \frac{2x(x - 1) - x^2 \cdot 1}{(x - 1)^2} = \frac{x^2 - 2x}{(x - 1)^2} = \frac{x(x - 2)}{(x - 1)^2}$$
  - $f'(x) = 0 \Leftrightarrow x = 0$ hoặc $x = 2$ (đều thuộc $D$).
  - Tại $x = 1$, $f'(x)$ không xác định nhưng $1 \notin D$ nên **loại $x = 1$**. **Đáp án:** $x = 0$ và $x = 2$.

- **Ví dụ 1.3 (Điểm nhọn & Tiếp tuyến thẳng đứng — Lũy thừa số mũ hữu tỉ):**
  Cho $h(x) = x - 3\sqrt[3]{x}$.
  - **Giải:** $D = \mathbb{R}$ (vì căn bậc ba xác định với mọi $x \in \mathbb{R}$).
  - Với $x \neq 0$: $h'(x) = 1 - 3 \cdot \dfrac{1}{3} x^{-2/3} = 1 - \dfrac{1}{\sqrt[3]{x^2}}$.
  - $h'(x) = 0 \Leftrightarrow \sqrt[3]{x^2} = 1 \Leftrightarrow x^2 = 1 \Leftrightarrow x = -1$ hoặc $x = 1$.
  - Tại $x = 0 \in D$: $\lim_{x \to 0} h'(x) = -\infty$, đạo hàm $h'(0)$ không xác định (đồ thị có tiếp tuyến thẳng đứng).
  - **Đáp án:** $x = -1$, $x = 0$, $x = 1$.

- **Ví dụ 1.4 (Hàm lượng giác trên khoảng/đoạn):**
  Cho $f(x) = \sin x + \cos x$ với $0 < x < 2\pi$.
  - **Giải:** $f'(x) = \cos x - \sin x = 0 \Leftrightarrow \tan x = 1 \Leftrightarrow x = \dfrac{\pi}{4} + k\pi$.
  - Vì $x \in (0; 2\pi)$ nên nhận $x = \dfrac{\pi}{4}$ và $x = \dfrac{5\pi}{4}$.

---

### Bài 2. Điểm cực đại & điểm cực tiểu (`critical-numbers`)

#### 1. Định lý dấu hiệu nhận biết cực trị
Giả sử $f$ liên tục trên khoảng $(a;b)$ chứa $c$ và có đạo hàm trên $(a;c) \cup (c;b)$:
- **Dấu hiệu 1 (Bảng xét dấu đạo hàm bậc nhất — tổng quát cho cả điểm nhọn):**
  - Nếu $f'(x)$ đổi dấu từ **dương $(+)$ sang âm $(-)$** khi $x$ đi qua $c$ $\Rightarrow$ $f$ đạt **cực đại** tại $x = c$.
  - Nếu $f'(x)$ đổi dấu từ **âm $(-)$ sang dương $(+)$** khi $x$ đi qua $c$ $\Rightarrow$ $f$ đạt **cực tiểu** tại $x = c$.
  - Nếu $f'(x)$ **không đổi dấu** khi đi qua $c$ (ví dụ nghiệm bội chẵn như $f'(x) = 4x^2(x-3)$ tại $x=0$) $\Rightarrow$ $x = c$ **không phải** điểm cực trị!
- **Dấu hiệu 2 (Đạo hàm cấp hai — khi $f'(c) = 0$):**
  - $f'(c) = 0$ và $f''(c) < 0 \Rightarrow x = c$ là điểm **cực đại**.
  - $f'(c) = 0$ và $f''(c) > 0 \Rightarrow x = c$ là điểm **cực tiểu**.

> **Phân biệt thuật ngữ tiếng Việt trên Khan Academy:**
> - *"Hàm số đạt cực đại/cực tiểu **tại giá trị nào của $x$**"* (Điểm cực trị của hàm số) $\rightarrow$ trả lời hoành độ **$x = c$**.
> - *"Giá trị cực đại / Giá trị cực tiểu của hàm số là bao nhiêu"* $\rightarrow$ trả lời tung độ **$y_{\text{CĐ/CT}} = f(c)$**.

#### 2. Ví dụ minh họa thực tế

- **Ví dụ 2.1 (Tích đa thức có nghiệm bội):**
  Cho $f(x) = (x - 2)(x - 3)^2$. Tìm điểm cực đại và điểm cực tiểu.
  - **Giải:**
    $$f'(x) = 1 \cdot (x - 3)^2 + (x - 2) \cdot 2(x - 3) = (x - 3)\big[(x - 3) + 2(x - 2)\big] = (x - 3)(3x - 7)$$
  - $f'(x) = 0 \Leftrightarrow x = \dfrac{7}{3}$ hoặc $x = 3$.
  - Xét dấu $f'(x)$: trên $\left(-\infty; \dfrac{7}{3}\right)$ mang dấu $(+)$; trên $\left(\dfrac{7}{3}; 3\right)$ mang dấu $(-)$; trên $(3; +\infty)$ mang dấu $(+)$.
  - Kết luận: Đạt **cực đại** tại $x = \dfrac{7}{3}$; đạt **cực tiểu** tại $x = 3$.

- **Ví dụ 2.2 (Nghiệm bội chẵn không là cực trị — Ô nhập số):**
  Cho $g(x) = x^4 - 4x^3$. Hàm số đạt cực tiểu tại $x = ?$
  - **Giải:** $g'(x) = 4x^3 - 12x^2 = 4x^2(x - 3) = 0 \Leftrightarrow x = 0$ (kép) hoặc $x = 3$ (đơn).
  - Qua $x = 0$, $x^2 \ge 0$ nên $g'(x)$ giữ nguyên dấu âm $(-)$ $\rightarrow$ $x = 0$ không là cực trị.
  - Qua $x = 3$, $g'(x)$ đổi dấu từ $(-)$ sang $(+)$ $\rightarrow$ đạt **cực tiểu** tại **$x = 3$**.

- **Ví dụ 2.3 (Hàm chứa $e^x$ và hàm có điểm nhọn):**
  - Với $f(x) = x e^x$: $f'(x) = (x + 1)e^x$. Vì $e^x > 0, \forall x$, dấu của $f'(x)$ cùng dấu với $x + 1$. Do đó $f$ đạt **cực tiểu** tại $x = -1$ và **không có cực đại**.
  - Với $f(x) = (x - 1)^{2/3} + 2$: $f'(x) = \dfrac{2}{3\sqrt[3]{x - 1}}$ không xác định tại $x = 1 \in \mathbb{R}$, đổi dấu từ $(-)$ (khi $x < 1$) sang $(+)$ (khi $x > 1$) $\rightarrow$ đạt **cực tiểu** tại $x = 1$.

---

### Bài 3. Giá trị lớn nhất và giá trị nhỏ nhất trên một đoạn (`extreme-value-theorem`)

#### 1. Định lý giá trị lớn nhất – nhỏ nhất (Extreme Value Theorem)
Nếu hàm số $y = f(x)$ **liên tục trên đoạn đóng $[a; b]$** thì chắc chắn tồn tại cả $\max_{[a;b]} f(x)$ và $\min_{[a;b]} f(x)$.
- Nếu hàm số bị gián đoạn tại một điểm thuộc $[-1; 1]$ (chẳng hạn $\dfrac{1}{x}$ gián đoạn tại $0$, $\dfrac{1}{x+1}$ gián đoạn tại $-1$, $\dfrac{1}{4x^2-1}$ gián đoạn tại $\pm \dfrac{1}{2}$), định lý **không áp dụng được**. Chỉ hàm có mẫu khác $0$ trên toàn đoạn (như $g(x) = \dfrac{1}{x-2}$ trên $[-1; 1]$) mới chắc chắn có cả GTLN và GTNN.

#### 2. Quy tắc tìm GTLN & GTNN trên đoạn $[a; b]$ (không cần lập bảng biến thiên)
1. Kiểm tra tính liên tục của $f$ trên $[a; b]$.
2. Tìm tất cả các điểm tới hạn $c_1, c_2, \dots, c_k \in (a; b)$ (cả điểm làm $f'(c) = 0$ **lẫn** điểm làm $f'(c)$ không xác định như điểm nhọn $x^{2/3}$ tại $x=0$).
3. Tính các giá trị: $f(a), \; f(c_1), \dots, f(c_k), \; f(b)$.
4. Số lớn nhất trong các giá trị trên là $\max_{[a;b]} f(x)$; số nhỏ nhất là $\min_{[a;b]} f(x)$.

#### 3. Ví dụ minh họa thực tế

- **Ví dụ 3.1 (Đa thức trên đoạn):**
  Tìm GTLN và GTNN của $f(x) = x^3 - 3x + 1$ trên đoạn $[0; 2]$.
  - **Giải:** $f'(x) = 3x^2 - 3 = 0 \Leftrightarrow x = \pm 1$. Trên $(0; 2)$ chỉ nhận $x = 1$.
  - Tính giá trị: $f(0) = 1$, $f(1) = -1$, $f(2) = 8 - 6 + 1 = 3$.
  - Vậy $\max_{[0;2]} f(x) = 3$ (tại $x = 2$) và $\min_{[0;2]} f(x) = -1$ (tại $x = 1$).

- **Ví dụ 3.2 (Hàm lượng giác trên đoạn):**
  Tìm GTLN và GTNN của $f(x) = x + 2\cos x$ trên $[0; \pi]$.
  - **Giải:** $f'(x) = 1 - 2\sin x = 0 \Leftrightarrow \sin x = \dfrac{1}{2} \Rightarrow x = \dfrac{\pi}{6}$ hoặc $x = \dfrac{5\pi}{6}$ (đều thuộc $(0; \pi)$).
  - So sánh:
    - $f(0) = 2$
    - $f\left(\dfrac{\pi}{6}\right) = \dfrac{\pi}{6} + \sqrt{3} \approx 2{,}256$
    - $f\left(\dfrac{5\pi}{6}\right) = \dfrac{5\pi}{6} - \sqrt{3} \approx 0{,}886$
    - $f(\pi) = \pi - 2 \approx 1{,}142$
  - Vậy $\max_{[0;\pi]} f = \dfrac{\pi}{6} + \sqrt{3}$ và $\min_{[0;\pi]} f = \dfrac{5\pi}{6} - \sqrt{3}$.

---

### Bài 4. GTLN, GTNN của hàm số trên toàn tập xác định (`extreme-values-from-graphs`)

#### 1. Phương pháp khảo sát trên miền mở hoặc toàn bộ tập xác định $D$
Khi tìm GTLN/GTNN trên toàn tập xác định $D$ (chẳng hạn $\mathbb{R}$ hoặc miền căn thức), ngoài việc tính giá trị tại các điểm tới hạn và đầu mút hữu hạn của $D$, **bắt buộc phải xét giới hạn tại vô cực và tại các điểm biên mở**:
1. **Hàm tiến ra $+\infty$ hoặc $-\infty$:**
   - Nếu $\sup_D f = +\infty$ $\Rightarrow$ **Không có giá trị lớn nhất**.
   - Nếu $\inf_D f = -\infty$ $\Rightarrow$ **Không có giá trị nhỏ nhất**.
2. **Bẫy tiệm cận ngang (rất dễ nhầm!):**
   - Xét $f(x) = \dfrac{1}{x^2 + 1}$ trên $\mathbb{R}$: ta có $f(x) > 0, \forall x$ và $\lim_{x \to \pm\infty} f(x) = 0$. Dù $\inf_{\mathbb{R}} f(x) = 0$, nhưng **không tồn tại $x_0 \in \mathbb{R}$ nào để $f(x_0) = 0$**! Vì vậy hàm số đạt GTLN bằng $1$ (tại $x=0$) và **KHÔNG có giá trị nhỏ nhất**.
3. **Miền xác định tự nhiên bị chặn bởi căn bậc chẵn:**
   - Xét $f(x) = \sqrt{4 - x^2}$: Tập xác định tự nhiên là $D = [-2; 2]$. Đầu mút $x = \pm 2$ thuộc $D$ và cho $f(\pm 2) = 0$, nên $\min_D f = 0$ và $\max_D f = f(0) = 2$.

#### 2. Ví dụ minh họa thực tế
- **Ví dụ 4.1:** Cho $f(x) = x e^{-2x}$ trên $\mathbb{R}$.
  - $f'(x) = e^{-2x}(1 - 2x) = 0 \Leftrightarrow x = \dfrac{1}{2}$ với $f\left(\dfrac{1}{2}\right) = \dfrac{1}{2e}$.
  - Khi $x \to +\infty$, $f(x) \to 0^+ < \dfrac{1}{2e}$. Khi $x \to -\infty$, $x < 0$ và $e^{-2x} \to +\infty$ nên $f(x) \to -\infty$.
  - Kết luận: $\max_{\mathbb{R}} f(x) = \dfrac{1}{2e}$; hàm số **không có giá trị nhỏ nhất**.

---

### Tổng hợp Bài kiểm tra nhỏ 1, 2 & Bài kiểm tra lớn Chương 1

Ngoài 4 dạng bài tập trên, các bài Quiz & Unit Test Chương 1 còn kiểm tra trực tiếp **tính đơn điệu** và **đọc thông tin từ biểu thức đạo hàm $f'(x)$ đã phân tích nhân tử**:
1. **Tìm khoảng đồng biến / nghịch biến:**
   - $f'(x) > 0, \forall x \in (a;b)$ (chỉ bằng $0$ tại hữu hạn điểm) $\Rightarrow f$ **đồng biến** trên $(a;b)$.
   - $f'(x) < 0, \forall x \in (a;b)$ $\Rightarrow f$ **nghịch biến** trên $(a;b)$.
   - *Ví dụ:* Cho $f'(x) = (x - 1)(x + 2)^2$. Vì $(x + 2)^2 \ge 0, \forall x$, nên $f'(x) > 0 \Leftrightarrow x > 1$. Vậy $f$ đồng biến trên $(1; +\infty)$ và nghịch biến trên $(-\infty; 1)$.
2. **Đếm số điểm cực trị khi biết $f'(x) = (x - a_1)^{m_1}(x - a_2)^{m_2}\cdots$:**
   - Chỉ các nghiệm có **số mũ lẻ** ($m_i$ lẻ) mới làm $f'(x)$ đổi dấu!
   - *Ví dụ:* $f'(x) = x(x - 2)^2(x + 3)$ đổi dấu qua $x = 0$ (mũ $1$) và $x = -3$ (mũ $1$), không đổi dấu qua $x = 2$ (mũ $2$ chẵn) $\Rightarrow$ hàm số có đúng **$2$ điểm cực trị**.

---

## PHẦN II. CHƯƠNG 4 — XÁC SUẤT CÓ ĐIỀU KIỆN

### Tổng quan cấu trúc Chương 4 trên Khan Academy Việt Nam

| STT | Loại | Tên mục học tập | Slug định danh | Trọng tâm kiến thức |
|:---:|:---:|---|---|---|
| 1 | Bài tập (`/e/`) | Giải thích ý nghĩa xác suất của biến cố hợp | `interpret-probabilities-compound-events` | Đọc – dịch hai chiều giữa kí hiệu $P(A \cap B)$, $P(A \cup B)$, $P(A^C)$, $P(A \mid B)$ và ngôn ngữ tự nhiên |
| 2 | Bài tập (`/e/`) | Biến cố phụ thuộc và biến cố độc lập | `identifying-dependent-and-independent-events` | Kiểm tra $P(A \mid B) = P(A)$ hoặc $P(A \cap B) = P(A)P(B)$ (bộ bài 52 lá, xúc xắc, đồng xu, bảng 2 chiều, số liệu trực tiếp) |
| 3 | Bài tập (`/e/`) | Áp dụng dạng tổng quát của quy tắc nhân xác suất | `probability-general-multiplication` | $P(A \cap B) = P(A) \cdot P(B \mid A)$, quy tắc nhân nhiều giai đoạn và làm tròn thập phân |
| 4 | Bài tập (`/e/`) | Xác suất có điều kiện (Rút mẫu liên tiếp) | `dependent_probability` | Rút bi/bóng/tất có hoàn lại vs không hoàn lại (theo thứ tự màu, cùng màu, khác màu, 3 lần rút) |
| 5 | Bài tập (`/e/`) | Tính xác suất có điều kiện | `calculating-conditional-probability` | Tính $P(A \mid B) = \dfrac{n(A \cap B)}{n(B)} = \dfrac{P(A \cap B)}{P(B)}$ từ bảng hai chiều và bài toán có lời văn |
| 6 | Quiz (`/quiz/`) | Bài kiểm tra nhỏ 1 (Chương 4) | `...-quiz-1` | Tổng hợp 5 kỹ năng xác suất có điều kiện, tính độc lập và quy tắc nhân |
| 7 | Unit Test (`/test/`) | Bài kiểm tra lớn Chương 4 (Tinh thông) | `...-unit-test` | Toàn bộ Chương 4 + Sơ đồ hình cây, Công thức xác suất toàn phần và Công thức Bayes |

---

### Bài 1. Giải thích ý nghĩa xác suất của biến cố hợp (`interpret-probabilities-compound-events`)

#### 1. Bảng quy tắc ánh xạ giữa Kí hiệu Toán học và Tiếng Việt

| Kí hiệu toán học | Tên gọi | Từ khóa nhận diện trong tiếng Việt |
|---|---|---|
| $A^C$ hoặc $\overline{A}$ | Biến cố đối của $A$ | Phủ định: **"không ..."** |
| $A \cap B$ (hoặc $AB$) | Biến cố giao | Xảy ra đồng thời: **"... và ..."** |
| $A \cup B$ | Biến cố hợp | Ít nhất một biến cố xảy ra: **"... hoặc ..."** |
| $P(A \mid B)$ hoặc $P(A \vert B)$ | Xác suất của $A$ với điều kiện $B$ | *"Xác suất **[mô tả $A$]**, **biết rằng** (hoặc **với điều kiện**) **[mô tả $B$]**"* |

> **Cảnh báo thứ tự trong $P(A \mid B)$:**
> Biến cố đứng **trước** dấu gạch đứng $\mid$ là biến cố **cần tính xác suất**; biến cố đứng **sau** dấu $\mid$ là **điều kiện đã biết** (đi sau cụm *"biết rằng"*, *"với điều kiện"*, *"nếu biết"*, hoặc nằm trong nhóm được chọn ban đầu). Tuyệt đối không nhầm $P(A \mid B)$ với $P(B \mid A)$ hay $P(A \cap B)$!

#### 2. Ví dụ minh họa thực tế
Cho $A$: *"học sinh chơi bóng đá"*, $B$: *"học sinh học lớp 12"*.
- $P(A \cap B)$: Xác suất học sinh được chọn **chơi bóng đá và học lớp 12**.
- $P(A \cup B)$: Xác suất học sinh được chọn **chơi bóng đá hoặc học lớp 12**.
- $P(A^C \cap B^C)$: Xác suất học sinh được chọn **không chơi bóng đá và không học lớp 12**.
- $P(\overline{A} \mid B)$: Xác suất học sinh được chọn **không chơi bóng đá, biết rằng học sinh đó học lớp 12**.
- $P(B \mid A^C)$: Xác suất học sinh được chọn **học lớp 12, biết rằng học sinh đó không chơi bóng đá**.

---

### Bài 2. Biến cố phụ thuộc và biến cố độc lập (`identifying-dependent-and-independent-events`)

#### 1. Ba điều kiện tương đương để kiểm tra tính độc lập
Hai biến cố $A$ và $B$ (với $P(A) > 0, P(B) > 0$) là **độc lập** khi và chỉ khi **một trong ba** đẳng thức sau đúng:
$$P(A \mid B) = P(A) \quad \Longleftrightarrow \quad P(B \mid A) = P(B) \quad \Longleftrightarrow \quad P(A \cap B) = P(A) \cdot P(B)$$
Nếu đẳng thức không xảy ra thì $A$ và $B$ là hai biến cố **phụ thuộc** (không độc lập).

#### 2. Kiến thức nền cho bài tập 5 phần (4 ô nhập + 1 câu chọn Độc lập/Phụ thuộc)
1. **Bộ bài tiêu chuẩn $52$ lá:**
   - $4$ chất: **cơ ($\heartsuit$), rô ($\diamondsuit$)** (màu **đỏ** — mỗi chất $13$ lá, tổng $26$ lá đỏ); **chuồn/nhép ($\clubsuit$), bích ($\spadesuit$)** (màu **đen** — mỗi chất $13$ lá, tổng $26$ lá đen).
   - $13$ hạng bài: $\text{A (Át)}, 2, 3, 4, 5, 6, 7, 8, 9, 10, \text{J}, \text{Q}, \text{K}$ (mỗi hạng có $4$ lá).
   - **Lá hình người (J, Q, K):** mỗi chất có $3$ lá $\Rightarrow$ cả bộ có $3 \times 4 = 12$ lá, tức $P(\text{hình người}) = \dfrac{12}{52} = \dfrac{3}{13}$.
2. **Xúc xắc $6$ mặt cân đối:** $\Omega = \{1, 2, 3, 4, 5, 6\}$, $|\Omega| = 6$.
   - Số chẵn: $\{2, 4, 6\}$; số lẻ: $\{1, 3, 5\}$; số nguyên tố: $\{2, 3, 5\}$.
3. **Tung hai đồng xu cân đối:** $\Omega = \{\text{NN}, \text{NS}, \text{SN}, \text{SS}\}$, $|\Omega| = 4$.

#### 3. Ví dụ minh họa thực tế

- **Ví dụ 2.1 (Bài 5 phần — Bộ bài 52 lá):**
  Rút $1$ lá từ bộ $52$ lá. $A$: rút được lá cơ; $B$: rút được lá hình người (J, Q, K).
  - $P(A) = \dfrac{13}{52} = \dfrac{1}{4}$; $\quad P(B) = \dfrac{12}{52} = \dfrac{3}{13}$.
  - $A \cap B$ gồm $3$ lá (J cơ, Q cơ, K cơ) $\Rightarrow P(A \cap B) = \dfrac{3}{52}$.
  - $P(A \mid B) = \dfrac{3}{12} = \dfrac{1}{4} = P(A) \Rightarrow$ **$A$ và $B$ độc lập**.

- **Ví dụ 2.2 (Kiểm tra độc lập từ bảng hai chiều):**
  Khảo sát $80$ thành viên CLB: Nam ($30$ thích bóng đá, $20$ không thích — tổng $50$); Nữ ($18$ thích bóng đá, $12$ không thích — tổng $30$); Tổng thích bóng đá: $48$.
  - $P(\text{thích bóng đá}) = \dfrac{48}{80} = \dfrac{3}{5} = 0{,}6$.
  - $P(\text{thích bóng đá} \mid \text{nam}) = \dfrac{30}{50} = \dfrac{3}{5} = 0{,}6$.
  - Vì hai xác suất bằng nhau nên hai biến cố **độc lập**.

---

### Bài 3. Áp dụng dạng tổng quát của quy tắc nhân xác suất (`probability-general-multiplication`)

#### 1. Công thức nhân xác suất tổng quát
- Cho 2 biến cố:
  $$P(A \cap B) = P(A) \cdot P(B \mid A) = P(B) \cdot P(A \mid B)$$
- Cho 3 biến cố liên tiếp (sơ đồ cây nhiều tầng):
  $$P(A \cap B \cap C) = P(A) \cdot P(B \mid A) \cdot P(C \mid A \cap B)$$

#### 2. Quy tắc làm tròn trên Khan Academy Việt Nam
- *"Làm tròn đến hàng phần mười"* / *"chữ số thập phân thứ nhất"*: $1$ chữ số sau dấu phẩy.
- *"Làm tròn đến hàng phần trăm"* / *"chữ số thập phân thứ hai"*: $2$ chữ số sau dấu phẩy (chú ý quy tắc làm tròn nửa lên: $0{,}70 \times 0{,}35 = 0{,}245 \approx 0{,}25$).
- *"Làm tròn đến hàng phần nghìn"* / *"chữ số thập phân thứ ba"*: $3$ chữ số sau dấu phẩy.
- Nếu đề **không** yêu cầu làm tròn, ưu tiên nhập phân số tối giản (ví dụ `1/221`, `3/10`) hoặc số thập phân chính xác (`0.15`).

#### 3. Ví dụ minh họa thực tế
- **Ví dụ 3.1:** $70\%$ khách hàng là thành viên; trong số các thành viên, $35\%$ dùng phiếu giảm giá.
  - $P(\text{thành viên} \cap \text{dùng phiếu}) = 0{,}70 \times 0{,}35 = 0{,}245 \approx \mathbf{0{,}25}$ (hàng phần trăm).
- **Ví dụ 3.2:** Rút lần lượt $2$ lá bài không hoàn lại từ bộ $52$ lá. Xác suất cả hai lá đều là Át:
  - $P(\text{Át}_1 \cap \text{Át}_2) = \dfrac{4}{52} \cdot \dfrac{3}{51} = \dfrac{12}{2652} = \mathbf{\dfrac{1}{221}}$.

---

### Bài 4. Xác suất có điều kiện — Bài toán rút mẫu liên tiếp (`dependent_probability`)

Giả sử hộp có tổng cộng $N = n_1 + n_2 + \dots + n_k$ phần tử thuộc các màu $1, 2, \dots, k$.

| Yêu cầu bài toán | Rút **không hoàn lại** (không đặt lại) | Rút **có hoàn lại** (đặt lại vào túi) |
|---|---|---|
| Lần 1 màu $i$, lần 2 màu $j$ ($i \neq j$) | $\dfrac{n_i}{N} \cdot \dfrac{n_j}{N - 1}$ | $\dfrac{n_i}{N} \cdot \dfrac{n_j}{N}$ |
| Cả 2 lần cùng một màu $i$ cụ thể | $\dfrac{n_i}{N} \cdot \dfrac{n_i - 1}{N - 1}$ | $\left(\dfrac{n_i}{N}\right)^2$ |
| Hai lần rút được **cùng màu** (bất kỳ) | $\sum_{i=1}^{k} \dfrac{n_i(n_i - 1)}{N(N - 1)}$ | $\sum_{i=1}^{k} \left(\dfrac{n_i}{N}\right)^2$ |
| Hai lần rút được **khác màu** (2 màu) | $2 \cdot \dfrac{n_1 \cdot n_2}{N(N - 1)}$ (hoặc $1 - P(\text{cùng màu})$) | $1 - \sum_{i=1}^{k}\left(\dfrac{n_i}{N}\right)^2$ |
| Cả 3 lần cùng màu $i$ | $\dfrac{n_i(n_i - 1)(n_i - 2)}{N(N - 1)(N - 2)}$ | $\left(\dfrac{n_i}{N}\right)^3$ |

#### Ví dụ minh họa thực tế
- **Ví dụ 4.1 (Hai viên khác màu):** Túi có $3$ bi đỏ và $5$ bi xanh ($N = 8$). Lấy không hoàn lại $2$ viên. Xác suất hai viên khác màu (Đỏ–Xanh hoặc Xanh–Đỏ):
  $$P = \frac{3}{8}\cdot\frac{5}{7} + \frac{5}{8}\cdot\frac{3}{7} = \frac{30}{56} = \mathbf{\frac{15}{28}}$$
- **Ví dụ 4.2 (Hai chiếc tất cùng màu):** Ngăn kéo có $6$ tất đen và $4$ tất trắng ($N = 10$). Lấy không hoàn lại $2$ chiếc:
  $$P(\text{cùng màu}) = \frac{6 \cdot 5 + 4 \cdot 3}{10 \cdot 9} = \frac{42}{90} = \mathbf{\frac{7}{15}}$$

---

### Bài 5. Tính xác suất có điều kiện (`calculating-conditional-probability`)

#### 1. Hai công thức cốt lõi
1. **Từ bảng dữ liệu hai chiều (bảng tần số):**
   $$P(A \mid B) = \frac{n(A \cap B)}{n(B)} = \frac{\text{Số phần tử ở ô giao của hàng/cột } A \text{ và } B}{\text{Tổng số phần tử của hàng (hoặc cột) điều kiện } B}$$
   *(Nếu bảng chưa cho sẵn cột/hàng "Tổng", ta tự cộng các ô trên đúng hàng/cột của biến cố điều kiện $B$!)*
2. **Từ dữ kiện xác suất trong bài toán có lời văn:**
   $$P(A \mid B) = \frac{P(A \cap B)}{P(B)}$$
   *(Chú ý khi đề cho đủ cả $3$ số $P(A)$, $P(B)$ và $P(A \cap B)$: mẫu số **luôn luôn** là xác suất của biến cố đứng sau cụm "biết rằng / với điều kiện", tuyệt đối không lấy nhầm biến cố còn lại!)*

#### 2. Ví dụ minh họa thực tế
- **Ví dụ 5.1 (Bảng $2 \times 2$ không có hàng tổng):**
  Lớp có Nam ($12$ nuôi thú cưng, $18$ không nuôi) và Nữ ($20$ nuôi thú cưng, $10$ không nuôi).
  - Tính $P(\text{có nuôi thú cưng} \mid \text{nữ})$: Tổng số nữ $= 20 + 10 = 30$ $\Rightarrow P = \dfrac{20}{30} = \dfrac{2}{3}$.
  - Tính $P(\text{nữ} \mid \text{có nuôi thú cưng})$: Tổng số học sinh nuôi thú cưng $= 12 + 20 = 32$ $\Rightarrow P = \dfrac{20}{32} = \dfrac{5}{8}$.
- **Ví dụ 5.2 (Bài toán 3 tỉ lệ phần trăm):**
  $40\%$ sinh viên học tiếng Pháp, $30\%$ học tiếng Đức, $10\%$ học cả hai. Biết sinh viên đó học tiếng Đức, xác suất học tiếng Pháp là:
  $$P(\text{Pháp} \mid \text{Đức}) = \frac{P(\text{Pháp} \cap \text{Đức})}{P(\text{Đức})} = \frac{10\%}{30\%} = \frac{1}{3} \approx \mathbf{0{,}33}$$

---

### Bài kiểm tra lớn Chương 4: Công thức xác suất toàn phần & Công thức Bayes

Trong Bài kiểm tra lớn Chương 4 (thuộc chủ đề *Công thức xác suất toàn phần và công thức Bayes*), các bài toán phân nhánh hai giai đoạn (dây chuyền sản xuất, xét nghiệm y học, hộp bi loại I / loại II) được giải bằng hệ công thức sau:

1. **Công thức xác suất toàn phần** (với hệ đầy đủ $\{A_1, A_2\}$, trong trường hợp đặc biệt $A_2 = \overline{A_1}$):
   $$P(B) = P(A_1) \cdot P(B \mid A_1) + P(A_2) \cdot P(B \mid A_2)$$
2. **Công thức Bayes** (tính xác suất nguyên nhân $A_k$ khi đã quan sát thấy kết quả $B$):
   $$P(A_k \mid B) = \frac{P(A_k) \cdot P(B \mid A_k)}{P(B)} = \frac{P(A_k) \cdot P(B \mid A_k)}{P(A_1)P(B \mid A_1) + P(A_2)P(B \mid A_2)}$$

#### Ví dụ minh họa thực tế
- **Ví dụ 6.1 (Hai dây chuyền sản xuất):**
  Dây chuyền I chiếm $60\%$ sản lượng với tỉ lệ phế phẩm $2\%$; dây chuyền II chiếm $40\%$ sản lượng với tỉ lệ phế phẩm $5\%$.
  - Xác suất chọn ngẫu nhiên gặp phế phẩm (Xác suất toàn phần):
    $$P(\text{phế phẩm}) = 0{,}6 \times 0{,}02 + 0{,}4 \times 0{,}05 = 0{,}012 + 0{,}020 = \mathbf{0{,}032}$$
  - Biết sản phẩm là phế phẩm, xác suất do dây chuyền II sản xuất (Bayes):
    $$P(\text{II} \mid \text{phế phẩm}) = \frac{0{,}4 \times 0{,}05}{0{,}032} = \frac{0{,}020}{0{,}032} = \frac{5}{8} = \mathbf{0{,}625}$$

- **Ví dụ 6.2 (Xét nghiệm y học — Dương tính thật & Dương tính giả):**
  Tỉ lệ mắc bệnh $P(D) = 1\% = 0{,}01 \Rightarrow P(\overline{D}) = 0{,}99$. Độ nhạy $P(+ \mid D) = 95\% = 0{,}95$; dương tính giả $P(+ \mid \overline{D}) = 5\% = 0{,}05$.
  - $P(+) = 0{,}01 \times 0{,}95 + 0{,}99 \times 0{,}05 = 0{,}0095 + 0{,}0495 = 0{,}059$.
  - Xác suất thực sự mắc bệnh khi kết quả dương tính:
    $$P(D \mid +) = \frac{0{,}0095}{0{,}059} = \frac{19}{118} \approx \mathbf{0{,}16} \text{ (làm tròn hàng phần trăm)}$$
