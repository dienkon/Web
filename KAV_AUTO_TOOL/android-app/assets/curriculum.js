/**
 * KAV Auto Study v5.0 - Complete 91-Item "Toán lớp 12 (Việt Nam)" Curriculum
 * Includes all Videos (/v/), Articles (/a/), Practice Exercises (/e/),
 * Unit Quizzes (/quiz/), Unit Tests (/test/), and Course Challenge in exact course order!
 */
(function (root) {
  'use strict';

  const BASE = 'https://vi.khanacademy.org/math/toan-lop-12-viet-nam';
  const C1 = `${BASE}/x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt`;
  const C2 = `${BASE}/x25f2cdba93ea2a96:vecto-va-he-truc-toa-do-trong-khong-gian-toan-lop-12-kntt`;
  const C3 = `${BASE}/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt`;
  const C4 = `${BASE}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt`;

  const DEFAULT_INTEGRATION_URL =
    `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/intro-to-integration`;

  function item(chapter, kind, title, pathSuffix) {
    const url = pathSuffix.startsWith('http') ? pathSuffix : `${pathSuffix}`;
    const slugMatch = url.match(/\/(?:e|v|a|quiz|test)\/([^/?#]+)/);
    return {
      chapter,
      kind, // 'v' | 'a' | 'e' | 'quiz' | 'test'
      slug: slugMatch ? slugMatch[1] : url,
      title,
      url
    };
  }

  // Exact sequential course order across Chapters 1 -> 2 -> 3 -> 4 + Course Challenge
  const ALL_COURSE_ITEMS = [
    // ==================== CHƯƠNG 1: ỨNG DỤNG ĐẠO HÀM ====================
    item(1, 'v', 'Tìm khoảng đồng biến của hàm số khi biết đạo hàm', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/finding-increasing-interval-given-derivative`),
    item(1, 'v', 'Tìm khoảng nghịch biến của hàm số', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/increasing-decreasing-intervals-given-the-function`),
    item(1, 'v', 'Giới thiệu điểm cực đại và điểm cực tiểu của hàm số', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/relative-minima-maxima`),
    item(1, 'v', 'Tìm cực trị của hàm số', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/testing-critical-points-for-local-extrema`),
    item(1, 'v', 'Tìm các điểm mà tại đó đạo hàm bằng 0 hoặc không xác định', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/finding-critical-numbers`),
    item(1, 'e', 'Tìm các điểm mà tại đó đạo hàm bằng 0 hoặc không xác định', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/e/find-critical-points`),
    item(1, 'a', 'Cực đại và cực tiểu của hàm số', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/a/relative-minima-and-maxima-review`),
    item(1, 'v', 'Ví dụ: Tìm cực trị của hàm số', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/finding-relative-maximum-example`),
    item(1, 'v', 'Phân tích lỗi thường gặp khi tìm cực trị (ví dụ 1)', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/analyzing-mistakes-when-finding-extrema-1`),
    item(1, 'v', 'Phân tích lỗi thường gặp khi tìm cực trị (ví dụ 2)', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/analyzing-mistakes-when-finding-extrema-2`),
    item(1, 'e', 'Điểm cực đại & điểm cực tiểu', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/e/critical-numbers`),
    item(1, 'a', 'Tìm cực trị của hàm số', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/a/applying-the-first-derivative-test-to-find-extrema`),
    item(1, 'quiz', 'Bài kiểm tra nhỏ 1 (Chương 1)', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/quiz/x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt-quiz-1`),
    item(1, 'v', 'Định lý về giá trị nhỏ nhất và giá trị lớn nhất', `${C1}/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/v/extreme-value-theorem`),
    item(1, 'v', 'Tìm GTLN/GTNN của hàm số trên một đoạn', `${C1}/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/v/using-extreme-value-theorem`),
    item(1, 'e', 'Giá trị lớn nhất và giá trị nhỏ nhất của hàm số trên một đoạn', `${C1}/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/e/extreme-value-theorem`),
    item(1, 'v', 'GTLN, GTNN của hàm số trên toàn tập xác định', `${C1}/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/v/absolute-extrema-on-entire-domain`),
    item(1, 'e', 'GTLN, GTNN của hàm số trên toàn tập xác định', `${C1}/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/e/extreme-values-from-graphs`),
    item(1, 'a', 'Ôn tập về giá trị nhỏ nhất và giá trị lớn nhất', `${C1}/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/a/absolute-minima-and-maxima-review`),
    item(1, 'quiz', 'Bài kiểm tra nhỏ 2 (Chương 1)', `${C1}/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/quiz/x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt-quiz-2`),
    item(1, 'v', 'Đường tiệm cận đứng của đồ thị hàm số lôgarit', `${C1}/x25f2cdba93ea2a96:khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/v/vertical-asymptote-natural-log`),
    item(1, 'v', 'Khảo sát sự biến thiên của hàm số từ đạo hàm', `${C1}/x25f2cdba93ea2a96:khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/v/analyzing-a-function-with-its-derivative`),
    item(1, 'test', 'Bài kiểm tra lớn Chương 1 (Tinh thông)', `${C1}/x25f2cdba93ea2a96:ung-dung-dao-ham-de-giai-quyet-mot-so-bai-toan-lien-quan-den-thuc-tien-toan-lop-12-kntt/test/x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt-unit-test`),

    // ==================== CHƯƠNG 2: VECTƠ TRONG KHÔNG GIAN ====================
    item(2, 'v', 'Biểu diễn điểm trên hệ trục tọa độ trong không gian', `${C2}/x25f2cdba93ea2a96:he-truc-toa-do-trong-khong-gian-toan-lop-12-kntt/v/representing-points-in-3d`),

    // ==================== CHƯƠNG 3: NGUYÊN HÀM VÀ TÍCH PHÂN ====================
    item(3, 'v', 'Định nghĩa nguyên hàm của hàm số', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/antiderivatives-and-indefinite-integrals`),
    item(3, 'a', 'Ôn tập về nguyên hàm', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/a/antiderivatives-and-indefinite-integrals-review`),
    item(3, 'v', 'Quy tắc tính nguyên hàm của hàm số lũy thừa', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/indefinite-integrals-of-x-raised-to-a-power`),
    item(3, 'e', 'Quy tắc tính nguyên hàm của hàm số lũy thừa', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/intro-to-integration`),
    item(3, 'e', 'Nguyên hàm của hàm số lũy thừa: số mũ âm và số mũ hữu tỉ', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/basic-integration`),
    item(3, 'a', 'Ôn tập quy tắc tính nguyên hàm của hàm số lũy thừa', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/a/reverse-power-rule-review`),
    item(3, 'e', 'Tính nguyên hàm của hàm số sin & cos', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/integrating-sin-cos`),
    item(3, 'v', 'Bài tập: Tính nguyên hàm của hàm số', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/antiderivative-of-hairier-expression`),
    item(3, 'e', 'Tính nguyên hàm lũy thừa: tổng & tích với một số', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/integration`),
    item(3, 'v', 'Nguyên hàm của hàm số sinx, cosx, và eˣ', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/basic-trig-and-exponential-antiderivatives`),
    item(3, 'e', 'Nguyên hàm: eˣ & 1/x', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/indefinite-integrals-of-e-x-1-x`),
    item(3, 'v', 'Bài tập liên quan đến tính nguyên hàm của hàm số mũ', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/finding-constant-of-integration-exponential`),
    item(3, 'v', 'Bài tập tính nguyên hàm của hàm phân thức', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/finding-constant-of-integration-rational`),
    item(3, 'e', 'Tính giá trị của hàm số tại 1 điểm khi biết đạo hàm', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/indefinite-integrals`),
    item(3, 'quiz', 'Bài kiểm tra nhỏ 1 (Chương 3)', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/quiz/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt-quiz-1`),
    item(3, 'v', 'Định nghĩa tích phân', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/connecting-the-first-and-second-fundamental-theorems-of-calculus`),
    item(3, 'v', 'Tính tích phân của hàm số nhân với một hằng số', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/integrating-scaled-function`),
    item(3, 'v', 'Tích phân của tổng các hàm số', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/integrating-function-sums`),
    item(3, 'v', 'Tính tích phân trên những khoảng kề nhau', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/breaking-integral-interval`),
    item(3, 'a', 'Ôn tập tính chất của tích phân', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/a/definite-integrals-properties-review`),
    item(3, 'v', 'Tính tích phân của một số hàm số thường gặp', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/reverse-power-rule-for-definite-integrals`),
    item(3, 'v', 'Tính tích phân của hàm số lượng giác', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/definite-integral-of-sine-based-function`),
    item(3, 'v', 'Tích phân của hàm số có biểu thức là phân thức hữu tỉ', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/evaluating-definite-integral-with-power-rule`),
    item(3, 'v', 'Tính tích phân của hàm số chứa lôgarit tự nhiên', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/definite-integral-involving-natural-log`),
    item(3, 'e', 'Tính tích phân của một số hàm số thường gặp', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/e/evaluating-definite-integrals`),
    item(3, 'v', 'Tính tích phân của hàm số được cho bởi nhiều biểu thức', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/definite-integrals-of-piecewise-functions`),
    item(3, 'v', 'Tính tích phân của hàm số chứa dấu giá trị tuyệt đối', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/definite-integral-of-absolute-value`),
    item(3, 'e', 'Tính tích phân của các hàm số xác định theo từng khoảng', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/e/integrating-piecewise-functions`),
    item(3, 'v', 'Tính tích phân trong trường hợp đồ thị nằm dưới trục Ox', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/negative-definite-integrals`),
    item(3, 'v', 'Bài tập: Tính tích phân bằng cách tách cận', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/evaluating-function-defined-by-integral`),
    item(3, 'v', 'Bài tập: Tính tổng của hai tích phân trên các đoạn liền kề', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/merging-definite-integrals-over-adjacent-intervals`),
    item(3, 'e', 'Tính tích phân xác định trên các đoạn liền kề', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/e/definite-integral-properties-2`),
    item(3, 'a', 'Tìm hiểu về sự tích lũy', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/a/accumulation-and-net-change-in-context`),
    item(3, 'quiz', 'Bài kiểm tra nhỏ 2 (Chương 3)', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/quiz/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt-quiz-2`),
    item(3, 'v', 'Tính tích phân bằng công thức tính diện tích', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/v/definite-integrals-with-area-formulas`),
    item(3, 'v', 'Bài tập: Tính tích phân từ đồ thị hàm số', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/v/evaluating-definite-integral-from-graph`),
    item(3, 'v', 'Diện tích phần giới hạn bởi đồ thị và trục Ox', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/v/evaluating-simple-definite-integral`),
    item(3, 'e', 'Tính tích phân bằng công thức tính diện tích', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/e/understanding-the-fundamental-theorem-of-calculus`),
    item(3, 'e', 'Diện tích giữa hai đường cong khi biết điểm đầu và điểm cuối', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/e/area-between-two-curves-given-end-points`),
    item(3, 'e', 'Diện tích giữa hai đường cong', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/e/find-the-area-between-two-curves`),
    item(3, 'e', 'Diện tích giữa các đường cong giao nhau tại hai điểm trở lên', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/e/area-between-curves-that-intersect-at-more-than-two-points`),
    item(3, 'e', 'Thể tích khối có thiết diện hình vuông/chữ nhật (1)', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/e/volumes-of-solids-of-known-cross-section`),
    item(3, 'e', 'Thể tích khối có thiết diện hình vuông/chữ nhật (2)', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/e/volumes-with-square-and-rectangle-cross-sections`),
    item(3, 'e', 'Thể tích khối có thiết diện tam giác hoặc nửa hình tròn', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/e/volumes-with-triangles-and-semicircles-cross-sections`),
    item(3, 'test', 'Bài kiểm tra lớn Chương 3 (Tinh thông)', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/test/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt-unit-test`),

    // ==================== CHƯƠNG 4: XÁC SUẤT CÓ ĐIỀU KIỆN ====================
    item(4, 'a', 'Xác suất có điều kiện và tính độc lập', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/a/check-independence-conditional-probability`),
    item(4, 'v', 'Giới thiệu về tính xác suất biến cố phụ thuộc', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/introduction-to-dependent-probability`),
    item(4, 'e', 'Giải thích ý nghĩa xác suất của biến cố hợp', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/e/interpret-probabilities-compound-events`),
    item(4, 'v', 'Xác định biến cố độc lập dựa vào phân tích xác suất', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/independent-dependent-probability`),
    item(4, 'e', 'Biến cố phụ thuộc và biến cố độc lập', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/e/identifying-dependent-and-independent-events`),
    item(4, 'v', 'Xác suất có điều kiện', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/analyzing-dependent-probability`),
    item(4, 'a', 'Tính xác suất có điều kiện từ bảng số liệu', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/a/conditional-probability-using-two-way-tables`),
    item(4, 'v', 'Tính xác suất có điều kiện (Video)', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/calculating-conditional-probability`),
    item(4, 'a', 'Sơ đồ hình cây và xác suất có điều kiện', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/a/tree-diagrams-conditional-probability`),
    item(4, 'v', 'Bài toán Monty Hall', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/monty-hall-problem`),
    item(4, 'v', 'Công thức nhân xác suất: biến cố phụ thuộc', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/general-multiplication-rule-example-dependent`),
    item(4, 'v', 'Phân tích công thức nhân xác suất', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/interpreting-general-multiplication-rule`),
    item(4, 'e', 'Áp dụng dạng tổng quát của quy tắc nhân xác suất', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/e/probability-general-multiplication`),
    item(4, 'a', 'Dạng tổng quát của quy tắc nhân', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/a/general-multiplication-rule`),
    item(4, 'v', 'Xác suất có điều kiện: đồng xu', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/dependent-probability-example-1`),
    item(4, 'v', 'Ví dụ về xác suất có điều kiện', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/dependent-probability-example-2`),
    item(4, 'e', 'Xác suất có điều kiện', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/e/dependent_probability`),
    item(4, 'e', 'Tính xác suất có điều kiện', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/e/calculating-conditional-probability`),
    item(4, 'v', 'Xác suất có điều kiện và công thức tổ hợp', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/conditional-probability-and-combinations`),
    item(4, 'quiz', 'Bài kiểm tra nhỏ 1 (Chương 4)', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/quiz/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt-quiz-1`),
    item(4, 'test', 'Bài kiểm tra lớn Chương 4 (Tinh thông)', `${C4}/x25f2cdba93ea2a96:cong-thuc-xac-suat-toan-phan-va-cong-thuc-bayes-toan-lop-12-kntt/test/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt-unit-test`),

    // ==================== THỬ THÁCH KHÓA HỌC (COURSE CHALLENGE) ====================
    item(0, 'test', 'Thử thách của khóa học Toán 12 (Tinh thông toàn khóa)', `${BASE}/test/x25f2cdba93ea2a96:course-challenge`)
  ];

  const TOAN_12_EXERCISES = ALL_COURSE_ITEMS.filter((x) => x.kind === 'e');
  const TOAN_12_VIDEOS = ALL_COURSE_ITEMS.filter((x) => x.kind === 'v');
  const TOAN_12_ARTICLES = ALL_COURSE_ITEMS.filter((x) => x.kind === 'a');
  const TOAN_12_QUIZZES_TESTS = ALL_COURSE_ITEMS.filter((x) => x.kind === 'quiz' || x.kind === 'test');
  const TOAN_12_MASTERY = ALL_COURSE_ITEMS.filter((x) => x.kind === 'e' || x.kind === 'quiz' || x.kind === 'test');

  const CHAPTER_META = [
    { chapter: 1, title: 'Chương 1: Ứng dụng đạo hàm', shortTitle: 'C1 • Đạo hàm', unitUrl: C1, unitId: 'x4fe8225a89b9385a' },
    { chapter: 2, title: 'Chương 2: Vectơ & Hệ trục Oxyz', shortTitle: 'C2 • Oxyz', unitUrl: C2, unitId: 'x4e8ef884e8e1c6c2' },
    { chapter: 3, title: 'Chương 3: Nguyên hàm & Tích phân', shortTitle: 'C3 • Tích phân', unitUrl: C3, unitId: 'xff8d2672d9111249' },
    { chapter: 4, title: 'Chương 4: Xác suất có điều kiện', shortTitle: 'C4 • Xác suất', unitUrl: C4, unitId: 'x025b6385fc731502' },
    { chapter: 0, title: 'Thử thách toàn khóa Toán 12', shortTitle: 'Toàn khóa', unitUrl: BASE, unitId: 'x25f2cdba93ea2a96' }
  ];

  /**
   * Supported Scopes:
   * - 'single_current'      : Default! Lock to current exercise/video/article
   * - 'mastery_full_toan12' : 👑 Tinh thông FULL Toán 12 (Exercises + Quizzes + Unit Tests + Course Challenge = 34 items)
   * - 'all_items_toan12'    : 🌟 Học trọn gói A-Z (46 Videos + 11 Articles + 25 Exercises + 9 Quizzes/Tests = 91 items)
   * - 'articles_toan12'     : 📖 Auto Lướt Xem Bài Ôn Tập Toán 12 (11 bài đọc lên % KAV)
   * - 'videos_toan12'       : 🎬 Auto Xem Video 100% toàn khóa Toán 12 (46 videos)
   * - 'full_toan12'         : 🎓 Giải 100% toàn bộ 25 Bài luyện tập Toán 12
   * - 'chapter_3'           : 📘 Trọn bộ Chương 3: Nguyên hàm & Tích phân (Bài tập + Quiz + Kiểm tra chương)
   * - 'chapter_1'           : 📗 Trọn bộ Chương 1: Ứng dụng đạo hàm (Bài tập + Quiz + Kiểm tra chương)
   * - 'chapter_4'           : 📙 Trọn bộ Chương 4: Xác suất có điều kiện (Bài tập + Quiz + Kiểm tra chương)
   * - 'sidebar_auto'        : 🔀 Đi tuần tự từng mục trong danh sách cột bên trái
   */
  function getPlaylistForScope(scope, currentUrl) {
    if (
      root.KAVVideoCurriculum &&
      (scope === 'current_grade_videos' ||
        scope === 'videos_all_6_12' ||
        /^videos_lop_\d+$/.test(String(scope || '')))
    ) {
      return root.KAVVideoCurriculum.getVideoPlaylist(scope, currentUrl);
    }
    switch (scope) {
      case 'mastery_full_toan12':
        return TOAN_12_MASTERY;
      case 'all_items_toan12':
        return ALL_COURSE_ITEMS;
      case 'articles_toan12':
        return TOAN_12_ARTICLES;
      case 'videos_toan12':
        return TOAN_12_VIDEOS;
      case 'full_toan12':
        return TOAN_12_EXERCISES;
      case 'chapter_1':
        return TOAN_12_MASTERY.filter((x) => x.chapter === 1);
      case 'chapter_3':
        return TOAN_12_MASTERY.filter((x) => x.chapter === 3);
      case 'chapter_4':
        return TOAN_12_MASTERY.filter((x) => x.chapter === 4);
      case 'sidebar_auto': {
        if (typeof document !== 'undefined') {
          const links = Array.from(
            document.querySelectorAll(
              '[role="group"][aria-label="Danh sách nội dung"] a[href], nav[aria-label*="Tinh thông"] a[href]'
            )
          );
          const seen = new Set();
          const dyn = [];
          for (const a of links) {
            const href = a.href;
            if (!href || seen.has(href)) continue;
            const kindM = href.match(/\/(e|v|a|quiz|test)\/([^/?#]+)/);
            if (!kindM) continue;
            seen.add(href);
            dyn.push({
              chapter: 0,
              kind: kindM[1],
              slug: kindM[2],
              title: (a.innerText || kindM[2]).replace(/\s+/g, ' ').trim(),
              url: href
            });
          }
          if (dyn.length > 0) return dyn;
        }
        return ALL_COURSE_ITEMS;
      }
      default:
        return [];
    }
  }

  function findItemIndexByUrl(playlist, currentUrl) {
    if (!Array.isArray(playlist) || playlist.length === 0 || !currentUrl) return -1;
    const cleanHref = String(currentUrl).split(/[?#]/)[0];
    const exact = playlist.findIndex((x) => x.url === cleanHref);
    if (exact !== -1) return exact;

    const kindSlug = cleanHref.match(/\/(e|v|a|quiz|test)\/([^/?#]+)/);
    if (kindSlug) {
      return playlist.findIndex((x) => x.kind === kindSlug[1] && x.slug === kindSlug[2]);
    }
    return -1;
  }

  function getNextItemInScope(scope, currentUrl) {
    const playlist = getPlaylistForScope(scope, currentUrl);
    if (playlist.length === 0) return null;
    const idx = findItemIndexByUrl(playlist, currentUrl);
    const nextIdx = idx === -1 ? 0 : (idx + 1) % playlist.length;
    return {
      item: playlist[nextIdx],
      exercise: playlist[nextIdx], // backwards compat alias
      index: nextIdx,
      total: playlist.length
    };
  }

  function getCurrentItemMeta(scope, currentUrl) {
    const playlist = getPlaylistForScope(scope === 'single_current' ? 'all_items_toan12' : scope, currentUrl);
    const idx = findItemIndexByUrl(playlist, currentUrl);
    if (idx === -1) return null;
    return {
      item: playlist[idx],
      exercise: playlist[idx],
      index: idx,
      total: playlist.length
    };
  }

  const KAVCurriculum = {
    COURSE_HOME_URL: BASE,
    DEFAULT_INTEGRATION_URL,
    CHAPTER_META,
    ALL_COURSE_ITEMS,
    TOAN_12_EXERCISES,
    TOAN_12_VIDEOS,
    TOAN_12_ARTICLES,
    TOAN_12_QUIZZES_TESTS,
    TOAN_12_MASTERY,
    getPlaylistForScope,
    findExerciseIndexByUrl: findItemIndexByUrl,
    getNextExerciseInScope: getNextItemInScope,
    getCurrentExerciseMeta: getCurrentItemMeta
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAVCurriculum;
  }
  root.KAVCurriculum = KAVCurriculum;
})(typeof globalThis !== 'undefined' ? globalThis : window);
