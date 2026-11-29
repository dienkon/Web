# CHƯƠNG 3: NGUYÊN HÀM VÀ TÍCH PHÂN (TOÁN LỚP 12 - KHAN ACADEMY VIỆT NAM)

Tài liệu hướng dẫn phương pháp giải toán chi tiết, công thức trọng tâm và ví dụ minh họa từng bước cho toàn bộ **16 bài luyện tập**, **2 bài kiểm tra nhỏ (Quiz 1 & Quiz 2)** và **1 bài kiểm tra lớn cuối chương (Unit Test)** thuộc **Chương 3: Nguyên hàm và Tích phân** trên Khan Academy Việt Nam (chương trình Toán 12 – Kết nối tri thức với cuộc sống).

---

## Tổng quan cấu trúc Chương 3

Chương 3 gồm **19 mục đánh giá Tinh thông (Mastery)** chia làm 3 chủ đề lớn:

| Chủ đề | Mục đánh giá | Slug trên Khan Academy | Nội dung trọng tâm |
| :--- | :--- | :--- | :--- |
| **I. Nguyên hàm** | Bài tập 1 | `intro-to-integration` | Quy tắc lũy thừa với số mũ nguyên dương, hằng số |
| | Bài tập 2 | `basic-integration` | Nguyên hàm lũy thừa với số mũ âm, phân số, căn thức |
| | Bài tập 3 | `integrating-sin-cos` | Nguyên hàm của $\sin x$ và $\cos x$ |
| | Bài tập 4 | `integration` | Nguyên hàm tổng, hiệu, khai triển tích và chia đơn thức |
| | Bài tập 5 | `indefinite-integrals-of-e-x-1-x` | Nguyên hàm chứa $e^x$ và $\dfrac{1}{x}$ ($\ln\|x\|$) |
| | Bài tập 6 | `indefinite-integrals` | Tìm giá trị $f(x_1)$ hoặc hàm $f(x)$ khi biết $f'(x)$ và $f(x_0)$ |
| | **Quiz 1** | `...-quiz-1` | Kiểm tra nhỏ tổng hợp Bài tập 1 – 6 |
| **II. Tích phân & Tính chất** | Bài tập 7 | `evaluating-definite-integrals` | Tính tích phân xác định bằng công thức Newton–Leibniz & $\|ax+b\|$ |
| | Bài tập 8 | `integrating-piecewise-functions` | Tích phân hàm cho bởi nhiều biểu thức ($\text{cases}$) |
| | Bài tập 9 | `definite-integral-properties-2` | Tính chất cộng đoạn liền kề, đảo cận và tính tuyến tính |
| | **Quiz 2** | `...-quiz-2` | Kiểm tra nhỏ tổng hợp Bài tập 7 – 9 |
| **III. Ứng dụng hình học** | Bài tập 10 | `understanding-the-fundamental-theorem-of-calculus` | Tính tích phân bằng diện tích hình học có dấu trên đồ thị |
| | Bài tập 11 | `area-between-two-curves-given-end-points` | Diện tích giữa hai đường cong khi cho trước cận $a, b$ |
| | Bài tập 12 | `find-the-area-between-two-curves` | Diện tích giữa hai đường cong (tự giải phương trình giao điểm) |
| | Bài tập 13 | `area-between-curves-that-intersect-at-more-than-two-points` | Diện tích giữa hai đường cong cắt nhau tại từ 3 điểm trở lên |
| | Bài tập 14 | `volumes-of-solids-of-known-cross-section` | Thể tích vật thể có thiết diện hình vuông / chữ nhật (Phần 1) |
| | Bài tập 15 | `volumes-with-square-and-rectangle-cross-sections` | Thể tích vật thể có thiết diện hình vuông / chữ nhật (Phần 2) |
| | Bài tập 16 | `volumes-with-triangles-and-semicircles-cross-sections` | Thể tích vật thể có thiết diện tam giác đều, vuông cân, nửa hình tròn |
| | **Unit Test** | `...-unit-test` | Bài kiểm tra lớn tổng hợp toàn bộ 16 dạng bài Chương 3 |

---

## Bảng công thức nguyên hàm cơ bản cần nhớ

Với $C$ là hằng số tùy ý và $k \ne 0$:

1. **Hàm hằng:** $\displaystyle \int k\,dx = kx + C$ (đặc biệt $\displaystyle \int dx = x + C$).
2. **Hàm lũy thừa ($n \ne -1$):** $\displaystyle \int x^n\,dx = \frac{x^{n+1}}{n+1} + C$.
3. **Hàm nghịch đảo ($n = -1$):** $\displaystyle \int \frac{1}{x}\,dx = \ln|x| + C$.
4. **Hàm mũ cơ số $e$:** $\displaystyle \int e^x\,dx = e^x + C$; tổng quát $\displaystyle \int e^{kx}\,dx = \frac{1}{k}e^{kx} + C$.
5. **Hàm lượng giác $\sin, \cos$:**
   - $\displaystyle \int \sin x\,dx = -\cos x + C$, $\quad \displaystyle \int \sin(kx)\,dx = -\frac{1}{k}\cos(kx) + C$.
   - $\displaystyle \int \cos x\,dx = \sin x + C$, $\quad \displaystyle \int \cos(kx)\,dx = \frac{1}{k}\sin(kx) + C$.
6. **Tính chất tuyến tính:**
   $$\int \bigl[\alpha f(x) + \beta g(x)\bigr]\,dx = \alpha \int f(x)\,dx + \beta \int g(x)\,dx$$

> **Lưu ý khi nhập đáp án trên Khan Academy:**
> - Quan sát kỹ phía sau ô nhập liệu: nếu đề đã in sẵn `$+ C$` bên ngoài ô nhập thì **không** gõ thêm `+ C`; nếu bên ngoài chưa có `$+ C$` thì **bắt buộc** gõ `+ C` (chữ `C` viết hoa).
> - Khi đề yêu cầu **giá trị chính xác**, phải nhập phân số tối giản hoặc biểu thức chứa $\pi, \sqrt{3}, e, \ln$ (không làm tròn số thập phân). Chỉ nhập số thập phân khi đề ghi rõ *"Làm tròn đến chữ số thập phân thứ ba"*.

---

## PHẦN I: NGUYÊN HÀM (BÀI TẬP 1 – 6 & QUIZ 1)

### Bài 1. Quy tắc tính nguyên hàm của hàm số lũy thừa (`intro-to-integration`)

#### Phương pháp giải
- Chú ý **biến lấy nguyên hàm** ($dx, dt, du, \dots$) để trả lời đúng tên biến.
- Với đơn thức $a \cdot x^n$ ($n \in \mathbb{N}$): tăng số mũ thêm $1$ thành $n+1$, rồi chia hệ số $a$ cho $(n+1)$ và rút gọn phân số $\dfrac{a}{n+1}$.

#### Ví dụ minh họa
- **Ví dụ 1:** Tính $\displaystyle \int t^{12}\,dt$.
  - Số mũ mới: $12 + 1 = 13$.
  - Nguyên hàm: $\dfrac{1}{13}t^{13} + C$.
- **Ví dụ 2:** Tính $\displaystyle \int 8x^3\,dx$.
  - Áp dụng quy tắc: $8 \cdot \dfrac{x^{3+1}}{3+1} + C = \dfrac{8}{4}x^4 + C = 2x^4 + C$.

---

### Bài 2. Nguyên hàm lũy thừa: số mũ âm và số mũ hữu tỉ (`basic-integration`)

#### Phương pháp giải
Mọi căn thức và lũy thừa dưới mẫu đều phải đưa về dạng lũy thừa $x^\alpha$ ($\alpha \ne -1$) trước khi lấy nguyên hàm:
- **Quy tắc số mũ âm:** $\dfrac{1}{x^k} = x^{-k}$.
- **Quy tắc căn thức:** $\sqrt{x} = x^{\frac{1}{2}}$, $\quad \sqrt[q]{x^p} = x^{\frac{p}{q}}$, $\quad \dfrac{1}{\sqrt[q]{x^p}} = x^{-\frac{p}{q}}$.
- Cộng $1$ vào số mũ phân số: $\dfrac{p}{q} + 1 = \dfrac{p+q}{q}$. Khi chia cho $\dfrac{p+q}{q}$, ta **nhân nghịch đảo** với $\dfrac{q}{p+q}$:
  $$\int x^{\frac{p}{q}}\,dx = \frac{q}{p+q} x^{\frac{p+q}{q}} + C$$

#### Ví dụ minh họa
- **Ví dụ 1 (Số mũ phân số):** $\displaystyle \int x^{\frac{1}{4}}\,dx$.
  - Ta có $\dfrac{1}{4} + 1 = \dfrac{5}{4}$. Chia cho $\dfrac{5}{4}$ tương đương nhân $\dfrac{4}{5}$.
  - Kết quả: $\dfrac{4}{5}x^{\frac{5}{4}} + C$.
- **Ví dụ 2 (Số mũ âm):** $\displaystyle \int x^{-5}\,dx$.
  - Cẩn thận khi cộng $1$ vào số âm: $-5 + 1 = -4$ (không phải $-6$!).
  - Kết quả: $\dfrac{x^{-4}}{-4} + C = -\dfrac{1}{4x^4} + C$.
- **Ví dụ 3 (Căn thức ở tử và mẫu):** $\displaystyle \int \sqrt[4]{x^3}\,dx$ và $\displaystyle \int \frac{3}{\sqrt[3]{x^2}}\,dx$.
  - $\displaystyle \int \sqrt[4]{x^3}\,dx = \int x^{\frac{3}{4}}\,dx = \frac{4}{7}x^{\frac{7}{4}} + C$.
  - $\displaystyle \int \frac{3}{\sqrt[3]{x^2}}\,dx = \int 3x^{-\frac{2}{3}}\,dx = 3 \cdot \frac{x^{\frac{1}{3}}}{\frac{1}{3}} + C = 9x^{\frac{1}{3}} + C$ (hoặc $9\sqrt[3]{x} + C$).

---

### Bài 3. Tính nguyên hàm của hàm số $\sin$ & $\cos$ (`integrating-sin-cos`)

#### Phương pháp giải
- Ghi nhớ quy tắc dấu ngược với đạo hàm:
  - $(\sin x)' = \cos x \implies \displaystyle \int \cos x\,dx = \sin x + C$ (dấu dương).
  - $(\cos x)' = -\sin x \implies \displaystyle \int \sin x\,dx = -\cos x + C$ (đổi dấu!).
- Nếu biểu thức có dạng phân số như $\dfrac{\sin x}{3}$ hay $-\dfrac{3\cos x}{5}$, hãy tách hệ số hằng số ra phía trước: $\dfrac{1}{3}\sin x$ và $-\dfrac{3}{5}\cos x$.

#### Ví dụ minh họa
- **Ví dụ 1:** $\displaystyle \int (-4\sin x + 7\cos x)\,dx = -4(-\cos x) + 7\sin x + C = 4\cos x + 7\sin x + C$.
- **Ví dụ 2:** $\displaystyle \int \frac{\sin x}{3}\,dx = \frac{1}{3}\int \sin x\,dx = -\frac{1}{3}\cos x + C$.

---

### Bài 4. Tính nguyên hàm lũy thừa: tổng & tích với một số (`integration`)

#### Phương pháp giải
Nguyên hàm **không** có quy tắc tích hay thương trực tiếp ($\int (u\cdot v)\,dx \ne \int u\,dx \cdot \int v\,dx$). Do đó:
1. **Nếu biểu thức là tích các đa thức** như $(2x+1)(x-3)$ hoặc $x^2(3x-4)^2$: nhân phân phối / khai triển hằng đẳng thức thành tổng các đơn thức rồi lấy nguyên hàm từng hạng tử.
2. **Nếu biểu thức là phân thức có mẫu là một đơn thức** $x^k$ hoặc $\sqrt{x}$: tách thành tổng các phân thức con rồi rút gọn số mũ từng hạng tử ($\dfrac{x^a}{x^b} = x^{a-b}$, lưu ý nếu còn $x^{-1}$ thì nguyên hàm là $\ln|x|$).

#### Ví dụ minh họa
- **Ví dụ 1 (Khai triển tích):**
  $$\int (2x + 1)(x - 3)\,dx = \int (2x^2 - 5x - 3)\,dx = \frac{2}{3}x^3 - \frac{5}{2}x^2 - 3x + C$$
- **Ví dụ 2 (Chia đa thức cho đơn thức):**
  $$\int \frac{x^4 - 3x^2 + 1}{x^2}\,dx = \int \left(x^2 - 3 + x^{-2}\right)dx = \frac{1}{3}x^3 - 3x - \frac{1}{x} + C$$

---

### Bài 5. Nguyên hàm: $e^x$ & $\dfrac{1}{x}$ (`indefinite-integrals-of-e-x-1-x`)

#### Phương pháp giải
- Tách biểu thức thành tổ hợp tuyến tính của $e^{kx}$, $\dfrac{1}{x}$ và $x^\alpha$:
  - $\dfrac{a}{x} = a \cdot \dfrac{1}{x} \xrightarrow{\int} a\ln|x|$ (bắt buộc có dấu giá trị tuyệt đối $|x|$ khi miền xác định chưa giới hạn $x > 0$).
  - $\dfrac{a}{e^x} = a e^{-x} \xrightarrow{\int} -a e^{-x} = -\dfrac{a}{e^x}$.
  - Với phân thức tổng như $\dfrac{2 + 5xe^x}{x}$, chia từng hạng tử trên tử cho $x$: $\dfrac{2}{x} + 5e^x$.

#### Ví dụ minh họa
- **Ví dụ 1:** $\displaystyle \int \left(4e^x - \frac{7}{x}\right)dx = 4e^x - 7\ln|x| + C$.
- **Ví dụ 2:** $\displaystyle \int \frac{2 + 5xe^x}{x}\,dx = \int \left(\frac{2}{x} + 5e^x\right)dx = 2\ln|x| + 5e^x + C$.
- **Ví dụ 3:** $\displaystyle \int \frac{3e^x - 4}{e^x}\,dx = \int (3 - 4e^{-x})\,dx = 3x + 4e^{-x} + C$.

---

### Bài 6. Tính giá trị của hàm số tại 1 điểm khi biết đạo hàm (`indefinite-integrals`)

#### Phương pháp giải (Bài toán giá trị ban đầu – IVP)
Cho đạo hàm $f'(x)$ và điều kiện ban đầu $f(x_0) = y_0$.
- **Dạng 1 – Tìm hàm số $f(x)$:**
  1. Tìm họ nguyên hàm $f(x) = F(x) + C$ của $f'(x)$.
  2. Thay $x = x_0$: giải $F(x_0) + C = y_0 \implies C = y_0 - F(x_0)$.
  3. Kết luận biểu thức $f(x) = F(x) + y_0 - F(x_0)$.
- **Dạng 2 – Tính giá trị $f(x_1)$ tại một điểm $x_1$:**
  - Áp dụng trực tiếp công thức Newton–Leibniz:
    $$f(x_1) = f(x_0) + \int_{x_0}^{x_1} f'(x)\,dx = y_0 + \bigl[F(x_1) - F(x_0)\bigr]$$
  - Lưu ý với $f'(x) = \dfrac{k}{x}$ trên miền âm ($x < 0$): $x_0$ và $x_1$ phải cùng dấu âm, nguyên hàm là $k\ln|x| + C$.

#### Ví dụ minh họa
- **Ví dụ 1 (Đa thức):** Cho $f'(x) = 12x^2 - 6x + 2$ và $f(-1) = 3$. Tính $f(2)$.
  - $F(x) = 4x^3 - 3x^2 + 2x \implies f(-1) = -4 - 3 - 2 + C = 3 \implies C = 12$.
  - $f(2) = 4(8) - 3(4) + 2(2) + 12 = 32 - 12 + 4 + 12 = 36$.
- **Ví dụ 2 (Hàm mũ – kết quả chính xác chứa $e$):** Cho $f'(x) = 2e^x + 4x$ và $f(0) = 5$. Tính $f(1)$.
  - $f(x) = 2e^x + 2x^2 + C$. Vì $f(0) = 2e^0 + 0 + C = 2 + C = 5 \implies C = 3$.
  - Vậy $f(1) = 2e^1 + 2(1)^2 + 3 = 2e + 5$.
- **Ví dụ 3 (Căn thức):** Cho $f'(x) = 3\sqrt{x} - \dfrac{2}{\sqrt{x}}$ và $f(4) = 15$. Tính $f(9)$.
  - $f(x) = 2x^{\frac{3}{2}} - 4x^{\frac{1}{2}} + C$.
  - Thay $x = 4$: $2(8) - 4(2) + C = 8 + C = 15 \implies C = 7$.
  - Thay $x = 9$: $f(9) = 2(27) - 4(3) + 7 = 54 - 12 + 7 = 49$.

---

### Ôn tập Bài kiểm tra nhỏ 1 (`quiz-1`)
- Gồm 5–6 câu hỏi phủ đều Bài 1 đến Bài 6.
- **Mẹo kiểm tra 100% không sai dấu:** Sau khi tìm được nguyên hàm $F(x)$, hãy lấy đạo hàm nhẩm $F'(x)$ xem có khớp chính xác với biểu thức dưới dấu tích phân ban đầu hay không (đặc biệt kiểm tra dấu của $-\cos x$ và dấu mũ âm).

---

## PHẦN II: TÍCH PHÂN XÁC ĐỊNH VÀ TÍNH CHẤT (BÀI TẬP 7 – 9 & QUIZ 2)

### Bài 7. Tính tích phân của một số hàm số thường gặp (`evaluating-definite-integrals`)

#### Phương pháp giải
1. **Định lý cơ bản của giải tích (Công thức Newton–Leibniz):** Nếu $F'(x) = f(x)$ liên tục trên $[a; b]$ thì:
   $$\int_a^b f(x)\,dx = \Bigl.F(x)\Bigr|_a^b = F(b) - F(a)$$
2. **Căn bậc lẻ của số âm:** Khi tính các căn bậc lẻ như $\sqrt[3]{x}$ hoặc $x^{\frac{4}{3}} = (\sqrt[3]{x})^4$ tại cận âm (ví dụ $x = -8$), ta tính $\sqrt[3]{-8} = -2$, suy ra $(-8)^{\frac{4}{3}} = (-2)^4 = 16 > 0$.
3. **Tích phân chứa dấu giá trị tuyệt đối $\displaystyle \int_a^b |px + q|\,dx$:**
   - Giải $px + q = 0 \iff x_0 = -\dfrac{q}{p}$.
   - Nếu $x_0 \in (a; b)$, tách tích phân tại $x_0$:
     $$\int_a^b |px + q|\,dx = \int_a^{x_0} |px + q|\,dx + \int_{x_0}^b |px + q|\,dx$$
     Trên mỗi khoảng con, bỏ dấu $|\cdot|$ theo dấu thực tế của $(px + q)$ (hoặc dùng diện tích hai tam giác vuông!).

#### Ví dụ minh họa
- **Ví dụ 1 (Căn bậc ba đổi dấu qua $0$):**
  $$\int_{-8}^{1} \sqrt[3]{x}\,dx = \left[\frac{3}{4}x^{\frac{4}{3}}\right]_{-8}^{1} = \frac{3}{4}(1) - \frac{3}{4}\bigl((-8)^{\frac{1}{3}}\bigr)^4 = \frac{3}{4} - \frac{3}{4}(16) = -\frac{45}{4}$$
- **Ví dụ 2 (Hàm mũ & lôgarit chính xác):**
  - $\displaystyle \int_{0}^{2} e^x\,dx = e^2 - e^0 = e^2 - 1$.
  - $\displaystyle \int_{1}^{4} \frac{3}{x}\,dx = \Bigl[3\ln|x|\Bigr]_1^4 = 3\ln 4 - 3\ln 1 = 3\ln 4$ (hoặc $6\ln 2$).
- **Ví dụ 3 (Giá trị tuyệt đối):** Tính $\displaystyle \int_{-2}^{3} |x - 1|\,dx$.
  - Nghiệm $x - 1 = 0 \iff x = 1 \in (-2; 3)$.
  - Tách cận: $\displaystyle \int_{-2}^{1} (1 - x)\,dx + \int_{1}^{3} (x - 1)\,dx = \frac{9}{2} + 2 = \frac{13}{2}$.

---

### Bài 8. Tính tích phân của các hàm số xác định theo từng khoảng (`integrating-piecewise-functions`)

#### Phương pháp giải
Cho hàm số $f(x)$ xác định bởi 2 hoặc 3 nhánh biểu thức trên các khoảng ngăn cách bởi các điểm gãy $c_1 < c_2 < \dots$:
1. Nếu cận tích phân bị ngược ($a > b$), đổi thành $-\displaystyle\int_b^a f(x)\,dx$ trước để làm việc trên đoạn $[\min; \max]$.
2. Lọc các điểm gãy $c_i$ nằm trong khoảng mở $(\min; \max)$ để chia đoạn tích phân thành các đoạn con $[u_k; u_{k+1}]$.
3. Trên mỗi đoạn con $(u_k; u_{k+1})$, lấy điểm giữa $m = \dfrac{u_k + u_{k+1}}{2}$ để xác định đúng nhánh biểu thức $f_k(x)$ rồi cộng các tích phân con lại (giá trị tại một điểm đầu mút riêng lẻ không làm thay đổi giá trị tích phân!).

#### Ví dụ minh họa
Cho $f(x) = \begin{cases} -2x & \text{nếu } x < 0 \\ x^2 & \text{nếu } 0 \le x < 2 \\ 6 - x & \text{nếu } x \ge 2 \end{cases}$. Tính $\displaystyle \int_{-2}^{5} f(x)\,dx$.
- Các điểm gãy thuộc $(-2; 5)$ là $x = 0$ và $x = 2$. Tách thành 3 tích phân:
  $$\int_{-2}^{5} f(x)\,dx = \int_{-2}^{0} (-2x)\,dx + \int_{0}^{2} x^2\,dx + \int_{2}^{5} (6 - x)\,dx$$
- Tính từng phần:
  - $\displaystyle \int_{-2}^{0} (-2x)\,dx = \bigl[-x^2\bigr]_{-2}^{0} = 0 - (-4) = 4$.
  - $\displaystyle \int_{0}^{2} x^2\,dx = \left[\frac{x^3}{3}\right]_0^2 = \frac{8}{3}$.
  - $\displaystyle \int_{2}^{5} (6 - x)\,dx = \left[6x - \frac{x^2}{2}\right]_2^5 = \left(30 - \frac{25}{2}\right) - (12 - 2) = \frac{15}{2}$.
- Cộng lại: $4 + \dfrac{8}{3} + \dfrac{15}{2} = \dfrac{24 + 16 + 45}{6} = \dfrac{85}{6}$.

---

### Bài 9. Tính tích phân xác định trên các đoạn liền kề (`definite-integral-properties-2`)

#### Các tính chất cốt lõi
1. **Đảo cận đổi dấu:** $\displaystyle \int_b^a f(x)\,dx = -\int_a^b f(x)\,dx$ và $\displaystyle \int_a^a f(x)\,dx = 0$.
2. **Cộng đoạn (Quy tắc Chasles):** Với mọi $a, b, c$:
   $$\int_a^c f(x)\,dx = \int_a^b f(x)\,dx + \int_b^c f(x)\,dx \implies \int_b^c f(x)\,dx = \int_a^c f(x)\,dx - \int_a^b f(x)\,dx$$
3. **Tổ hợp tuyến tính & cộng hằng số bên trong dấu tích phân:**
   $$\int_a^b \bigl[\alpha f(x) + \beta g(x) + k\bigr]\,dx = \alpha \int_a^b f(x)\,dx + \beta \int_a^b g(x)\,dx + k(b - a)$$

> **Cẩn trọng:** Sai lầm phổ biến nhất là viết $\displaystyle \int_a^b (2f(x) + 4)\,dx = 2\int_a^b f(x)\,dx + 4$ (quên nhân hằng số $4$ với độ dài đoạn $(b - a)$!).

#### Ví dụ minh họa
Biết $\displaystyle \int_{2}^{6} f(x)\,dx = 5$ và $\displaystyle \int_{6}^{2} g(x)\,dx = 3$. Tính $I = \displaystyle \int_{2}^{6} \bigl(3f(x) - 2g(x) - 1\bigr)\,dx$.
- Đổi cận cho $g$: $\displaystyle \int_{2}^{6} g(x)\,dx = -\int_{6}^{2} g(x)\,dx = -3$.
- Tách tuyến tính:
  $$I = 3\int_{2}^{6} f(x)\,dx - 2\int_{2}^{6} g(x)\,dx - \int_{2}^{6} 1\,dx = 3(5) - 2(-3) - 1\cdot(6 - 2) = 15 + 6 - 4 = 17$$

---

### Ôn tập Bài kiểm tra nhỏ 2 (`quiz-2`)
- Tập trung vào Bài 7, Bài 8 và Bài 9.
- Luôn kiểm tra **thứ tự cận dưới – cận trên** trước khi áp dụng công thức hình học hay tính chất cộng đoạn: nếu cận dưới lớn hơn cận trên ($\int_5^1$), đặt dấu trừ ra ngoài ($-\int_1^5$) ngay từ bước đầu tiên.

---

## PHẦN III: ỨNG DỤNG HÌNH HỌC CỦA TÍCH PHÂN (BÀI TẬP 10 – 16 & UNIT TEST)

### Bài 10. Tính tích phân bằng công thức tính diện tích (`understanding-the-fundamental-theorem-of-calculus`)

#### Phương pháp giải
Khi $a < b$, tích phân $\displaystyle \int_a^b f(x)\,dx$ bằng **diện tích đại số (có dấu)** giữa đồ thị $y = f(x)$ và trục hoành $Ox$:
$$\int_a^b f(x)\,dx = S_{\text{phía trên } Ox} - S_{\text{phía dưới } Ox}$$
Các công thức diện tích hình học phẳng thường gặp trên lưới tọa độ:
- **Hình chữ nhật:** $S = \text{rộng} \times \text{cao}$.
- **Hình tam giác:** $S = \dfrac{1}{2} \times \text{đáy} \times \text{cao}$.
- **Hình thang:** $S = \dfrac{(\text{đáy lớn} + \text{đáy nhỏ}) \times \text{cao}}{2}$.
- **Nửa hình tròn bán kính $r$:** $S = \dfrac{1}{2}\pi r^2$ (với đường kính trên trục $Ox$ dài $2r$).

#### Ví dụ minh họa
Đồ thị $f(x)$ gồm nửa đường tròn nằm **phía trên** trục $Ox$ nối từ $(-4, 0)$ đến $(0, 0)$ và đoạn thẳng nối từ $(0, 0)$ đến $(3, -4)$. Tính $\displaystyle \int_{-4}^{3} f(x)\,dx$.
- Trên $[-4; 0]$: nửa hình tròn đường kính $4 \implies r = 2$, nằm trên $Ox \implies +\dfrac{1}{2}\pi (2^2) = 2\pi$.
- Trên $[0; 3]$: tam giác vuông đáy $3$, chiều cao $4$, nằm dưới $Ox \implies -\dfrac{1}{2}\cdot 3 \cdot 4 = -6$.
- Vậy $\displaystyle \int_{-4}^{3} f(x)\,dx = 2\pi - 6$.

---

### Bài 11. Diện tích giữa hai đường cong khi biết điểm đầu và điểm cuối (`area-between-two-curves-given-end-points`)

#### Phương pháp giải
- Diện tích hình phẳng giới hạn bởi $y = f(x)$, $y = g(x)$ và hai đường thẳng $x = a, x = b$ ($a < b$) là:
  $$S = \int_a^b \bigl|f(x) - g(x)\bigr|\,dx$$
- Nếu hai đường cho theo biến $y$: $x = f(y)$, $x = g(y)$ từ $y = c$ đến $y = d$ ($c < d$):
  $$S = \int_c^d \bigl|f(y) - g(y)\bigr|\,dy = \int_c^d (x_{\text{phải}} - x_{\text{trái}})\,dy$$
- **Chú ý:** Chỉ lấy tích phân trên đúng đoạn $[a; b]$ mà đề bài chỉ định, **không** mở rộng ra toàn bộ giao điểm ngoài $[a; b]$. Nếu $f$ và $g$ cắt nhau tại $x_0 \in (a; b)$ thì tách tích phân tại $x_0$.

#### Ví dụ minh họa
Tính diện tích hình phẳng giới hạn bởi $f(x) = 6 - x^2$ và $g(x) = x$ trên đoạn $[-1; 1]$.
- Trên $[-1; 1]$, ta có $6 - x^2 - x > 0$ (vì nghiệm của $6 - x^2 - x = 0$ là $x = -3$ và $x = 2$ đều nằm ngoài $[-1; 1]$).
- $S = \displaystyle \int_{-1}^{1} (6 - x^2 - x)\,dx = \left[6x - \frac{x^3}{3} - \frac{x^2}{2}\right]_{-1}^{1} = \left(6 - \frac{1}{3} - \frac{1}{2}\right) - \left(-6 + \frac{1}{3} - \frac{1}{2}\right) = 12 - \frac{2}{3} = \frac{34}{3}$.

---

### Bài 12. Diện tích giữa hai đường cong (`find-the-area-between-two-curves`)

#### Phương pháp giải
Khi đề không cho sẵn hai cận $a, b$:
1. **Bước 1:** Giải phương trình hoành độ giao điểm $f(x) = g(x)$ (hoặc tung độ giao điểm $f(y) = g(y)$ nếu đường cong viết dạng $x = \dots$) để tìm hai giao điểm $a < b$.
   - Nếu đề cho một đường cong $y = f(x)$, *trục hoành* ($y = 0$) và một đường thẳng $x = k$, thì một cận là giao điểm của $f(x) = 0$ và cận kia là $x = k$.
2. **Bước 2:** Xác định đường nằm trên ($y_{\text{trên}} \ge y_{\text{dưới}}$) trên $(a; b)$ bằng cách thử một điểm giữa $m = \dfrac{a+b}{2}$.
3. **Bước 3:** Tính $S = \displaystyle \int_a^b (y_{\text{trên}} - y_{\text{dưới}})\,dx$ (hoặc $\displaystyle \int_c^d (x_{\text{phải}} - x_{\text{trái}})\,dy$).

#### Ví dụ minh họa
Tính diện tích giới hạn bởi $x = y^2 - 2$ và $x = y$.
- Phương trình tung độ giao điểm: $y^2 - 2 = y \iff y^2 - y - 2 = 0 \iff y = -1$ hoặc $y = 2$.
- Tại $y = 0 \in (-1; 2)$: $x_{\text{thẳng}} = 0 > x_{\text{cong}} = -2$, nên $x = y$ nằm bên phải.
- $S = \displaystyle \int_{-1}^{2} \bigl(y - (y^2 - 2)\bigr)\,dy = \left[\frac{y^2}{2} - \frac{y^3}{3} + 2y\right]_{-1}^{2} = \left(2 - \frac{8}{3} + 4\right) - \left(\frac{1}{2} + \frac{1}{3} - 2\right) = \frac{10}{3} - \left(-\frac{7}{6}\right) = \frac{9}{2}$.

---

### Bài 13. Diện tích giữa các đường cong giao nhau tại hai điểm trở lên (`area-between-curves-that-intersect-at-more-than-two-points`)

#### Phương pháp giải
Khi $f(x) = g(x)$ có từ $3$ nghiệm thực trở lên $x_1 < x_2 < x_3 < \dots < x_m$:
- Hai đồ thị đổi vị trí trên – dưới qua các giao điểm, nên **tuyệt đối không** tính $\left|\int_{x_1}^{x_m} (f - g)\,dx\right|$ (vì phần dương và phần âm sẽ triệt tiêu nhau!).
- Phải tách thành tổng diện tích từng miền con:
  $$S = \int_{x_1}^{x_2} |f(x) - g(x)|\,dx + \int_{x_2}^{x_3} |f(x) - g(x)|\,dx + \dots$$
- Với câu hỏi trắc nghiệm chọn biểu thức tích phân: thử dấu của $f(x) - g(x)$ trên từng khoảng $(x_i; x_{i+1})$:
  - Nếu $f > g$ trên $(x_1; x_2)$ và $g > f$ trên $(x_2; x_3)$ thì chọn $\displaystyle \int_{x_1}^{x_2} (f(x) - g(x))\,dx + \int_{x_2}^{x_3} (g(x) - f(x))\,dx$.

#### Ví dụ minh họa
Tính tổng diện tích giới hạn bởi $f(x) = x^3 - 2x^2 - 3x$ và $g(x) = 0$.
- Giải $x^3 - 2x^2 - 3x = x(x + 1)(x - 3) = 0 \implies x_1 = -1,\; x_2 = 0,\; x_3 = 3$.
- Trên $(-1; 0)$: thử $x = -0{,}5 \implies f(-0{,}5) = 0{,}875 > 0$.
- Trên $(0; 3)$: thử $x = 1 \implies f(1) = -4 < 0$.
- $S = \displaystyle \int_{-1}^{0} (x^3 - 2x^2 - 3x)\,dx + \int_{0}^{3} (-x^3 + 2x^2 + 3x)\,dx = \frac{7}{12} + \frac{45}{4} = \frac{71}{6}$.

---

### Bài 14 & Bài 15. Thể tích khối có thiết diện hình vuông / hình chữ nhật (`volumes-of-solids-of-known-cross-section` & `volumes-with-square-and-rectangle-cross-sections`)

#### Phương pháp giải chung
1. **Xác định trục vuông góc của thiết diện:**
   - Thiết diện **vuông góc với trục $Ox$**: tích phân theo biến $x$ trên $[a; b]$, độ dài cạnh đáy thiết diện tại hoành độ $x$ là $s(x) = |y_{\text{trên}}(x) - y_{\text{dưới}}(x)|$.
   - Thiết diện **vuông góc với trục $Oy$**: tích phân theo biến $y$ trên $[c; d]$, rút $x$ theo $y$ để tìm độ dài cạnh đáy $s(y) = |x_{\text{phải}}(y) - x_{\text{trái}}(y)|$.
   - Trường hợp đáy là **hình elip** $Ax^2 + By^2 = C$:
     - Nếu vuông góc $Ox$: $x \in \left[-\sqrt{C/A}; \sqrt{C/A}\right]$, dây cung $s(x) = 2\sqrt{\dfrac{C - Ax^2}{B}}$ (nhớ hệ số $2$ vì $y$ đi từ $-y_0$ đến $+y_0$!).
     - Nếu vuông góc $Oy$: $y \in \left[-\sqrt{C/B}; \sqrt{C/B}\right]$, dây cung $s(y) = 2\sqrt{\dfrac{C - By^2}{A}}$.
2. **Công thức diện tích thiết diện $A$:**
   - **Hình vuông cạnh $s$:** $A = s^2$.
   - **Hình chữ nhật đáy $s$, chiều cao hằng số $h = k$:** $A = k \cdot s$.
   - **Hình chữ nhật đáy $s$, chiều cao gấp $k$ lần cạnh đáy ($h = k \cdot s$):** $A = k \cdot s^2$ (ví dụ *"chiều cao bằng một nửa cạnh đáy"* $\implies A = \dfrac{1}{2}s^2$).
   - **Hình chữ nhật đáy $s(x)$, chiều cao cho bởi hàm $h(x)$:** $A(x) = s(x) \cdot h(x)$.
3. **Tính thể tích:** $V = \displaystyle \int_a^b A(x)\,dx$ (hoặc $\displaystyle \int_c^d A(y)\,dy$).

#### Ví dụ minh họa
- **Ví dụ 1 (Vuông góc $Oy$):** Đáy là miền trong góc phần tư thứ nhất giới hạn bởi $y = x^2$, trục tung ($x = 0$) và $y = 4$. Thiết diện vuông góc với trục $Oy$ là hình vuông.
  - Vì $x \ge 0$ và $y = x^2 \implies x = \sqrt{y}$. Cạnh đáy thiết diện $s(y) = \sqrt{y} - 0 = \sqrt{y}$ với $y \in [0; 4]$.
  - $A(y) = (\sqrt{y})^2 = y \implies V = \displaystyle \int_{0}^{4} y\,dy = \left[\frac{y^2}{2}\right]_0^4 = 8$.
- **Ví dụ 2 (Hình chữ nhật có chiều cao phụ thuộc $x$):** Đáy giới hạn bởi $y = \sqrt{x}$, trục hoành và $x = 4$. Thiết diện vuông góc $Ox$ là hình chữ nhật có chiều cao $h(x) = x + 1$.
  - $s(x) = \sqrt{x} \implies A(x) = \sqrt{x}(x + 1) = x^{\frac{3}{2}} + x^{\frac{1}{2}}$.
  - $V = \displaystyle \int_{0}^{4} \left(x^{\frac{3}{2}} + x^{\frac{1}{2}}\right)dx = \left[\frac{2}{5}x^{\frac{5}{2}} + \frac{2}{3}x^{\frac{3}{2}}\right]_0^4 = \frac{64}{5} + \frac{16}{3} = \frac{272}{15}$.

---

### Bài 16. Thể tích khối có thiết diện tam giác hoặc nửa hình tròn (`volumes-with-triangles-and-semicircles-cross-sections`)

#### Bảng 4 công thức diện tích thiết diện $A(s)$ theo cạnh đáy $s$

| Hình dạng thiết diện (có cạnh/đường kính $s$ nằm trên đáy) | Công thức diện tích $A(s)$ | Hệ số đứng trước $\int s^2$ |
| :--- | :--- | :---: |
| **Tam giác đều** cạnh $s$ | $A = \dfrac{\sqrt{3}}{4}s^2$ | $\dfrac{\sqrt{3}}{4}$ |
| **Tam giác vuông cân** có **cạnh góc vuông** nằm trên đáy | $A = \dfrac{1}{2}s^2$ | $\dfrac{1}{2}$ |
| **Tam giác vuông cân** có **cạnh huyền** nằm trên đáy | $A = \dfrac{1}{4}s^2$ | $\dfrac{1}{4}$ |
| **Nửa hình tròn** có **đường kính** nằm trên đáy ($r = \dfrac{s}{2}$) | $A = \dfrac{1}{2}\pi\left(\dfrac{s}{2}\right)^2 = \dfrac{\pi}{8}s^2$ | $\dfrac{\pi}{8}$ |

> **Cảnh báo bẫy kinh điển nhất Chương 3:**
> Với thiết diện **nửa hình tròn**, đoạn $s$ nằm trên mặt đáy chính là **đường kính** chứ không phải bán kính! Do đó bán kính là $r = \dfrac{s}{2}$, dẫn tới diện tích nửa hình tròn là $\dfrac{1}{2}\pi\left(\dfrac{s}{2}\right)^2 = \mathbf{\dfrac{\pi}{8}s^2}$ (tuyệt đối không nhầm với $\dfrac{\pi}{2}s^2$ hay $\pi s^2$).

#### Ví dụ minh họa
- **Ví dụ 1 (Nửa hình tròn):** Đáy giới hạn bởi $f(x) = \sqrt{x}$ và $g(x) = x^2$. Thiết diện vuông góc $Ox$ là nửa hình tròn.
  - Giao điểm: $\sqrt{x} = x^2 \iff x = 0$ hoặc $x = 1$. Độ dài đường kính $s(x) = \sqrt{x} - x^2$.
  - $V = \dfrac{\pi}{8}\displaystyle \int_{0}^{1} (\sqrt{x} - x^2)^2\,dx = \frac{\pi}{8}\int_{0}^{1} \left(x - 2x^{\frac{5}{2}} + x^4\right)dx = \frac{\pi}{8}\left(\frac{1}{2} - \frac{4}{7} + \frac{1}{5}\right) = \frac{\pi}{8}\cdot\frac{9}{70} = \frac{9\pi}{560}$.
- **Ví dụ 2 (Tam giác đều):** Đáy giới hạn bởi $y = 4 - x^2$ và trục hoành ($x \in [-2; 2]$). Thiết diện vuông góc $Ox$ là tam giác đều.
  - $V = \dfrac{\sqrt{3}}{4}\displaystyle \int_{-2}^{2} (4 - x^2)^2\,dx = \frac{\sqrt{3}}{4}\cdot\frac{512}{15} = \frac{128\sqrt{3}}{15}$.
- **Ví dụ 3 (Phân biệt cạnh góc vuông vs cạnh huyền tam giác vuông cân):** Đáy giới hạn bởi $y = 3 - x$, trục hoành và trục tung ($x \in [0; 3]$). Ta có $\displaystyle \int_0^3 (3 - x)^2\,dx = 9$.
  - Nếu **cạnh góc vuông** nằm trên đáy: $V = \dfrac{1}{2} \cdot 9 = \dfrac{9}{2}$.
  - Nếu **cạnh huyền** nằm trên đáy: $V = \dfrac{1}{4} \cdot 9 = \dfrac{9}{4}$.

---

## Tổng kết Bài kiểm tra lớn Chương 3 (`unit-test`)

Bài kiểm tra lớn Chương 3 gồm 9–12 câu hỏi trắc nghiệm và tự luận tổng hợp toàn bộ 16 dạng bài trên. Quy trình xử lý nhanh cho mọi câu hỏi:

1. **Bước 1 – Nhận diện loại câu hỏi:**
   - Có dấu $\int$ không cận $\to$ **Nguyên hàm bất định** (kiểm tra xem đã có $+ C$ ngoài ô nhập chưa).
   - Cho $f'(x)$ và $f(x_0) = y_0$ $\to$ **Bài toán giá trị ban đầu** ($f(x_1) = y_0 + \int_{x_0}^{x_1} f'(x)\,dx$ hoặc tìm $f(x)$).
   - Có dấu $\int_a^b$ với hàm tường minh hoặc hàm ghép khoảng $\text{cases}$ / trị tuyệt đối $|\cdot|$ $\to$ **Tích phân xác định** (tách cận tại điểm gãy hoặc nghiệm của $|\cdot|$).
   - Cho giá trị các tích phân $\int f(x)\,dx$ hoặc đồ thị hình học $\to$ **Tính chất tích phân & diện tích đại số** (nhớ kiểm tra cận ngược và hằng số $k(b-a)$).
   - Đề nhắc *"diện tích hình phẳng / miền phẳng"* $\to$ **Tích phân trị tuyệt đối hiệu hai hàm** (tách miền nếu cắt nhau tại $\ge 3$ điểm).
   - Đề nhắc *"thể tích khối / vật thể có thiết diện vuông góc..."* $\to$ **Tích phân diện tích thiết diện** (kiểm tra kỹ vuông góc $Ox \to dx$ hay $Oy \to dy$, và hệ số hình học $1,\; \frac{1}{2},\; \frac{1}{4},\; \frac{\sqrt{3}}{4},\; \frac{\pi}{8}$).
2. **Bước 2 – Kiểm tra định dạng kết quả:**
   - Ô nhập biểu thức (`expression`) hoặc đề yêu cầu *chính xác*: giữ nguyên phân số tối giản, $\pi$, $\sqrt{3}$, $e$, $\ln$.
   - Đề yêu cầu *làm tròn đến chữ số thập phân thứ ba*: tính chính xác đến ít nhất 6 chữ số rồi làm tròn ở bước cuối cùng sang 3 chữ số thập phân.
