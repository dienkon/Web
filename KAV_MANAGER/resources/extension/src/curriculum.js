/**
 * KAV Auto Study v10.0 - Complete Tri-Grade Curriculum (Toán 10, 11, 12) + Exact Video Durations:
 *  - "Toán lớp 10 (Việt Nam)": 289 items (158v, 19a, 87e, 15 quiz, 9 unit test, 1 course challenge)
 *  - "Toán lớp 11 (Việt Nam)": 330 items (179v, 26a, 103e, 14 quiz, 7 unit test, 1 course challenge)
 *  - "Toán lớp 12 (Việt Nam)":  91 items ( 46v, 11a,  25e,  5 quiz, 3 unit test, 1 course challenge)
 * Includes Dual Full-Mastery Routes (Sequential & Leapfrog) + Smart ETA Estimator for ALL 3 grades!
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

  const VIDEO_DURATION_BY_SLUG = {"subset-strict-subset-and-superset":272,"intersection-and-union-of-sets":464,"relative-complement-or-difference-between-sets":375,"constructing-two-variable-linear-inequality-word-problem":142,"graphing-inequalities":483,"graphing-linear-inequalities-in-two-variables-example-2":183,"constraining-solutions-to-two-variable-linear-inequalities":252,"solving-two-variable-linear-inequality-word-problem":222,"analyzing-two-variable-linear-inequality":260,"interpreting-visual-linear-inequality-word-problem":299,"creating-system-of-inequalities-word-problem":240,"testing-solutions-for-a-system-of-inequalities":75,"interpreting-system-of-inequalities-in-context":265,"graphical-system-of-inequalities":336,"graphing-systems-of-inequalities-2":204,"u06-l3-t1-we3-graphing-systems-of-inequalities":585,"constraining-solutions-of-systems-of-inequalities":348,"graph-of-system-of-inequalities-word-problem":215,"basic-trigonometry-ii":731,"law-of-cosines":566,"proof-law-of-sines":394,"heron-s-formula":283,"part-1-of-proof-of-heron-s-formula":659,"part-2-of-the-proof-of-heron-s-formula":728,"inradius-perimeter-and-area":449,"area-circumradius-formula-proof":546,"law-of-cosines-example":278,"law-of-sines":358,"law-of-sines-example":334,"law-of-cosines-missing-angle":401,"law-of-cosines-word-problem":360,"vector-representations-example":156,"equivalent-vectors-examples":397,"representing-quantities-with-vectors":166,"interpreting-statements-about-vectors":158,"parallelogram-rule-for-vector-addition":140,"mag-vec-sums":330,"subtracting-vectors-with-parallelogram-rule":166,"subtracting-vectors-exercise-example":104,"visually-adding-and-subtracting-vectors":382,"vector-component-in-direction":536,"vector-introduction-linear-algebra":349,"introduction-to-vector-components":316,"example-finding-components-of-a-vector":198,"example-comparing-x-components-of-vectors":175,"intro-unit-vector-notation":479,"unit-vector-intro":302,"example-calcuating-magnitude-of-vector-from-graph":218,"finding-vector-magnitude-from-components":186,"vector-magnitude-from-initial-and-terminal-points":323,"adding-and-subtracting-vectors":462,"adding-vectors":432,"mag-dir-vec-sums":562,"understanding-multiplying-vectors-by-scalars":342,"scaling-unit-vector":173,"combined-vector-operations-example":359,"examples-from-understanding-scalar-multiplication-exercise":293,"multiplying-vector-by-scalar":344,"defining-the-angle-between-vectors":1511,"the-dot-product":633,"reporting-measurements":363,"statistics-intro-mean-median-and-mode":534,"mean-median-and-mode":235,"using-mean-to-find-missing-value":303,"median-histogram":148,"comparing-means-and-medians":389,"comparing-distribution-means":469,"impact-on-median-and-mean-when-removing-lowest-value-example":337,"impact-on-median-and-mean-when-increasing-highest-value":256,"range-variance-and-standard-deviation-as-measures-of-dispersion":754,"median-and-range-puzzle":415,"calculating-interquartile-range-iqr":372,"variance-of-a-population":485,"sample-variance":638,"population-standard-deviation":485,"visual-standard-deviation":229,"mean-and-standard-deviation-versus-median-and-iqr":479,"what-is-a-function":477,"recognizing-functions-example-1":91,"recognizing-functions-example-5":203,"graphical-relations-and-functions":247,"recognizing-functions-example-2":100,"domain-of-a-function-intro":405,"determine-values-domain":297,"find-domain-function":265,"range-of-a-function":399,"domain-of-a-modeling-function-example-1":139,"domain-of-a-modeling-function-example-3":334,"domain-of-a-modeling-function-example-2":154,"domain-and-range-from-graphs":214,"understanding-function-notation-example-2":44,"evaluating-a-function-expression":83,"finding-input-given-function-output-formula":100,"matching-function-input-to-output-with-graph":67,"different-inputs-giving-same-value-for-function":108,"increasing-decreasing-positive-and-negative-intervals":356,"understanding-function-notation-example-3":133,"interpreting-function-notation-example-1":204,"interpreting-function-notation-example-2":156,"graphing-a-parabola-using-roots-and-vertex":281,"parabolas-intro":494,"finding-features-of-quadratic-functions":503,"rewriting-a-quadratic-function-to-find-roots-and-vertex":509,"quadratic-functions-2":442,"ex3-completing-the-square":340,"interpret-parabola-context":154,"interpret-a-quadratic-graph":157,"application-problem-with-quadratic-formula":353,"quadratic-inequality-example":461,"quadratic-inequality-example-2":474,"quadratic-inequalities-visual-explanation":593,"quadratic-inequality-word-problem":600,"solving-square-root-equations-w-no-solution":239,"extraneous-solutions-to-radical-equations":670,"extraneous-solutions-of-radical-equations":323,"solving-radical-equations":191,"solving-square-root-equations-w-two-solutions":329,"plotting-x-y-relationships":269,"converting-from-slope-intercept-to-standard-form":309,"distance-between-a-point-and-a-line":332,"writing-standard-equation-of-circle":340,"center-and-radius-of-circle-from-graph":230,"radius-and-center-for-a-circle-equation-in-standard-form":231,"completing-the-square-to-write-equation-in-standard-form-of-a-circle":260,"graphing-circles-from-features":129,"graphing-a-circle-from-standard-equation":314,"permutation-formula":455,"zero-factorial-or-0":290,"factorial-and-counting-seat-arrangements":333,"possible-three-letter-words":339,"permutations-and-combinations-1":225,"permutations-and-combinations-2":139,"introduction-to-combinations":378,"combination-formula":677,"handshaking-combinations":449,"permutations-and-combinations-3":462,"binomial-theorem":795,"coefficient-in-binomial-expansion":521,"compound-sample-spaces":550,"counting-pot-and-flower-scenarios":155,"events-and-outcomes-2":315,"events-and-outcomes-3":129,"probability-from-compound-sample-space":303,"tree-diagram-to-count-outcomes":271,"probability-using-combinations":550,"probability-permutations-combinations-taste-testing":226,"probability-combinations-choosing-groups":219,"probability-combinations-example-choosing-cards":149,"probability-of-dependent-events":143,"probability-of-dependent-events-2":651,"exactly-three-heads-in-five-flips":411,"generalizing-with-binomial-coefficients-bit-advanced":700,"permutations-and-combinations-4":310,"mega-millions-jackpot-probability":330,"proof-by-induction":563,"alternate-proof-to-induction-for-integer-sum":212,"pascals-triangle-binomial-theorem":500,"binomial-theorem-intuition":246,"introduction-to-radians":651,"radian-and-degree-conversion-practice":432,"we-converting-radians-to-degrees":200,"we-converting-degrees-to-radians":422,"unit-circle-definition-of-trig-functions-1":544,"cosine-sine-and-tangent-of-6-and-3":528,"solving-triangle-unit-circle":474,"trigonometry-unit-circle-symmetry":478,"tan-symmetries-unit-circle":435,"trig-angle-rotations":373,"trigonometry-identity-review-fun":667,"iit-jee-trigonometry-problem-1":913,"cosine-angle-addition-2":434,"trigonometric-system-example":662,"we-graph-domain-and-range-of-sine-function":562,"tangent-graph":612,"we-graphs-of-sine-and-cosine-functions":667,"tan-periodicity":242,"sine-solutions":370,"we-graph-of-cosine-function":318,"sine-equation-algebraic-solution-set":336,"cosine-equation-algebraic-solution-set":373,"cosine-equation-solution-set-in-an-interval":382,"explicit-and-recursive-definitions-of-sequences":498,"arithmetic-sequences":427,"explicit-formulas-for-arithmetic-sequences":377,"recursive-formula-for-arithmetic-sequence":186,"recursive-formulas-for-arithmetic-sequences":368,"extending-arithmetic-sequences":67,"using-arithmetic-sequences-formulas":218,"finding-the-100th-term-in-a-sequence":357,"using-recursive-formula-for-arithmetic-sequence":172,"sigma-notation-sum":267,"sum-of-arithmetic-sequence-arithmetic-series":236,"formula-for-arithmetic-series":467,"evaluating-arithmetic-sum-example":407,"evaluating-finite-arithmetic-series":422,"finding-sum-from-recursive-definition-of-sequence":321,"geometric-sequence":279,"explicit-and-recursive-formulas-for-geometric-sequences":338,"converting-an-explicit-function-to-a-recursive-function":390,"extending-geometric-sequences":134,"using-explicit-formulas-of-geometric-sequences":97,"using-recursive-formulas-of-geometric-sequences":226,"geometric-series-introduction":268,"series-as-sum-of-sequence":173,"deriving-formula-for-sum-of-finite-geometric-series":435,"example-finding-sum-of-finite-geometric-series":168,"three-examples-of-evaluating-finite-geometric-series":415,"geometric-sequences-introduction":645,"geo-series-word-problem-swing":352,"geo-series-word-problem-hike":390,"geometric-series-word-problem":483,"geometric-series-sum-to-figure-out-mortgage-payments":1056,"repeating-decimal-geometric-series":482,"bouncing-ball-distance":310,"introduction-to-limits-hd":692,"limit-properties":308,"limit-by-substitution":127,"limits-from-graphs":361,"one-sided-limits-from-graphs":551,"one-sided-limits-from-graphs-asymptote":147,"limits-of-combined-functions-piecewise":253,"limits-of-piecewise-functions":229,"limit-at-a-point-of-discontinuity":380,"limit-of-piecewise-function-that-is-defined":239,"connecting-limits-and-graphical-behavior":303,"introduction-to-limits-at-infinity":166,"functions-with-same-limit-at-inifinity":226,"limits-at-positive-and-negative-infinity":247,"more-limits-at-infinity":273,"limits-with-two-horizontal-asymptotes":314,"limit-at-infinity-of-rational-expression-with-radical-even":217,"introduction-to-infinite-limits":263,"unbounded-limits-algebraic-1":303,"unbounded-limits-algebraic-2":377,"unbounded-limits":152,"flow-chart-of-limit-strategies":751,"limit-example-1":344,"limits-by-rationalizing":572,"limits-to-define-continuity":674,"continuity-at-a-point":496,"functions-continuous-on-specific-numbers":262,"continuity-at-a-point-graphically":439,"continuity-over-an-interval":540,"functions-continuous-on-all-numbers":197,"negative-exponent-intuition":278,"basic-fractional-exponents":300,"multiplying-and-dividing-powers-with-integer-exponents":264,"powers-of-products-and-quotients-integer-exponents":404,"fractional-exponents-with-numerators-other-than-1":354,"negative-fractional-exponent-examples":182,"simplifying-with-exponent-properties":171,"subtracting-and-simplifying-radicals":345,"simplifying-rational-exponent-expressions-advanced":367,"rewriting-roots-as-rational-exponents":259,"logarithms":422,"exponential-to-logarithmic-form":102,"introduction-to-logarithm-properties":556,"proof-log-a-log-b-log-ab":428,"fancier-logarithm-expressions":260,"rewriting-logarithmic-expressions-change-of-base":403,"sum-of-logarithms-with-same-base":304,"using-multiple-logarithm-properties-to-simplify":130,"logarithm-of-a-power":289,"change-of-base-formula":452,"e-through-compound-interest":698,"exponential-growth-functions":461,"initial-value-and-common-ratio-of-exponential-functions":327,"interpreting-exponential-expression-word-problem":165,"exponential-vs-linear-growth":185,"exponential-vs-linear-models":206,"linear-exponential-models":208,"exponential-expressions-word-problems-algebraic":216,"graphs-of-exponential-growth":261,"graphing-exponential-functions":332,"logarithmic-function-graphs":388,"graphing-logarithmic-functions":550,"word-problem-solving-exponential-growth-and-decay":441,"comparing-exponential-logarithmic-functions":342,"plotting-exponential-logarithm":250,"solving-for-a-fractional-exponent":242,"solving-exponential-equations-with-exponent-properties":296,"solving-exponential-equations-with-exponent-properties-advanced":422,"exponential-equation":171,"solve-exponentials":312,"solving-logarithmic-equations":253,"solving-logarithmic-equations_dup_1":208,"pythagoriean-theorem-in-3d":356,"describing-subsets-of-sample-spaces-exercise":344,"independent-events-1":159,"addition-rule-for-probability":643,"probability-with-playing-cards-and-venn-diagrams":602,"independent-events-2":284,"frequency-probability-and-unfair-coins":538,"general-multiplication-example-independent":149,"compound-probability-of-independent-events":360,"getting-at-least-one-heads":560,"independent-events-3":148,"birthday-probability-problem":796,"lebron-asks-about-the-chances-of-making-10-free-throws":425,"lebron-asks-about-free-throws-versus-three-pointers":347,"getting-exactly-two-heads-combinatorics":600,"probability-and-combinations-part-2":636,"newton-leibniz-and-usain-bolt":547,"derivative-as-a-concept":436,"calculus-derivatives-1-new-hd-version":943,"derivative-as-slope-of-curve":370,"calculus-derivatives-2-new-hd-version":508,"calculus-derivatives-2-5-new-hd-version":665,"alternate-form-of-the-derivative":293,"derivative-as-slope-of-tangent-line":453,"formal-and-alternate-form-of-the-derivative-for-ln-x":346,"power-rule":234,"power-rule-with-rewriting":264,"derivative-properties-and-polynomial-derivatives":593,"differentiating-polynomials-example":399,"differentiating-linear-functions":286,"negative-powers-differentiation":289,"derivative-properties-example":540,"rational-functions-differentiation":404,"quotient-rule-example":351,"recognizing-compositions-of-functions":493,"chain-rule-introduction":307,"common-chain-rule-misunderstandings":408,"chain-rule-definition-and-example":331,"radical-functions-differentiation":355,"derivatives-of-sinx-and-cosx":221,"sine-and-cosine-differentiation":314,"derivatives-of-tanx-and-cotx":278,"derivative-of-ex":182,"derivative-of-lnx":123,"applying-the-product-rule-for-derivatives":160,"product-rule-example-mixed-implicit-explicit":190,"product-rule-example-implicit":189,"quotient-rule":233,"second-derivatives":147,"finding-second-derivative-implicit":287,"evaluating-second-derivative-implicit":290,"finding-increasing-interval-given-derivative":360,"increasing-decreasing-intervals-given-the-function":318,"relative-minima-maxima":330,"testing-critical-points-for-local-extrema":325,"finding-critical-numbers":351,"finding-relative-maximum-example":469,"analyzing-mistakes-when-finding-extrema-1":273,"analyzing-mistakes-when-finding-extrema-2":282,"extreme-value-theorem":478,"using-extreme-value-theorem":416,"absolute-extrema-on-entire-domain":564,"vertical-asymptote-natural-log":420,"analyzing-a-function-with-its-derivative":582,"representing-points-in-3d":399,"antiderivatives-and-indefinite-integrals":223,"indefinite-integrals-of-x-raised-to-a-power":348,"antiderivative-of-hairier-expression":376,"basic-trig-and-exponential-antiderivatives":244,"finding-constant-of-integration-exponential":188,"finding-constant-of-integration-rational":264,"connecting-the-first-and-second-fundamental-theorems-of-calculus":285,"integrating-scaled-function":321,"integrating-function-sums":406,"breaking-integral-interval":186,"reverse-power-rule-for-definite-integrals":254,"definite-integral-of-sine-based-function":300,"evaluating-definite-integral-with-power-rule":305,"definite-integral-involving-natural-log":447,"definite-integrals-of-piecewise-functions":374,"definite-integral-of-absolute-value":413,"negative-definite-integrals":324,"evaluating-function-defined-by-integral":445,"merging-definite-integrals-over-adjacent-intervals":242,"definite-integrals-with-area-formulas":257,"evaluating-definite-integral-from-graph":211,"evaluating-simple-definite-integral":354,"introduction-to-dependent-probability":398,"independent-dependent-probability":408,"analyzing-dependent-probability":570,"calculating-conditional-probability":403,"monty-hall-problem":443,"general-multiplication-rule-example-dependent":159,"interpreting-general-multiplication-rule":291,"dependent-probability-example-1":541,"dependent-probability-example-2":394,"conditional-probability-and-combinations":1012};

  function item(chapter, kind, title, pathSuffix, durationSec) {
    const url = pathSuffix.startsWith('http') ? pathSuffix : `${pathSuffix}`;
    const slugMatch = url.match(/\/(?:e|v|a|quiz|test)\/([^/?#]+)/);
    const slug = slugMatch ? slugMatch[1] : url;
    const obj = {
      chapter,
      kind, // 'v' | 'a' | 'e' | 'quiz' | 'test'
      slug,
      title,
      url
    };
    if (kind === 'v') {
      obj.durationSec = Number(durationSec) || VIDEO_DURATION_BY_SLUG[slug] || 0;
    }
    return obj;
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
  // 1. Default Full Toán 12: Strictly chapter-by-chapter small exercises -> quizzes -> unit tests (33 items, NO premature Course Challenge!)
  const TOAN_12_MASTERY_SEQUENTIAL = ALL_COURSE_ITEMS.filter(
    (x) => x.chapter > 0 && (x.kind === 'e' || x.kind === 'quiz' || x.kind === 'test')
  );
  // 2. Leapfrog (Nhảy cóc) Full Toán 12: Straight into Unit Quizzes -> Unit Tests per chapter (8 tests: C1 Q1,Q2,T -> C3 Q1,Q2,T -> C4 Q1,T!)
  const TOAN_12_MASTERY_LEAPFROG = ALL_COURSE_ITEMS.filter(
    (x) => x.chapter > 0 && (x.kind === 'quiz' || x.kind === 'test')
  );
  const TOAN_12_COURSE_CHALLENGE = ALL_COURSE_ITEMS.filter(
    (x) => x.chapter === 0 && x.kind === 'test'
  );

  // Map each Quiz slug -> regular exercises (/e/) covered by that quiz, and each chapter -> exercises
  const QUIZ_COVERED_EXERCISES = {};
  const CHAPTER_EXERCISES = {};
  {
    let pendingExSlugs = [];
    let prevChapter = -1;
    for (const it of ALL_COURSE_ITEMS) {
      if (it.chapter <= 0) continue;
      if (it.chapter !== prevChapter) {
        pendingExSlugs = [];
        prevChapter = it.chapter;
      }
      if (!CHAPTER_EXERCISES[it.chapter]) CHAPTER_EXERCISES[it.chapter] = [];
      if (it.kind === 'e') {
        pendingExSlugs.push(it.slug);
        CHAPTER_EXERCISES[it.chapter].push(it.slug);
      } else if (it.kind === 'quiz') {
        QUIZ_COVERED_EXERCISES[it.slug] = [...pendingExSlugs];
        pendingExSlugs = [];
      }
    }
  }


  // =========================================================================
  // TOÁN LỚP 11 (VIỆT NAM) — COMPLETE 330-ITEM CURRICULUM (10 CHAPTERS)
  // 179 Videos + 26 Articles + 103 Exercises + 14 Quizzes + 7 Unit Tests + 1 Course Challenge
  // =========================================================================
  const T11_BASE = 'https://vi.khanacademy.org/math/toan-lop-11-viet-nam';
  const T11_C1 = `${T11_BASE}/xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt`;
  const T11_C2 = `${T11_BASE}/xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt`;
  const T11_C3 = `${T11_BASE}/xe94abefcd88472f9:cac-so-dac-trung-do-xu-the-trung-tam-cua-mau-so-lieu-ghep-nhom-toan-lop-11-kntt`;
  const T11_C4 = `${T11_BASE}/xe94abefcd88472f9:quan-he-song-song-trong-khong-gian-toan-lop-11-kntt`;
  const T11_C5 = `${T11_BASE}/xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt`;
  const T11_C6 = `${T11_BASE}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt`;
  const T11_C7 = `${T11_BASE}/xe94abefcd88472f9:quan-he-vuong-goc-trong-khong-gian-toan-lop-11-kntt`;
  const T11_C8 = `${T11_BASE}/xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt`;
  const T11_C9 = `${T11_BASE}/xe94abefcd88472f9:dao-ham-toan-lop-11-kntt`;
  const T11_C10 = `${T11_BASE}/xe94abefcd88472f9:chuyen-de-1-phep-bien-hinh-trong-mat-phang-toan-lop-11-kntt`;

  const TOAN_11_DEFAULT_EXERCISE_URL =
    `${T11_C1}/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/e/degrees_to_radians`;

  function item11(chapter, kind, title, pathSuffix, durationSec) {
    const it = item(chapter, kind, title, pathSuffix, durationSec);
    it.grade = 11;
    return it;
  }

  const TOAN_11_ALL_ITEMS = [
    // ==================== TOÁN 11 — CHƯƠNG 1: HÀM SỐ LƯỢNG GIÁC VÀ PHƯƠNG TRÌNH LƯỢNG GIÁC ====================
    item11(1, "v", "Giới thiệu về rađian", `${T11_C1}/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/introduction-to-radians`),
    item11(1, "v", "Rađian và độ", `${T11_C1}/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/radian-and-degree-conversion-practice`),
    item11(1, "v", "Đổi đơn vị rađian sang độ", `${T11_C1}/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/we-converting-radians-to-degrees`),
    item11(1, "v", "Đổi đơn vị độ sang rađian", `${T11_C1}/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/we-converting-degrees-to-radians`),
    item11(1, "v", "Đường tròn đơn vị", `${T11_C1}/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/unit-circle-definition-of-trig-functions-1`),
    item11(1, "v", "Cos, sin và tan góc π/6 và π/3", `${T11_C1}/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/cosine-sine-and-tangent-of-6-and-3`),
    item11(1, "v", "Giá trị lượng giác của góc π/4", `${T11_C1}/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/solving-triangle-unit-circle`),
    item11(1, "v", "Giá trị lượng giác sin và cos của các góc có liên quan đặc biệt", `${T11_C1}/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/trigonometry-unit-circle-symmetry`),
    item11(1, "v", "Giá trị lượng giác tan của các góc có liên quan đặc biệt", `${T11_C1}/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/tan-symmetries-unit-circle`),
    item11(1, "v", "Giá trị lượng giác của hai góc hơn kém nhau π/2", `${T11_C1}/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/trig-angle-rotations`),
    item11(1, "e", "Rađian và độ", `${T11_C1}/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/e/degrees_to_radians`),
    item11(1, "e", "Đường tròn đơn vị", `${T11_C1}/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/e/unit-circle`),
    item11(1, "e", "Đường tròn đơn vị (đơn vị rađian)", `${T11_C1}/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/e/unit-circle-with-radians`),
    item11(1, "e", "Giá trị lượng giác của góc π/6, π/4 và π/3", `${T11_C1}/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/e/trig-values-of-6-4-and-3`),
    item11(1, "e", "Giá trị lượng giác của các góc có liên quan đặc biệt (liên hệ từ phép đối xứng trục và phép quay)", `${T11_C1}/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/e/trig-identities-from-reflections-and-rotations`),
    item11(1, "e", "Giá trị lượng giác của các góc đặc biệt", `${T11_C1}/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/e/trigonometric-functions-of-special-angles`),
    item11(1, "quiz", "Bài kiểm tra nhỏ 1", `${T11_C1}/quiz/xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt-quiz-1`),
    item11(1, "v", "Các phép biến đổi lượng giác", `${T11_C1}/xe94abefcd88472f9:cong-thuc-luong-giac-toan-lop-11-kntt/v/trigonometry-identity-review-fun`),
    item11(1, "v", "Bài toán thực tiễn về giá trị lượng giác", `${T11_C1}/xe94abefcd88472f9:cong-thuc-luong-giac-toan-lop-11-kntt/v/iit-jee-trigonometry-problem-1`),
    item11(1, "v", "Bài toán thực tiễn về lượng giác: côsin của tổng hai góc", `${T11_C1}/xe94abefcd88472f9:cong-thuc-luong-giac-toan-lop-11-kntt/v/cosine-angle-addition-2`),
    item11(1, "v", "Bài toán thực tiễn về giá trị lượng giác: hệ phương trình", `${T11_C1}/xe94abefcd88472f9:cong-thuc-luong-giac-toan-lop-11-kntt/v/trigonometric-system-example`),
    item11(1, "v", "Đồ thị hàm số y=sinx", `${T11_C1}/xe94abefcd88472f9:ham-so-luong-giac-toan-lop-11-kntt/v/we-graph-domain-and-range-of-sine-function`),
    item11(1, "v", "Đồ thị hàm số y=tanx", `${T11_C1}/xe94abefcd88472f9:ham-so-luong-giac-toan-lop-11-kntt/v/tangent-graph`),
    item11(1, "v", "Giao điểm của đồ thị hàm số y=sinx và y=cosx", `${T11_C1}/xe94abefcd88472f9:ham-so-luong-giac-toan-lop-11-kntt/v/we-graphs-of-sine-and-cosine-functions`),
    item11(1, "v", "Tính tuần hoàn của hàm số y=tanx", `${T11_C1}/xe94abefcd88472f9:ham-so-luong-giac-toan-lop-11-kntt/v/tan-periodicity`),
    item11(1, "v", "Giải phương trình có dạng sinx=d", `${T11_C1}/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/v/sine-solutions`),
    item11(1, "v", "Tìm số đo góc θ khi biết cosθ và đồ thị", `${T11_C1}/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/v/we-graph-of-cosine-function`),
    item11(1, "v", "Tập nghiệm của phương trình sinx", `${T11_C1}/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/v/sine-equation-algebraic-solution-set`),
    item11(1, "v", "Tập nghiệm của phương trình cosx", `${T11_C1}/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/v/cosine-equation-algebraic-solution-set`),
    item11(1, "v", "Tìm nghiệm của phương trình cos trong một đoạn", `${T11_C1}/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/v/cosine-equation-solution-set-in-an-interval`),
    item11(1, "a", "Phương trình lượng giác", `${T11_C1}/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/a/trigonometric-equations-review`),
    item11(1, "e", "Giải phương trình đối với sin hoặc cos (cơ bản)", `${T11_C1}/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/e/solve-basic-sinusoidal-equations`),
    item11(1, "e", "Giải phương trình đối với sin hoặc cos", `${T11_C1}/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/e/solve-advanced-sinusoidal-equations`),
    item11(1, "quiz", "Bài kiểm tra nhỏ 2", `${T11_C1}/quiz/xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt-quiz-2`),
    item11(1, "test", "Bài kiểm tra lớn", `${T11_C1}/test/xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt-unit-test`),
    // ==================== TOÁN 11 — CHƯƠNG 2: DÃY SỐ, CẤP SỐ CỘNG VÀ CẤP SỐ NHÂN ====================
    item11(2, "v", "Giới thiệu về dãy số", `${T11_C2}/xe94abefcd88472f9:day-so-toan-lop-11-kntt/v/explicit-and-recursive-definitions-of-sequences`),
    item11(2, "v", "Giới thiệu về cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/arithmetic-sequences`),
    item11(2, "a", "Giới thiệu về các công thức của cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/a/using-formulas-of-arithmetic-sequences`),
    item11(2, "v", "Tìm công thức số hạng tổng quát của cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/explicit-formulas-for-arithmetic-sequences`),
    item11(2, "a", "Tìm công thức số hạng tổng quát của cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/a/writing-explicit-formulas-for-arithmetic-sequences`),
    item11(2, "v", "Viết hệ thức truy hồi của cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/recursive-formula-for-arithmetic-sequence`),
    item11(2, "a", "Viết hệ thức truy hồi của cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/a/writing-recursive-formulas-for-arithmetic-sequences`),
    item11(2, "v", "Tìm công thức truy hồi dựa vào công thức số hạng tổng quát của cấp số cộng và ngược lại", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/recursive-formulas-for-arithmetic-sequences`),
    item11(2, "a", "Tìm công thức truy hồi dựa vào công thức số hạng tổng quát của cấp số cộng và ngược lại", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/a/converting-recursive-and-explicit-formulas-of-arithmetic-sequences`),
    item11(2, "a", "Giới thiệu về cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/a/introduction-to-arithmetic-sequences`),
    item11(2, "v", "Tìm số hạng trong cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/extending-arithmetic-sequences`),
    item11(2, "a", "Ôn tập cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/a/arithmetic-sequences-review`),
    item11(2, "v", "Tìm số hạng trong cấp số cộng bằng công thức", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/using-arithmetic-sequences-formulas`),
    item11(2, "v", "Bài toán thực tiễn về cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/finding-the-100th-term-in-a-sequence`),
    item11(2, "v", "Bài toán thực tiễn: Tìm số hạng của cấp số cộng bằng hệ thức truy hồi", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/using-recursive-formula-for-arithmetic-sequence`),
    item11(2, "v", "Ký hiệu tổng xích ma", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/sigma-notation-sum`),
    item11(2, "v", "Giới thiệu về tổng n số hạng đầu tiên của cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/sum-of-arithmetic-sequence-arithmetic-series`),
    item11(2, "v", "Công thức tính n số hạng đầu tiên của cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/formula-for-arithmetic-series`),
    item11(2, "v", "Bài toán luyện tập tính n số hạng đầu tiên của cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/evaluating-arithmetic-sum-example`),
    item11(2, "v", "Tính tổng n số hạng đầu tiên của cấp số cộng (cho bằng kí hiệu xích ma)", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/evaluating-finite-arithmetic-series`),
    item11(2, "v", "Bài toán luyện tập tính tổng n số hạng đầu tiên của cấp số cộng (cho bằng hệ thức truy hồi)", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/finding-sum-from-recursive-definition-of-sequence`),
    item11(2, "a", "Luyện tập về cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/a/evaluating-arithmetic-series-worksheet`),
    item11(2, "e", "Viết tiếp các cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/e/arithmetic_sequences_1`),
    item11(2, "e", "Tìm công thức số hạng tổng quát của cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/e/explicit-formulas-for-arithmetic-sequences`),
    item11(2, "e", "Viết hệ thức truy hồi của cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/e/recursive-formulas-for-arithmetic-sequences`),
    item11(2, "e", "Tìm công thức truy hồi dựa vào công thức số hạng tổng quát của cấp số cộng và ngược lại", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/e/explicit-and-recursive-formulas-of-arithmetic-sequences`),
    item11(2, "e", "Áp dụng các công thức cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/e/arithmetic_sequences_2`),
    item11(2, "e", "Giới thiệu ký hiệu của tổng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/e/evaluating-basic-sigma-notation`),
    item11(2, "e", "Tổng các số hạng của cấp số cộng", `${T11_C2}/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/e/arithmetic_series`),
    item11(2, "quiz", "Bài kiểm tra nhỏ 1", `${T11_C2}/quiz/xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt-quiz-1`),
    item11(2, "v", "Ôn tập về cấp số nhân", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geometric-sequence`),
    item11(2, "v", "Công thức tổng quát và hệ thức truy hồi của cấp số nhân", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/explicit-and-recursive-formulas-for-geometric-sequences`),
    item11(2, "v", "Tìm công thức truy hồi dựa vào công thức số hạng tổng quát của cấp số nhân và ngược lại", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/converting-an-explicit-function-to-a-recursive-function`),
    item11(2, "v", "Tìm số hạng trong cấp số nhân", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/extending-geometric-sequences`),
    item11(2, "v", "Tìm số hạng của cấp số nhân khi biết công thức số hạng tổng quát", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/using-explicit-formulas-of-geometric-sequences`),
    item11(2, "v", "Tìm số hạng của cấp số nhân được cho bằng hệ thưc truy hồi", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/using-recursive-formulas-of-geometric-sequences`),
    item11(2, "a", "Ôn tập cấp số nhân", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/a/geometric-sequences-review`),
    item11(2, "v", "Viết tổng n số hạng đầu tiên của cấp số nhân bằng ký hiệu xích-ma", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geometric-series-introduction`),
    item11(2, "v", "Giới thiệu tổng n số hạng đầu tiên của cấp số nhân", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/series-as-sum-of-sequence`),
    item11(2, "v", "Công thức tính tổng n số hạng đầu tiên của cấp số nhân", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/deriving-formula-for-sum-of-finite-geometric-series`),
    item11(2, "v", "Tính tổng n số hạng đầu tiên của cấp số nhân cho bằng ký hiệu xích ma", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/example-finding-sum-of-finite-geometric-series`),
    item11(2, "v", "Ví dụ tổng n số hạng đầu tiên của cấp số nhân", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/three-examples-of-evaluating-finite-geometric-series`),
    item11(2, "v", "Giới thiệu về cấp số nhân", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geometric-sequences-introduction`),
    item11(2, "v", "Bài toán tính tổng n số hạng đầu tiên của cấp số nhân: xích đu", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geo-series-word-problem-swing`),
    item11(2, "v", "Bài toán thực tiễn về tổng n số hạng đầu của cấp số nhân: đi bộ", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geo-series-word-problem-hike`),
    item11(2, "v", "Bài toán thực tiễn về tổng các số hạng của cấp số nhân hữu hạn: mạng xã hội", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geometric-series-word-problem`),
    item11(2, "v", "Bài toán thực tiễn về tổng các số hạng của cấp số nhân: vay thế chấp", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geometric-series-sum-to-figure-out-mortgage-payments`),
    item11(2, "e", "Công thức số hạng tổng quát của cấp số nhân", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/e/sequences-as-functions`),
    item11(2, "e", "Công thức truy hồi của cấp số nhân", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/e/recursive-formulas-for-geometric-sequences`),
    item11(2, "e", "Tìm công thức truy hồi dựa vào công thức số hạng tổng quát của cấp số nhân và ngược lại", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/e/explicit-and-recursive-formulas-of-geometric-sequences`),
    item11(2, "e", "Tìm số hạng tiếp theo của cấp số nhân", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/e/geometric_sequences_1`),
    item11(2, "e", "Tìm số hạng tiếp theo của cấp số nhân gồm số âm và phân số", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/e/extend-geometric-sequences-negatives-fractions`),
    item11(2, "e", "Vận dụng các công thức của cấp số nhân", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/e/geometric_sequences_2`),
    item11(2, "e", "Công thức tính n số hạng đầu tiên của cấp số nhân", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/e/geometric-series-formula`),
    item11(2, "e", "Tổng các số hạng của cấp số nhân hữu hạn", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/e/geometric-series--1`),
    item11(2, "e", "Các bài toán thực tiễn về cấp số nhân", `${T11_C2}/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/e/geometric-series`),
    item11(2, "quiz", "Bài kiểm tra nhỏ 2", `${T11_C2}/quiz/xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt-quiz-2`),
    item11(2, "test", "Bài kiểm tra lớn", `${T11_C2}/test/xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt-unit-test`),
    // ==================== TOÁN 11 — CHƯƠNG 3: CÁC SỐ ĐẶC TRƯNG ĐO XU THẾ TRUNG TÂM CỦA MẪU SỐ LIỆU GHÉP NHÓM ====================
    item11(3, "e", "Số trung bình cộng của mẫu số liệu ghép nhóm", `${T11_C3}/xe94abefcd88472f9:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-11-kntt/e/mean-of-grouped-data`),
    item11(3, "e", "Trung vị của mẫu số liệu ghép nhóm", `${T11_C3}/xe94abefcd88472f9:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-11-kntt/e/median-of-grouped-data`),
    item11(3, "e", "Mốt của mẫu số liệu ghép nhóm", `${T11_C3}/xe94abefcd88472f9:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-11-kntt/e/mode-of-grouped-data`),
    item11(3, "quiz", "Bài kiểm tra nhỏ 1", `${T11_C3}/quiz/xe94abefcd88472f9:cac-so-dac-trung-do-xu-the-trung-tam-cua-mau-so-lieu-ghep-nhom-toan-lop-11-kntt-quiz-1`),
    item11(3, "test", "Bài kiểm tra lớn", `${T11_C3}/test/xe94abefcd88472f9:cac-so-dac-trung-do-xu-the-trung-tam-cua-mau-so-lieu-ghep-nhom-toan-lop-11-kntt-unit-test`),
    // ==================== TOÁN 11 — CHƯƠNG 4: QUAN HỆ SONG SONG TRONG KHÔNG GIAN ====================
    item11(4, "e", "Điểm, đường thẳng và mặt phẳng", `${T11_C4}/xe94abefcd88472f9:duong-thang-va-mat-phang-trong-khong-gian-toan-lop-11-kntt/e/points_lines_and_planes`),
    // ==================== TOÁN 11 — CHƯƠNG 5: GIỚI HẠN. HÀM SỐ LIÊN TỤC ====================
    item11(5, "v", "Bài toán tính tổng của cấp số nhân lùi vô hạn", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-day-so-toan-lop-11-kntt/v/repeating-decimal-geometric-series`),
    item11(5, "v", "Bài toán thực tiễn về tổng cấp số nhân lùi vô hạn: bóng nảy", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-day-so-toan-lop-11-kntt/v/bouncing-ball-distance`),
    item11(5, "e", "Cấp số nhân lùi vô hạn", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-day-so-toan-lop-11-kntt/e/geometric-series-of-constants`),
    item11(5, "v", "Giới hạn của hàm số", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/introduction-to-limits-hd`),
    item11(5, "a", "Giới hạn của hàm số", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/a/limits-intro`),
    item11(5, "v", "Các phép toán trên giới hạn hữu hạn của hàm số", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-properties`),
    item11(5, "v", "Tìm giới hạn hữu hạn của hàm số tại một điểm", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-by-substitution`),
    item11(5, "v", "Ước lượng giới hạn hàm số khi biết đồ thị", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-from-graphs`),
    item11(5, "a", "Ước lượng giới hạn hàm số khi biết đồ thị", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/a/approximating-limit-values-from-a-graph`),
    item11(5, "v", "Tính giới hạn một bên của hàm số từ đồ thị", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/one-sided-limits-from-graphs`),
    item11(5, "v", "Tính giới hạn một bên của hàm số từ đồ thị (ví dụ 2)", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/one-sided-limits-from-graphs-asymptote`),
    item11(5, "v", "Tính tổng giới hạn của các hàm số được cho bởi nhiều công thức", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-of-combined-functions-piecewise`),
    item11(5, "v", "Tính giới hạn của hàm số xác định theo từng khoảng", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-of-piecewise-functions`),
    item11(5, "v", "Giới hạn của hàm số xác định theo từng khoảng: giá trị tuyệt đối", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-at-a-point-of-discontinuity`),
    item11(5, "v", "Bài tập: tính giới hạn của hàm số cho bởi nhiều công thức", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-of-piecewise-function-that-is-defined`),
    item11(5, "v", "Mối liên hệ giữa đồ thị hàm số và giới hạn", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/connecting-limits-and-graphical-behavior`),
    item11(5, "v", "Giới thiệu về giới hạn hữu hạn của hàm số tại vô cực", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/introduction-to-limits-at-infinity`),
    item11(5, "v", "Những hàm số có cùng giới hạn hữu hạn tại vô cực", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/functions-with-same-limit-at-inifinity`),
    item11(5, "v", "Giới hạn hữu hạn của hàm số tại vô cực (phần 1)", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-at-positive-and-negative-infinity`),
    item11(5, "v", "Giới hạn hữu hạn của hàm số tại vô cực (Phần 2)", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/more-limits-at-infinity`),
    item11(5, "v", "Giới hạn hữu hạn tại vô cực của hàm số chứa căn thức (bậc lẻ)", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-with-two-horizontal-asymptotes`),
    item11(5, "v", "Giới hạn hữu hạn tại vô cực của hàm số chứa căn thức (bậc chẵn)", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-at-infinity-of-rational-expression-with-radical-even`),
    item11(5, "v", "Giới thiệu về giới hạn vô cực của hàm số tại một điểm", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/introduction-to-infinite-limits`),
    item11(5, "v", "Phân tích giới hạn vô cực của hàm số tại một điểm: hàm số hữu tỉ", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/unbounded-limits-algebraic-1`),
    item11(5, "v", "Giới hạn vô cực của hàm số tại một điểm: biểu thức hỗn hợp", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/unbounded-limits-algebraic-2`),
    item11(5, "v", "Giới hạn vô cực của hàm số tại một điểm", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/unbounded-limits`),
    item11(5, "v", "Các phương pháp tìm giới hạn", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/flow-chart-of-limit-strategies`),
    item11(5, "a", "Các phương pháp tìm giới hạn", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/a/limit-strategies-flow-chart`),
    item11(5, "v", "Tìm giới hạn bằng phương pháp phân tích đa thức thành nhân tử", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-example-1`),
    item11(5, "v", "Tính giới hạn của hàm số chứa căn thức", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-by-rationalizing`),
    item11(5, "e", "Tìm giới hạn hữu hạn của hàm số tại một điểm", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/find-limits-by-direct-substitution`),
    item11(5, "e", "Phương pháp thay trực tiếp", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/identify-undefined-limits-by-direct-substitution`),
    item11(5, "e", "Xác định bước tiếp theo sau khi áp dụng phương pháp thay trực tiếp để tìm giới hạn", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/conditions-for-using-direct-substitution`),
    item11(5, "e", "Giới hạn của hàm số", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/limits-intro`),
    item11(5, "e", "Ước lượng giới hạn hàm số khi biết đồ thị", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/two-sided-limits-from-graphs`),
    item11(5, "e", "Phép toán trên giới hạn hữu hạn của hàm số: tổng và hiệu", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/limits-of-combined-functions-sums`),
    item11(5, "e", "Phép toán trên giới hạn hữu hạn của hàm số: tích và thương", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/limits-of-combined-functions-graphs`),
    item11(5, "e", "Tính giới hạn một bên của hàm số từ đồ thị", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/one-sided-limits-from-graphs`),
    item11(5, "e", "Tính giới hạn của hàm số xác định theo từng khoảng", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/limits-of-piecewise-functions`),
    item11(5, "e", "Mối liên hệ giữa đồ thị hàm số và giới hạn", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/connecting-limits-and-graphical-behavior`),
    item11(5, "e", "Đồ thị biểu diễn giới hạn tại vô cực", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/limits-at-infinity-graphical`),
    item11(5, "e", "Giới hạn của hàm phân thức hữu tỉ tại vô cực", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/limits-at-infinity-where-x-is-unbounded`),
    item11(5, "e", "Giới hạn của hàm số phân thức chứa căn bậc hai tại vô cực", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/limits-at-infinity-of-rational-functions-radicals`),
    item11(5, "e", "Giới hạn vô cực", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/limits-at-infinity-where-f-x--is-unbounded`),
    item11(5, "e", "Đồ thị biểu diễn giới hạn vô cực", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/unbounded-limits-graphical`),
    item11(5, "e", "Bài tập về giới hạn vô cực", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/infinite-limits-challenge`),
    item11(5, "e", "Các phương pháp tìm giới hạn", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/selecting-procedures-for-calculating-limits-3`),
    item11(5, "e", "Tìm giới hạn bằng phương pháp phân tích đa thức thành nhân tử", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/two-sided-limits-using-algebra`),
    item11(5, "e", "Tìm giới hạn bằng phương pháp sử dụng biểu thức liên hợp", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/limits_2`),
    item11(5, "e", "Bước tiếp theo cần làm khi gặp trường hợp vô định trong bài toán tìm giới hạn", `${T11_C5}/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/e/selecting-procedures-for-calculating-limits-2`),
    item11(5, "quiz", "Bài kiểm tra nhỏ 1", `${T11_C5}/quiz/xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt-quiz-1`),
    item11(5, "v", "Giới thiệu về hàm số liên tục", `${T11_C5}/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/limits-to-define-continuity`),
    item11(5, "v", "Hàm số liên tục tại một điểm", `${T11_C5}/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/continuity-at-a-point`),
    item11(5, "v", "Hàm số liên tục tại một điểm", `${T11_C5}/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/functions-continuous-on-specific-numbers`),
    item11(5, "v", "Bài tập xác định tính liên tục của hàm số tại một điểm dựa vào đồ thị", `${T11_C5}/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/continuity-at-a-point-graphically`),
    item11(5, "v", "Hàm số liên tục trên một khoảng/đoạn", `${T11_C5}/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/continuity-over-an-interval`),
    item11(5, "v", "Hàm số liên tục trên tập số thực", `${T11_C5}/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/functions-continuous-on-all-numbers`),
    item11(5, "e", "Tính liên tục của các hàm số thường gặp", `${T11_C5}/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/e/continuous-functions`),
    item11(5, "e", "Tính liên tục của hàm số tại một điểm (xét trên đồ thị)", `${T11_C5}/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/e/analyze-continuity-at-a-point-graphically`),
    item11(5, "e", "Tính liên tục của hàm số tại một điểm", `${T11_C5}/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/e/continuity-at-a-point-algebraic`),
    item11(5, "e", "Hàm số liên tục trên một khoảng/đoạn", `${T11_C5}/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/e/continuous-functions--graphs`),
    item11(5, "quiz", "Bài kiểm tra nhỏ 2", `${T11_C5}/quiz/xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt-quiz-2`),
    item11(5, "test", "Bài kiểm tra lớn", `${T11_C5}/test/xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt-unit-test`),
    // ==================== TOÁN 11 — CHƯƠNG 6: HÀM SỐ MŨ VÀ HÀM SỐ LÔGARIT ====================
    item11(6, "v", "Giải thích công thức lũy thừa với số mũ âm", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/negative-exponent-intuition`),
    item11(6, "v", "Giới thiệu về lũy thừa với số mũ hữu tỉ", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/basic-fractional-exponents`),
    item11(6, "v", "Nhân và chia lũy thừa (số mũ nguyên)", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/multiplying-and-dividing-powers-with-integer-exponents`),
    item11(6, "v", "Luỹ thừa của tích & thương (số mũ nguyên)", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/powers-of-products-and-quotients-integer-exponents`),
    item11(6, "v", "Tính biểu thức lũy thừa với số mũ hữu tỉ", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/fractional-exponents-with-numerators-other-than-1`),
    item11(6, "v", "Tính biểu thức chứa số mũ hữu tỉ âm", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/negative-fractional-exponent-examples`),
    item11(6, "v", "Tính lũy thừa với số mũ hữu tỉ và số nguyên", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/simplifying-with-exponent-properties`),
    item11(6, "v", "Rút gọn biểu thức lũy thừa có chứa dấu căn", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/subtracting-and-simplifying-radicals`),
    item11(6, "v", "Rút gọn biểu thức có chứa số mũ hữu tỉ", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/simplifying-rational-exponent-expressions-advanced`),
    item11(6, "v", "Biến đổi lũy thừa với số mũ hữu tỉ", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/rewriting-roots-as-rational-exponents`),
    item11(6, "e", "Lũy thừa với số mũ hữu tỉ", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/e/understanding-fractional-exponents`),
    item11(6, "e", "Lũy thừa với số mũ hữu tỉ (tiếp theo)", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/e/exponents_3`),
    item11(6, "e", "Lũy thừa với số mũ hữu tỉ (nâng cao)", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/e/manipulating-fractional-exponents`),
    item11(6, "e", "Tính chất của lũy thừa với số mũ nguyên", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/e/properties-of-integer-exponents`),
    item11(6, "e", "Nhân và chia lũy thừa (số mũ nguyên)", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/e/exponent_rules`),
    item11(6, "e", "Luỹ thừa của tích & thương (số mũ nguyên)", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/e/powers-of-powers-int-exp`),
    item11(6, "e", "Tính giá trị của biểu thức có chứa lũy thừa với số mũ hữu tỉ", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/e/simplify-radicals-and-exponentials`),
    item11(6, "e", "Giới thiệu về tính chất của lũy thừa với số mũ hữu tỉ", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/e/exponents_4`),
    item11(6, "e", "Tính chất của lũy thừa với số mũ hữu tỉ (nâng cao)", `${T11_C6}/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/e/rational-exp-prop-challenge`),
    item11(6, "quiz", "Bài kiểm tra nhỏ 1", `${T11_C6}/quiz/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt-quiz-1`),
    item11(6, "v", "Giới thiệu về lôgarit", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/logarithms`),
    item11(6, "a", "Giới thiệu về Lôgarit", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/a/intro-to-logarithms`),
    item11(6, "v", "Mối quan hệ giữa lũy thừa và lôgarit", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/exponential-to-logarithmic-form`),
    item11(6, "a", "Giới thiệu quy tắc tính lôgarit", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/a/properties-of-logarithms`),
    item11(6, "v", "Giới thiệu tính chất của phép tính lôgarit (phần 1)", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/introduction-to-logarithm-properties`),
    item11(6, "v", "Chứng minh quy tắc cộng lôgarit", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/proof-log-a-log-b-log-ab`),
    item11(6, "a", "Chứng minh quy tắc tính lôgarit", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/a/justifying-the-logarithm-properties`),
    item11(6, "a", "Giới thiệu về quy tắc đổi cơ số", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/a/logarithm-change-of-base-rule-intro`),
    item11(6, "v", "Tính lôgarit (nâng cao)", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/fancier-logarithm-expressions`),
    item11(6, "v", "Sử dụng quy tắc đổi cơ số của lôgarit", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/rewriting-logarithmic-expressions-change-of-base`),
    item11(6, "v", "Sử dụng quy tắc tính tổng lôgarit có cùng cơ số", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/sum-of-logarithms-with-same-base`),
    item11(6, "v", "Rút gọn biểu thức bằng các tính chất của lôgarit", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/using-multiple-logarithm-properties-to-simplify`),
    item11(6, "v", "Sử dụng quy tắc tính lôgarit của lũy thừa", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/logarithm-of-a-power`),
    item11(6, "v", "Tính biểu thức lôgarit bằng tính chất đổi cơ số", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/change-of-base-formula`),
    item11(6, "a", "Ôn tập quy tắc tính lôgarit", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/a/logarithm-properties-review`),
    item11(6, "v", "Số 𝑒 và bài toán lãi kép", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/e-through-compound-interest`),
    item11(6, "e", "Sử dụng các quy tắc tính lôgarit", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/e/logarithms_2`),
    item11(6, "e", "Tính lôgarit", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/e/logarithms_1`),
    item11(6, "e", "Tính lôgarit (nâng cao)", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/e/logarithms_1.5`),
    item11(6, "e", "Vận dụng quy tắc đổi cơ số lôgarit", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/e/rewrite-logarithmic-expressions-using-the-change-of-base-rule`),
    item11(6, "e", "Tính lôgarit bằng cách áp dụng quy tắc đổi cơ số", `${T11_C6}/xe94abefcd88472f9:logarit-toan-lop-11-kntt/e/evaluate-logarithms-using-the-change-of-base-rule`),
    item11(6, "quiz", "Bài kiểm tra nhỏ 2", `${T11_C6}/quiz/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt-quiz-2`),
    item11(6, "v", "Giới thiệu về hàm số mũ", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/exponential-growth-functions`),
    item11(6, "v", "Giá trị ban đầu & cơ số trong hàm số mũ", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/initial-value-and-common-ratio-of-exponential-functions`),
    item11(6, "v", "Bài toán thực tiễn về biểu thức hàm số mũ", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/interpreting-exponential-expression-word-problem`),
    item11(6, "v", "Phân biệt hàm số mũ và hàm số bậc nhất", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/exponential-vs-linear-growth`),
    item11(6, "v", "Phân biệt hàm số mũ và hàm số bậc nhất: bảng giá trị", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/exponential-vs-linear-models`),
    item11(6, "v", "Phân biệt hàm số mũ và hàm số bậc nhất", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/linear-exponential-models`),
    item11(6, "v", "Bài toán thực tiễn liên quan đến biểu thức hàm số mũ", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/exponential-expressions-word-problems-algebraic`),
    item11(6, "v", "Đồ thị của hàm số mũ", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/graphs-of-exponential-growth`),
    item11(6, "v", "Đồ thị hàm số mũ", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/graphing-exponential-functions`),
    item11(6, "v", "Đồ thị hàm số lôgarit", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/logarithmic-function-graphs`),
    item11(6, "v", "Đồ thị của hàm số lôgarit", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/graphing-logarithmic-functions`),
    item11(6, "v", "Bài toán thực tiễn về hàm số mũ đồng biến và nghịch biến", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/word-problem-solving-exponential-growth-and-decay`),
    item11(6, "v", "Mối quan hệ giữa đồ thị 2ˣ và log₂(x)", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/comparing-exponential-logarithmic-functions`),
    item11(6, "v", "Mối quan hệ giữa hàm số mũ và hàm số lôgarit: đồ thị", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/plotting-exponential-logarithm`),
    item11(6, "e", "Phân biệt hàm số mũ và hàm số bậc nhất", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/e/exponential-vs-linear-growth-warmup`),
    item11(6, "e", "Phân biệt hàm số mũ và hàm số bậc nhất (bài toán thực tiễn)", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/e/understanding-linear-and-exponential-models`),
    item11(6, "e", "Bài toán thực tiễn liên quan đến biểu thức hàm số mũ", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/e/exponential-expressions-word-problems-algebraic`),
    item11(6, "e", "Đồ thị hàm số lôgarit", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/e/graphs-of-exponentials-and-logarithms`),
    item11(6, "e", "Mối quan hệ giữa lũy thừa và lôgarit", `${T11_C6}/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/e/understanding-logs-as-inverse-exponentials`),
    item11(6, "quiz", "Bài kiểm tra nhỏ 3", `${T11_C6}/quiz/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt-quiz-3`),
    item11(6, "v", "Bài tập: Giải phương trình mũ", `${T11_C6}/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solving-for-a-fractional-exponent`),
    item11(6, "v", "Giải phương trình mũ bằng cách áp dụng tính chất số mũ", `${T11_C6}/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solving-exponential-equations-with-exponent-properties`),
    item11(6, "v", "Giải phương trình mũ bằng cách sử dụng tính chất số mũ (nâng cao)", `${T11_C6}/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solving-exponential-equations-with-exponent-properties-advanced`),
    item11(6, "v", "Giải phương trình lôgarit: cơ số 10", `${T11_C6}/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/exponential-equation`),
    item11(6, "v", "Giải phương trình mũ có cơ số bằng 2", `${T11_C6}/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solve-exponentials`),
    item11(6, "a", "Giải phương trình mũ bằng lôgarit", `${T11_C6}/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/a/solving-exponential-equations-with-logarithms`),
    item11(6, "v", "Giải phương trình lôgarit", `${T11_C6}/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solving-logarithmic-equations`),
    item11(6, "v", "Giải phương trình lôgarit: ẩn là cơ số", `${T11_C6}/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solving-logarithmic-equations_dup_1`),
    item11(6, "e", "Giải phương trình mũ bằng cách áp dụng tính chất lũy thừa", `${T11_C6}/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/e/solve-exponential-equations-using-properties-of-exponents--basic-`),
    item11(6, "e", "Giải phương trình mũ bằng cách áp dụng tính chất lũy thừa (tiếp theo)", `${T11_C6}/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/e/solve-exponential-equations-using-properties-of-exponents-advanced`),
    item11(6, "e", "Giải phương trình mũ bằng lôgarit cơ số 10 và cơ số e", `${T11_C6}/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/e/using-logarithms-to-solve-exponential-equations`),
    item11(6, "e", "Giải phương trình mũ bằng lôgarit cơ số 2 và các cơ số khác", `${T11_C6}/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/e/solve-exponential-equations-using-logarithms-base-2`),
    item11(6, "quiz", "Bài kiểm tra nhỏ 4", `${T11_C6}/quiz/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt-quiz-4`),
    item11(6, "test", "Bài kiểm tra lớn", `${T11_C6}/test/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt-unit-test`),
    // ==================== TOÁN 11 — CHƯƠNG 7: QUAN HỆ VUÔNG GÓC TRONG KHÔNG GIAN ====================
    item11(7, "v", "Định lý Pythagore trong không gian", `${T11_C7}/xe94abefcd88472f9:khoang-cach-toan-lop-11-kntt/v/pythagoriean-theorem-in-3d`),
    item11(7, "e", "Định lý Pythagore trong không gian", `${T11_C7}/xe94abefcd88472f9:khoang-cach-toan-lop-11-kntt/e/pythagorean-theorem-in-3d`),
    // ==================== TOÁN 11 — CHƯƠNG 8: CÁC QUY TẮC TÍNH XÁC SUẤT ====================
    item11(8, "v", "Tập hợp con của không gian mẫu", `${T11_C8}/xe94abefcd88472f9:bien-co-hop-bien-co-giao-bien-co-doc-lap-toan-lop-11-kntt/v/describing-subsets-of-sample-spaces-exercise`),
    item11(8, "v", "Biến cố độc lập và biến cố phụ thuộc", `${T11_C8}/xe94abefcd88472f9:bien-co-hop-bien-co-giao-bien-co-doc-lap-toan-lop-11-kntt/v/independent-events-1`),
    item11(8, "e", "Tập hợp con của không gian mẫu", `${T11_C8}/xe94abefcd88472f9:bien-co-hop-bien-co-giao-bien-co-doc-lap-toan-lop-11-kntt/e/describing-subsets-of-sample-spaces`),
    item11(8, "a", "Công thức cộng xác suất (cơ bản)", `${T11_C8}/xe94abefcd88472f9:cong-thuc-cong-xac-suat-toan-lop-11-kntt/a/addition-rule-for-probability-basic`),
    item11(8, "v", "Quy tắc cộng xác suất", `${T11_C8}/xe94abefcd88472f9:cong-thuc-cong-xac-suat-toan-lop-11-kntt/v/addition-rule-for-probability`),
    item11(8, "v", "Tính xác suất của biến cố dựa vào biểu đồ Venn", `${T11_C8}/xe94abefcd88472f9:cong-thuc-cong-xac-suat-toan-lop-11-kntt/v/probability-with-playing-cards-and-venn-diagrams`),
    item11(8, "e", "Biến cố xung khắc và công thức cộng xác suất", `${T11_C8}/xe94abefcd88472f9:cong-thuc-cong-xac-suat-toan-lop-11-kntt/e/two-way-tables-venn-diagrams-probability`),
    item11(8, "e", "Tính xác suất bằng cách áp dụng công thức cộng xác suất", `${T11_C8}/xe94abefcd88472f9:cong-thuc-cong-xac-suat-toan-lop-11-kntt/e/adding-probability`),
    item11(8, "v", "Bài toán thực tiễn về tính xác suất của biến cố độc lập: bài kiểm tra", `${T11_C8}/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/independent-events-2`),
    item11(8, "v", "Xác suất của các biến cố có khả năng xảy ra khác nhau", `${T11_C8}/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/frequency-probability-and-unfair-coins`),
    item11(8, "v", "Công thức nhân xác suất: biến cố độc lập", `${T11_C8}/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/general-multiplication-example-independent`),
    item11(8, "v", "Công thức nhân xác suất của các biến cố độc lập", `${T11_C8}/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/compound-probability-of-independent-events`),
    item11(8, "v", "Bài toán tính xác suất khi tung đồng xu", `${T11_C8}/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/getting-at-least-one-heads`),
    item11(8, "v", "Tính xác suất của biến cố độc lập: gieo xúc xắc", `${T11_C8}/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/independent-events-3`),
    item11(8, "v", "Bài toán thực tiễn về xác suất: ngày sinh nhật", `${T11_C8}/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/birthday-probability-problem`),
    item11(8, "v", "Bài toán thực tiễn: Xác suất ném phạt", `${T11_C8}/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/lebron-asks-about-the-chances-of-making-10-free-throws`),
    item11(8, "v", "Bài toán so sánh xác suất các cú ném trong bóng rổ", `${T11_C8}/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/lebron-asks-about-free-throws-versus-three-pointers`),
    item11(8, "v", "Tính xác suất tung được đúng hai mặt ngửa (sử dụng công thức tổ hợp)", `${T11_C8}/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/getting-exactly-two-heads-combinatorics`),
    item11(8, "v", "Bài toán thực tiễn về tính xác suất: ném bóng rổ", `${T11_C8}/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/probability-and-combinations-part-2`),
    item11(8, "e", "Xác suất của các biến cố độc lập", `${T11_C8}/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/e/independent_probability`),
    item11(8, "quiz", "Bài kiểm tra nhỏ 1", `${T11_C8}/quiz/xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt-quiz-1`),
    item11(8, "test", "Bài kiểm tra lớn", `${T11_C8}/test/xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt-unit-test`),
    // ==================== TOÁN 11 — CHƯƠNG 9: ĐẠO HÀM ====================
    item11(9, "v", "Newton, Leibniz, và Usain Bolt", `${T11_C9}/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/newton-leibniz-and-usain-bolt`),
    item11(9, "v", "Khái niệm đạo hàm", `${T11_C9}/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/derivative-as-a-concept`),
    item11(9, "v", "Định nghĩa đạo hàm tại một điểm", `${T11_C9}/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/calculus-derivatives-1-new-hd-version`),
    item11(9, "v", "Tìm đạo hàm dựa vào ý nghĩa hình học của đạo hàm", `${T11_C9}/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/derivative-as-slope-of-curve`),
    item11(9, "v", "Tính đạo hàm của x² tại x=3 bằng định nghĩa", `${T11_C9}/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/calculus-derivatives-2-new-hd-version`),
    item11(9, "v", "Tính đạo hàm của x² tại một điểm bất kỳ bằng định nghĩa", `${T11_C9}/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/calculus-derivatives-2-5-new-hd-version`),
    item11(9, "v", "Tính đạo hàm bằng định nghĩa", `${T11_C9}/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/alternate-form-of-the-derivative`),
    item11(9, "a", "Sử dụng định nghĩa đạo hàm để tìm phương trình tiếp tuyến của đồ thị hàm số", `${T11_C9}/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/a/finding-tangent-line-equations`),
    item11(9, "a", "Ký hiệu đạo hàm", `${T11_C9}/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/a/derivative-notation-review`),
    item11(9, "v", "Đạo hàm & phương trình tiếp tuyến của đồ thị hàm số", `${T11_C9}/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/derivative-as-slope-of-tangent-line`),
    item11(9, "v", "Bài tập: Viết biểu thức tính đạo hàm dựa vào ý nghĩa hình học", `${T11_C9}/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/formal-and-alternate-form-of-the-derivative-for-ln-x`),
    item11(9, "e", "Tìm đạo hàm dựa vào ý nghĩa hình học của đạo hàm", `${T11_C9}/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/e/graphs-of-functions-and-their-derivatives`),
    item11(9, "e", "Tìm đạo hàm theo định nghĩa", `${T11_C9}/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/e/the-formal-and-alternate-form-of-the-derivative`),
    item11(9, "e", "Đạo hàm & phương trình tiếp tuyến của đồ thị hàm số", `${T11_C9}/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/e/derivative-at-a-point-as-slope-of-tangent-line`),
    item11(9, "quiz", "Bài kiểm tra nhỏ 1", `${T11_C9}/quiz/xe94abefcd88472f9:dao-ham-toan-lop-11-kntt-quiz-1`),
    item11(9, "v", "Quy tắc tính đạo hàm của hàm số lũy thừa", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/power-rule`),
    item11(9, "v", "Đạo hàm của hàm số lũy thừa", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/power-rule-with-rewriting`),
    item11(9, "v", "Các quy tắc tính đạo hàm cơ bản", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivative-properties-and-polynomial-derivatives`),
    item11(9, "v", "Tính đạo hàm của một hàm số đa thức", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/differentiating-polynomials-example`),
    item11(9, "v", "Tìm lỗi sai khi áp dụng các quy tắc tính đạo hàm", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/differentiating-linear-functions`),
    item11(9, "v", "Tính đạo hàm của hàm số lũy thừa (với số mũ nguyên dương và nguyên âm)", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/negative-powers-differentiation`),
    item11(9, "v", "Sử dụng bảng giá trị và các quy tắc tính đạo hàm để tính giá trị đạo hàm tại một điểm", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivative-properties-example`),
    item11(9, "v", "Đạo hàm của hàm phân thức", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/rational-functions-differentiation`),
    item11(9, "v", "Bài tập: tính đạo hàm tại một hàm phân thức tại một điểm", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/quotient-rule-example`),
    item11(9, "v", "Nhận biết hàm hợp", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/recognizing-compositions-of-functions`),
    item11(9, "v", "Quy tắc tính đạo hàm của hàm hợp", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/chain-rule-introduction`),
    item11(9, "v", "Một số những lỗi sai phổ biến khi tính đạo hàm của hàm hợp", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/common-chain-rule-misunderstandings`),
    item11(9, "v", "Ví dụ: Tính đạo hàm của √(3x²-x) bằng quy tắc đạo hàm của hàm hợp", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/chain-rule-definition-and-example`),
    item11(9, "v", "Bài tập: Tính đạo hàm của ∜(x³+4x²+7) bằng quy tắc tính đạo hàm của hàm hợp", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/radical-functions-differentiation`),
    item11(9, "a", "Quy tắc tính đạo hàm của hàm hợp", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/a/chain-rule-review`),
    item11(9, "v", "Đạo hàm của sinx và cosx", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivatives-of-sinx-and-cosx`),
    item11(9, "v", "Bài tập: tính đạo hàm của biểu thức chứa sinx và cosx", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/sine-and-cosine-differentiation`),
    item11(9, "v", "Đạo hàm của tanx và cotx", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivatives-of-tanx-and-cotx`),
    item11(9, "v", "Đạo hàm của 𝑒ˣ", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivative-of-ex`),
    item11(9, "v", "Đạo hàm của ln(x)", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivative-of-lnx`),
    item11(9, "v", "Quy tắc tính đạo hàm của một tích", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/applying-the-product-rule-for-derivatives`),
    item11(9, "v", "Bài tập: Tính đạo hàm bằng quy tắc đạo hàm của một tích", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/product-rule-example-mixed-implicit-explicit`),
    item11(9, "v", "Ví dụ: Tính đạo hàm của một tích tại một điểm", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/product-rule-example-implicit`),
    item11(9, "a", "Quy tắc tính đạo hàm của tích", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/a/product-rule-review`),
    item11(9, "v", "Quy tắc tính đạo hàm của một thương", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/quotient-rule`),
    item11(9, "a", "Quy tắc tính đạo hàm của thương hai biểu thức hàm số", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/a/quotient-rule-review`),
    item11(9, "e", "Quy tắc tính đạo hàm của hàm số lũy thừa (số mũ nguyên dương)", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/power-rule-intro`),
    item11(9, "e", "Quy tắc tính đạo hàm của hàm số lũy thừa (số mũ nguyên âm & phân số)", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/differentiate-negative-powers`),
    item11(9, "e", "Đạo hàm của hàm số lũy thừa", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/differentiate-fractional-powers`),
    item11(9, "e", "Đạo hàm của hàm đa thức", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/power-rule-basic`),
    item11(9, "e", "Tìm lỗi sai khi áp dụng các quy tắc tính đạo hàm", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/differentiating-linear-functions`),
    item11(9, "e", "Đạo hàm của hàm số lũy thừa với số mũ nguyên (bao gồm số mũ nguyên dương và nguyên âm)", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/differentiate-radical-functions-intro`),
    item11(9, "e", "Sử dụng bảng giá trị và các quy tắc tính đạo hàm để tính giá trị đạo hàm tại một điểm", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/basic-differentiation-rules`),
    item11(9, "e", "Đạo hàm của hàm phân thức", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/differentiate-rational-functions`),
    item11(9, "e", "Tính đạo hàm bằng cách sử dụng quy tắc tính đạo hàm của thương và bảng giá trị cho trước", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/quotient_rule`),
    item11(9, "e", "Cách nhận biết hàm hợp", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/identify-composite-functions`),
    item11(9, "e", "Áp dụng quy tắc đạo hàm của hàm hợp để tính đạo hàm tại một điểm", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/exp-log-trig-radical-composite-diff`),
    item11(9, "e", "Tính đạo hàm bằng cách sử dụng quy tắc tính đạo hàm của hàm hợp và bảng giá trị cho trước", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/chain_rule_1`),
    item11(9, "e", "Đạo hàm của sinx và cosx", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/differentiate-sine-and-cosine`),
    item11(9, "e", "Đạo hàm của 𝑒ˣ và ln x", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/derivatives-of-ex-and-lnx`),
    item11(9, "e", "Đạo hàm của aˣ và logₐx", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/differentiate-exponential-functions-intro`),
    item11(9, "e", "Đạo hàm của tích", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/differentiate-products`),
    item11(9, "e", "Tính đạo hàm bằng cách sử dụng quy tắc tính đạo hàm của tích và bảng giá trị cho trước", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/product_rule`),
    item11(9, "e", "Đạo hàm của thương", `${T11_C9}/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/e/differentiate-quotients`),
    item11(9, "quiz", "Bài kiểm tra nhỏ 2", `${T11_C9}/quiz/xe94abefcd88472f9:dao-ham-toan-lop-11-kntt-quiz-2`),
    item11(9, "a", "Đạo hàm cấp hai", `${T11_C9}/xe94abefcd88472f9:dao-ham-cap-hai-toan-lop-11-kntt/a/second-derivatives-review`),
    item11(9, "v", "Đạo hàm cấp hai", `${T11_C9}/xe94abefcd88472f9:dao-ham-cap-hai-toan-lop-11-kntt/v/second-derivatives`),
    item11(9, "v", "Tìm biểu thức tính đạo hàm cấp hai", `${T11_C9}/xe94abefcd88472f9:dao-ham-cap-hai-toan-lop-11-kntt/v/finding-second-derivative-implicit`),
    item11(9, "v", "Tính đạo hàm cấp hai tại các điểm cho trước", `${T11_C9}/xe94abefcd88472f9:dao-ham-cap-hai-toan-lop-11-kntt/v/evaluating-second-derivative-implicit`),
    item11(9, "e", "Đạo hàm cấp hai", `${T11_C9}/xe94abefcd88472f9:dao-ham-cap-hai-toan-lop-11-kntt/e/second-derivatives`),
    item11(9, "test", "Bài kiểm tra lớn", `${T11_C9}/test/xe94abefcd88472f9:dao-ham-toan-lop-11-kntt-unit-test`),
    // ==================== TOÁN 11 — CHƯƠNG 10: CHUYÊN ĐỀ 1: PHÉP BIẾN HÌNH TRONG MẶT PHẲNG ====================
    item11(10, "a", "Thể tích của hình chóp hoặc hình nón", `${T11_C10}/xe94abefcd88472f9:phep-vi-tu-toan-lop-11-kntt/a/volume-of-a-pyramid-or-cone`),
    // ==================== THỬ THÁCH KHÓA HỌC TOÁN 11 ====================
    item11(0, 'test', 'Thử thách của khóa học Toán 11 (Tinh thông toàn khóa)', `${T11_BASE}/test/xe94abefcd88472f9:course-challenge`)
  ];

  const TOAN_11_EXERCISES = TOAN_11_ALL_ITEMS.filter((x) => x.kind === 'e');
  const TOAN_11_VIDEOS = TOAN_11_ALL_ITEMS.filter((x) => x.kind === 'v');
  const TOAN_11_ARTICLES = TOAN_11_ALL_ITEMS.filter((x) => x.kind === 'a');
  const TOAN_11_QUIZZES_TESTS = TOAN_11_ALL_ITEMS.filter((x) => x.kind === 'quiz' || x.kind === 'test');
  const TOAN_11_MASTERY = TOAN_11_ALL_ITEMS.filter((x) => x.kind === 'e' || x.kind === 'quiz' || x.kind === 'test');
  // 1. Default Full Toán 11: Strictly chapter-by-chapter small exercises -> quizzes -> unit tests (124 items, C1->C9, NO premature Course Challenge!)
  const TOAN_11_MASTERY_SEQUENTIAL = TOAN_11_ALL_ITEMS.filter(
    (x) => x.chapter > 0 && (x.kind === 'e' || x.kind === 'quiz' || x.kind === 'test')
  );
  // 2. Leapfrog (Nhảy cóc) Full Toán 11: Quizzes -> Unit Tests per chapter + standalone exercises in Ch4 & Ch7 (23 items!)
  const TOAN_11_MASTERY_LEAPFROG = TOAN_11_ALL_ITEMS.filter(
    (x) =>
      x.chapter > 0 &&
      (x.kind === 'quiz' || x.kind === 'test' || ((x.chapter === 4 || x.chapter === 7) && x.kind === 'e'))
  );
  const TOAN_11_COURSE_CHALLENGE = TOAN_11_ALL_ITEMS.filter(
    (x) => x.chapter === 0 && x.kind === 'test'
  );
  const TOAN_11_EXERCISE_SLUGS = new Set(TOAN_11_EXERCISES.map((x) => x.slug));

  const TOAN_11_QUIZ_COVERED_EXERCISES = {};
  const TOAN_11_CHAPTER_EXERCISES = {};
  {
    let pendingExSlugs = [];
    let prevChapter = -1;
    for (const it of TOAN_11_ALL_ITEMS) {
      if (it.chapter <= 0) continue;
      if (it.chapter !== prevChapter) {
        pendingExSlugs = [];
        prevChapter = it.chapter;
      }
      if (!TOAN_11_CHAPTER_EXERCISES[it.chapter]) TOAN_11_CHAPTER_EXERCISES[it.chapter] = [];
      if (it.kind === 'e') {
        pendingExSlugs.push(it.slug);
        TOAN_11_CHAPTER_EXERCISES[it.chapter].push(it.slug);
      } else if (it.kind === 'quiz') {
        TOAN_11_QUIZ_COVERED_EXERCISES[it.slug] = [...pendingExSlugs];
        pendingExSlugs = [];
      }
    }
  }

  const TOAN_11_CHAPTER_META = [
    { chapter: 1, title: "Chương 1: Hàm số lượng giác và phương trình lượng giác", shortTitle: "C1 • Lượng giác", unitUrl: T11_C1, unitId: "x5572e4db567528f8" },
    { chapter: 2, title: "Chương 2: Dãy số, cấp số cộng và cấp số nhân", shortTitle: "C2 • Dãy số & CSC/CSN", unitUrl: T11_C2, unitId: "xf847c57bf07d4ead" },
    { chapter: 3, title: "Chương 3: Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm", shortTitle: "C3 • Thống kê ghép nhóm", unitUrl: T11_C3, unitId: "x2f378c3dff6a8173" },
    { chapter: 4, title: "Chương 4: Quan hệ song song trong không gian", shortTitle: "C4 • Song song 3D", unitUrl: T11_C4, unitId: "xcb9dddfdf71725a7" },
    { chapter: 5, title: "Chương 5: Giới hạn. Hàm số liên tục", shortTitle: "C5 • Giới hạn & Liên tục", unitUrl: T11_C5, unitId: "xadb1a7bde610d5bd" },
    { chapter: 6, title: "Chương 6: Hàm số mũ và hàm số lôgarit", shortTitle: "C6 • Mũ & Lôgarit", unitUrl: T11_C6, unitId: "x9576186c99fd3b21" },
    { chapter: 7, title: "Chương 7: Quan hệ vuông góc trong không gian", shortTitle: "C7 • Vuông góc 3D", unitUrl: T11_C7, unitId: "x02c901c7fb7b798f" },
    { chapter: 8, title: "Chương 8: Các quy tắc tính xác suất", shortTitle: "C8 • Quy tắc Xác suất", unitUrl: T11_C8, unitId: "x10224f89f838be03" },
    { chapter: 9, title: "Chương 9: Đạo hàm", shortTitle: "C9 • Đạo hàm", unitUrl: T11_C9, unitId: "x879ec8a73b635cf5" },
    { chapter: 10, title: "Chương 10: Chuyên đề 1: Phép biến hình trong mặt phẳng", shortTitle: "C10 • Phép biến hình", unitUrl: T11_C10, unitId: "x43aa3bea0f1e6186" },
    { chapter: 0, title: 'Thử thách toàn khóa Toán 11', shortTitle: 'Toàn khóa T11', unitUrl: T11_BASE, unitId: "xe94abefcd88472f9" }
  ];


  // =========================================================================
  // TOÁN LỚP 10 (VIỆT NAM) — COMPLETE 289-ITEM CURRICULUM (10 CHAPTERS)
  // 158 Videos (15:08:09) + 19 Articles + 87 Exercises + 15 Quizzes + 9 Unit Tests + 1 Course Challenge
  // =========================================================================
  const T10_BASE = 'https://vi.khanacademy.org/math/toan-lop-10-vietnam';
  const T10_C1 = `${T10_BASE}/xcb21687ae903a43d:menh-de-va-tap-hop-toan-lop-10-kntt`;
  const T10_C2 = `${T10_BASE}/xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt`;
  const T10_C3 = `${T10_BASE}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt`;
  const T10_C4 = `${T10_BASE}/xcb21687ae903a43d:vecto-toan-lop-10-kntt`;
  const T10_C5 = `${T10_BASE}/xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt`;
  const T10_C6 = `${T10_BASE}/xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt`;
  const T10_C7 = `${T10_BASE}/xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt`;
  const T10_C8 = `${T10_BASE}/xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt`;
  const T10_C9 = `${T10_BASE}/xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt`;
  const T10_C10 = `${T10_BASE}/xcb21687ae903a43d:chuyen-de-2-phuong-phap-quy-nap-toan-hoc-nhi-thuc-newton-toan-lop-10-kntt`;

  const TOAN_10_DEFAULT_EXERCISE_URL =
    `${T10_C1}/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/e/intervals-as-subsets-of-r`;

  function item10(chapter, kind, title, pathSuffix, durationSec) {
    const it = item(chapter, kind, title, pathSuffix, durationSec);
    it.grade = 10;
    return it;
  }

  const TOAN_10_ALL_ITEMS = [
    // ==================== TOÁN 10 — CHƯƠNG 1: MỆNH ĐỀ VÀ TẬP HỢP ====================
    item10(1, "e", "Một số tập hợp con của tập hợp số thực", `${T10_C1}/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/e/intervals-as-subsets-of-r`),
    item10(1, "v", "Tập hợp con", `${T10_C1}/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/v/subset-strict-subset-and-superset`, 272),
    item10(1, "e", "Tập con", `${T10_C1}/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/e/subsets`),
    item10(1, "v", "Giao và hợp của hai tập hợp", `${T10_C1}/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/v/intersection-and-union-of-sets`, 464),
    item10(1, "e", "Giao của hai tập hợp", `${T10_C1}/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/e/intersection-of-sets`),
    item10(1, "e", "Hợp của hai tập hợp", `${T10_C1}/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/e/union-of-sets`),
    item10(1, "v", "Hiệu của hai tập hợp", `${T10_C1}/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/v/relative-complement-or-difference-between-sets`, 375),
    item10(1, "e", "Hiệu của hai tập hợp", `${T10_C1}/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/e/difference-of-sets`),
    item10(1, "e", "Các ký hiệu cơ bản liên quan đến tập hợp", `${T10_C1}/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/e/basic_set_notation`),
    item10(1, "e", "Các phép toán trên tập hợp", `${T10_C1}/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/e/operations-on-sets-intermediate`),
    item10(1, "e", "Các bài toán thực tiễn liên quan đến hợp của hai tập hợp và giao của hai tập hợp (cơ bản)", `${T10_C1}/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/e/practical-problems-on-union-and-intersection-of-sets-basic`),
    item10(1, "quiz", "Mệnh đề và tập hợp: Bài kiểm tra nhỏ 1", `${T10_C1}/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/quiz/xcb21687ae903a43d:menh-de-va-tap-hop-toan-lop-10-kntt-quiz-1`),
    item10(1, "test", "Mệnh đề và tập hợp: Bài kiểm tra lớn", `${T10_C1}/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/test/xcb21687ae903a43d:menh-de-va-tap-hop-toan-lop-10-kntt-unit-test`),
    // ==================== TOÁN 10 — CHƯƠNG 2: BẤT PHƯƠNG TRÌNH VÀ HỆ BẤT PHƯƠNG TRÌNH BẬC NHẤT HAI ẨN ====================
    item10(2, "e", "Nghiệm của bất phương trình (xét trong phạm vi kiến thức môn đại số)", `${T10_C2}/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/e/checking-solutions-to-two-var-inequalities`),
    item10(2, "v", "Viết bất phương trình bậc nhất hai ẩn", `${T10_C2}/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/constructing-two-variable-linear-inequality-word-problem`, 142),
    item10(2, "a", "Biểu diễn miền nghiệm của bất phương trình trên mặt phẳng tọa độ Oxy", `${T10_C2}/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/a/graphing-inequalities-x-y-plane-review`),
    item10(2, "v", "Biểu diễn miền nghiệm của bất phương trình bậc nhất hai ẩn", `${T10_C2}/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/graphing-inequalities`, 483),
    item10(2, "v", "Biểu diễn miền nghiệm của bất phương trình bậc nhất hai ẩn", `${T10_C2}/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/graphing-linear-inequalities-in-two-variables-example-2`, 183),
    item10(2, "e", "Miền nghiệm của bất phương trình", `${T10_C2}/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/e/graphing_inequalities_2`),
    item10(2, "v", "Tìm nghiệm của bất phương trình bậc nhất hai ẩn", `${T10_C2}/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/constraining-solutions-to-two-variable-linear-inequalities`, 252),
    item10(2, "e", "Điều kiện với nghiệm của bất phương trình bậc nhất hai ẩn", `${T10_C2}/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/e/graphing_inequalities`),
    item10(2, "e", "Biểu diễn nghiệm của bất phương trình bậc nhất hai ẩn trên mặt phẳng tọa độ", `${T10_C2}/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/e/graphically-check-solutions-to-inequalities`),
    item10(2, "v", "Bài toán thực tiễn: Giải bất phương trình bậc nhất hai ẩn", `${T10_C2}/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/solving-two-variable-linear-inequality-word-problem`, 222),
    item10(2, "v", "Bài toán thực tiễn về bất phương trình bậc nhất hai ẩn", `${T10_C2}/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/analyzing-two-variable-linear-inequality`, 260),
    item10(2, "v", "Bài toán thực tiễn: Giải bất phương trình bậc nhất hai ẩn", `${T10_C2}/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/interpreting-visual-linear-inequality-word-problem`, 299),
    item10(2, "e", "Bài toán thực tiễn liên quan đến bất phương trình hai ẩn", `${T10_C2}/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/e/modeling-constraints`),
    item10(2, "quiz", "Bất phương trình và hệ bất phương trình bậc nhất hai ẩn: Bài kiểm tra nhỏ 1", `${T10_C2}/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/quiz/xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt-quiz-1`),
    item10(2, "v", "Viết hệ bất phương trình bậc nhất hai ẩn", `${T10_C2}/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/creating-system-of-inequalities-word-problem`, 240),
    item10(2, "v", "Kiểm tra nghiệm của hệ bất phương trình bậc nhất hai ẩn", `${T10_C2}/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/testing-solutions-for-a-system-of-inequalities`, 75),
    item10(2, "v", "Giải bài toán liên quan đến hệ bất phương trình bậc nhất hai ẩn", `${T10_C2}/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/interpreting-system-of-inequalities-in-context`, 265),
    item10(2, "v", "Biểu diễn miền nghiệm của hệ bất phương trình bậc nhất hai ẩn", `${T10_C2}/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/graphical-system-of-inequalities`, 336),
    item10(2, "e", "Nghiệm của hệ bất phương trình", `${T10_C2}/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/e/checking-solutions-to-systems-of-inequalities`),
    item10(2, "v", "Biểu diễn miền nghiệm của hệ bất phương trình bậc nhất hai ẩn", `${T10_C2}/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/graphing-systems-of-inequalities-2`, 204),
    item10(2, "e", "Miền nghiệm của hệ bất phương trình", `${T10_C2}/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/e/graphing_systems_of_inequalities_2`),
    item10(2, "v", "Bài toán thực tiễn biểu diễn miền nghiệm của hệ bất phương trình bậc nhất hai ẩn", `${T10_C2}/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/u06-l3-t1-we3-graphing-systems-of-inequalities`, 585),
    item10(2, "v", "Giải hệ bất phương trình bậc nhất hai ẩn dựa vào đồ thị", `${T10_C2}/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/constraining-solutions-of-systems-of-inequalities`, 348),
    item10(2, "e", "Điều kiện với nghiệm của hệ bất phương trình", `${T10_C2}/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/e/graphing_systems_of_inequalities`),
    item10(2, "e", "Các bài toán thực tiễn liên quan đến hệ bất phương trình", `${T10_C2}/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/e/modeling-systems-of-linear-inequalities`),
    item10(2, "v", "Bài toán thực tiễn: Giải hệ bất phương trình bậc nhất hai ẩn", `${T10_C2}/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/graph-of-system-of-inequalities-word-problem`, 215),
    item10(2, "quiz", "Bất phương trình và hệ bất phương trình bậc nhất hai ẩn: Bài kiểm tra nhỏ 2", `${T10_C2}/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/quiz/xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt-quiz-2`),
    item10(2, "test", "Bất phương trình và hệ bất phương trình bậc nhất hai ẩn: Bài kiểm tra lớn", `${T10_C2}/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/test/xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt-unit-test`),
    // ==================== TOÁN 10 — CHƯƠNG 3: HỆ THỨC LƯỢNG TRONG TAM GIÁC ====================
    item10(3, "v", "Tỉ số lượng giác trong tam giác vuông", `${T10_C3}/xcb21687ae903a43d:gia-tri-luong-giac-cua-mot-goc-tu-0-den-180-do-toan-lop-10-kntt/v/basic-trigonometry-ii`, 731),
    item10(3, "e", "Mối quan hệ giữa các tỉ số lượng giác trong tam giác vuông", `${T10_C3}/xcb21687ae903a43d:gia-tri-luong-giac-cua-mot-goc-tu-0-den-180-do-toan-lop-10-kntt/e/relate-ratios-in-right-triangles`),
    item10(3, "v", "Chứng minh Định lý Côsin", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-cosines`, 566),
    item10(3, "v", "Chứng minh Định lý Sin", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/proof-law-of-sines`, 394),
    item10(3, "v", "Công thức Heron", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/heron-s-formula`, 283),
    item10(3, "v", "Chứng minh Công thức Heron (phần 1)", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/part-1-of-proof-of-heron-s-formula`, 659),
    item10(3, "v", "Chứng minh Công thức Heron (phần 2)", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/part-2-of-the-proof-of-heron-s-formula`, 728),
    item10(3, "v", "Mối liên hệ giữa bán kính đường tròn nội tiếp, chu vi và diện tích tam giác", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/inradius-perimeter-and-area`, 449),
    item10(3, "v", "Chứng minh công thức tính diện tích tam giác", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/area-circumradius-formula-proof`, 546),
    item10(3, "v", "Tính độ dài cạnh tam giác bằng Định lý Côsin", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-cosines-example`, 278),
    item10(3, "e", "Áp dụng định lý côsin để giải tam giác", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/e/law_of_cosines`),
    item10(3, "v", "Tính độ dài cạnh tam giác bằng Định lý Sin", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-sines`, 358),
    item10(3, "v", "Tìm số đo góc của tam giác bằng Định lý Sin", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-sines-example`, 334),
    item10(3, "e", "Áp dụng định lý sin để giải các bài toán liên quan đến tam giác", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/e/law_of_sines`),
    item10(3, "e", "Sử dụng công thức Heron để tính diện tích tam giác", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/e/finding-area-of-triangle-using-heron-s-formula`),
    item10(3, "v", "Bài toán thực tế tìm số đo góc bằng địnhh lý côsin", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-cosines-missing-angle`, 401),
    item10(3, "v", "Bài toán thực tiễn về Định lý côsin: ngôi sao", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-cosines-word-problem`, 360),
    item10(3, "e", "Bài toán thực tiễn liên quan đến giải tam giác (không phải tam giác vuông)", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/e/law-of-sines-and-cosines-word-problems`),
    item10(3, "a", "Định lý sin và định lý côsin", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/a/laws-of-sines-and-cosines-review`),
    item10(3, "quiz", "Hệ thức lượng trong tam giác: Bài kiểm tra nhỏ 1", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/quiz/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt-quiz-1`),
    item10(3, "test", "Hệ thức lượng trong tam giác: Bài kiểm tra lớn", `${T10_C3}/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/test/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt-unit-test`),
    // ==================== TOÁN 10 — CHƯƠNG 4: VECTƠ ====================
    item10(4, "v", "Ví dụ nhận biết vectơ", `${T10_C4}/xcb21687ae903a43d:cac-khai-niem-mo-dau-toan-lop-10-kntt/v/vector-representations-example`, 156),
    item10(4, "a", "Luyện tập nhận biết vectơ", `${T10_C4}/xcb21687ae903a43d:cac-khai-niem-mo-dau-toan-lop-10-kntt/a/recognizing-vectors`),
    item10(4, "v", "Vectơ bằng nhau", `${T10_C4}/xcb21687ae903a43d:cac-khai-niem-mo-dau-toan-lop-10-kntt/v/equivalent-vectors-examples`, 397),
    item10(4, "v", "Biểu diễn lực bằng vectơ", `${T10_C4}/xcb21687ae903a43d:cac-khai-niem-mo-dau-toan-lop-10-kntt/v/representing-quantities-with-vectors`, 166),
    item10(4, "v", "Giải thích các mệnh đề về vectơ", `${T10_C4}/xcb21687ae903a43d:cac-khai-niem-mo-dau-toan-lop-10-kntt/v/interpreting-statements-about-vectors`, 158),
    item10(4, "e", "Giới thiệu về vectơ", `${T10_C4}/xcb21687ae903a43d:cac-khai-niem-mo-dau-toan-lop-10-kntt/e/equivalent-vectors`),
    item10(4, "v", "Quy tắc hình bình hành trong phép cộng vectơ", `${T10_C4}/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/v/parallelogram-rule-for-vector-addition`, 140),
    item10(4, "e", "Biểu diễn tổng của hai vectơ (quy tắc ba điểm)", `${T10_C4}/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/e/vector-addition-graphical-method`),
    item10(4, "v", "Độ dài của tổng hai vectơ", `${T10_C4}/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/v/mag-vec-sums`, 330),
    item10(4, "e", "Cộng hai vectơ bằng hình minh họa", `${T10_C4}/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/e/vector-addition-graphical`),
    item10(4, "v", "Quy tắc hình bình hành trong phép trừ vectơ", `${T10_C4}/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/v/subtracting-vectors-with-parallelogram-rule`, 166),
    item10(4, "v", "Biểu diễn phép trừ hai vectơ", `${T10_C4}/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/v/subtracting-vectors-exercise-example`, 104),
    item10(4, "v", "Biểu diễn phép cộng và trừ vectơ", `${T10_C4}/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/v/visually-adding-and-subtracting-vectors`, 382),
    item10(4, "quiz", "Vectơ: Bài kiểm tra nhỏ 1", `${T10_C4}/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/quiz/xcb21687ae903a43d:vecto-toan-lop-10-kntt-quiz-1`),
    item10(4, "v", "Bài toán thực tiễn về vectơ: đẩy một chiếc hộp", `${T10_C4}/xcb21687ae903a43d:tich-cua-mot-vecto-voi-mot-so-toan-lop-10-kntt/v/vector-component-in-direction`, 536),
    item10(4, "v", "Giới thiệu tọa độ của vectơ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/vector-introduction-linear-algebra`, 349),
    item10(4, "v", "Giới thiệu tọa độ của vectơ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/introduction-to-vector-components`, 316),
    item10(4, "v", "Xác định tọa độ của vectơ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/example-finding-components-of-a-vector`, 198),
    item10(4, "v", "So sánh tọa độ của các vectơ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/example-comparing-x-components-of-vectors`, 175),
    item10(4, "e", "Xác định tọa độ của vectơ khi biết vị trí điểm đầu và điểm cuối trên mặt phẳng tọa độ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/e/components_of_vectors`),
    item10(4, "v", "Biểu diễn vectơ qua các vectơ đơn vị", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/intro-unit-vector-notation`, 479),
    item10(4, "v", "Tìm vectơ đơn vị của một vectơ cho trước", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/unit-vector-intro`, 302),
    item10(4, "e", "Vectơ đơn vị", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/e/unit-vector`),
    item10(4, "a", "Các dạng biểu diễn vectơ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/a/vector-forms-review`),
    item10(4, "v", "Xác định độ dài của vectơ từ đồ thị", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/example-calcuating-magnitude-of-vector-from-graph`, 218),
    item10(4, "v", "Xác định độ dài của vectơ từ tọa độ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/finding-vector-magnitude-from-components`, 186),
    item10(4, "v", "Tính độ dài của vectơ khi biết tọa độ điểm đầu và điểm cuối", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/vector-magnitude-from-initial-and-terminal-points`, 323),
    item10(4, "e", "Độ dài của vectơ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/e/magnitude-of-vectors`),
    item10(4, "v", "Biểu thức tọa độ của các phép toán vectơ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/adding-and-subtracting-vectors`, 462),
    item10(4, "e", "Phép cộng vectơ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/e/adding_vectors`),
    item10(4, "v", "Biểu diễn phép cộng vectơ trên mặt phẳng tọa độ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/adding-vectors`, 432),
    item10(4, "v", "Phép cộng vectơ khi biết độ dài và hướng (phần 1)", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/mag-dir-vec-sums`, 562),
    item10(4, "e", "Hiệu của hai vectơ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/e/graphically-adding-and-subtracting-vectors`),
    item10(4, "v", "Tích của một vectơ với một số", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/understanding-multiplying-vectors-by-scalars`, 342),
    item10(4, "v", "Tích của vectơ với một số", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/scaling-unit-vector`, 173),
    item10(4, "e", "Tích của một số với một vectơ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/e/scaling_vectors`),
    item10(4, "v", "Biểu thức tọa độ của các phép toán vectơ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/combined-vector-operations-example`, 359),
    item10(4, "e", "Biểu thức tọa độ của các phép toán vectơ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/e/combined-vector-operations`),
    item10(4, "a", "Biểu thức tọa độ của các phép toán vectơ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/a/vector-operations-review`),
    item10(4, "v", "So sánh độ dài giữa hai vectơ có các tọa độ cùng tỉ lệ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/examples-from-understanding-scalar-multiplication-exercise`, 293),
    item10(4, "v", "Phép nhân một vectơ với một số", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/multiplying-vector-by-scalar`, 344),
    item10(4, "e", "Các bài toán liên quan đến phép nhân một số với một vectơ", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/e/understanding-scalar-multiplication`),
    item10(4, "a", "Vectơ: Những câu hỏi thường gặp", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/a/vectors-faq`),
    item10(4, "quiz", "Vectơ: Bài kiểm tra nhỏ 2", `${T10_C4}/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/quiz/xcb21687ae903a43d:vecto-toan-lop-10-kntt-quiz-2`),
    item10(4, "v", "Định nghĩa góc giữa hai vectơ", `${T10_C4}/xcb21687ae903a43d:tich-vo-huong-cua-hai-vecto-toan-lop-10-kntt/v/defining-the-angle-between-vectors`, 1511),
    item10(4, "a", "Tích vô hướng của hai vectơ", `${T10_C4}/xcb21687ae903a43d:tich-vo-huong-cua-hai-vecto-toan-lop-10-kntt/a/dot-products-mvc`),
    item10(4, "v", "Tích vô hướng của hai vectơ", `${T10_C4}/xcb21687ae903a43d:tich-vo-huong-cua-hai-vecto-toan-lop-10-kntt/v/the-dot-product`, 633),
    item10(4, "test", "Vectơ: Bài kiểm tra lớn", `${T10_C4}/xcb21687ae903a43d:tich-vo-huong-cua-hai-vecto-toan-lop-10-kntt/test/xcb21687ae903a43d:vecto-toan-lop-10-kntt-unit-test`),
    // ==================== TOÁN 10 — CHƯƠNG 5: CÁC SỐ ĐẶC TRƯNG CỦA MẪU SỐ LIỆU KHÔNG GHÉP NHÓM ====================
    item10(5, "v", "Số gần đúng và sai số", `${T10_C5}/xcb21687ae903a43d:so-gan-dung-va-sai-so-toan-lop-10-kntt/v/reporting-measurements`, 363),
    item10(5, "v", "Giới thiệu về thống kê: số trung bình, trung vị, mốt", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/statistics-intro-mean-median-and-mode`, 534),
    item10(5, "v", "Ví dụ về số trung bình, trung vị và mốt", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/mean-median-and-mode`, 235),
    item10(5, "e", "Số trung bình, trung vị và mốt", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/e/mean_median_and_mode`),
    item10(5, "a", "Tìm số trung bình cộng", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/a/calculating-the-mean`),
    item10(5, "e", "Tìm số trung bình cộng", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/e/calculating-the-mean`),
    item10(5, "e", "Tìm số trung bình cộng của một mẫu số liệu cho trước", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/e/calculating-the-mean-from-various-data-displays`),
    item10(5, "v", "Tìm giá trị còn thiếu trong mẫu số liệu khi biết số trung bình cộng", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/using-mean-to-find-missing-value`, 303),
    item10(5, "e", "Tìm giá trị còn thiếu trong mẫu số liệu khi biết số trung bình cộng", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/e/find-a-missing-value-given-the-mean`),
    item10(5, "e", "Tìm trung vị", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/e/calculating-the-median`),
    item10(5, "e", "Tìm trung vị khi dữ liệu được trình bày theo các cách khác nhau", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/e/calculating-the-median-from-data-displays`),
    item10(5, "v", "Xác định khoảng chứa trung vị của mẫu số liệu dựa vào biểu đồ tần số ghép nhóm", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/median-histogram`, 148),
    item10(5, "e", "Tìm số trung bình và trung vị từ biểu đồ", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/e/mean-median-displays`),
    item10(5, "a", "Số trung bình cộng, trung vị và mốt", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/a/mean-median-and-mode-review`),
    item10(5, "v", "Số trung bình và trung vị của các mẫu số liệu khác nhau", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/comparing-means-and-medians`, 389),
    item10(5, "v", "So sánh số trung bình của hai mẫu số liệu", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/comparing-distribution-means`, 469),
    item10(5, "a", "Số trung bình cộng là điểm cân bằng của tập hợp số liệu", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/a/mean-as-the-balancing-point`),
    item10(5, "a", "Chọn số đặc trưng đo xu thế trung tâm \"thích hợp nhất\"", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/a/choosing-the-best-measure-of-center`),
    item10(5, "v", "Loại bỏ giá trị ngoại lệ trong mẫu số liệu", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/impact-on-median-and-mean-when-removing-lowest-value-example`, 337),
    item10(5, "e", "Ảnh hưởng của việc thay đổi vị trí, thêm hoặc bỏ một số liệu trong mẫu số liệu", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/e/effects-of-shifting-adding-removing-data-point`),
    item10(5, "v", "Tăng giá trị ngoại lệ trong mẫu số liệu", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/impact-on-median-and-mean-when-increasing-highest-value`, 256),
    item10(5, "quiz", "Các số đặc trưng của mẫu số liệu không ghép nhóm: Bài kiểm tra nhỏ 1", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/quiz/xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt-quiz-1`),
    item10(5, "v", "Các số đặc trưng đo mức độ phân tán của mẫu số liệu", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/range-variance-and-standard-deviation-as-measures-of-dispersion`, 754),
    item10(5, "v", "Bài toán thực tiễn về trung vị và khoảng biến thiên", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/median-and-range-puzzle`, 415),
    item10(5, "e", "Bài toán thực tiễn về trung vị và khoảng biến thiên", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/e/median-and-range-puzzlers`),
    item10(5, "a", "Khoảng tứ phân vị", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/a/interquartile-range-review`),
    item10(5, "v", "Khoảng tứ phân vị", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/calculating-interquartile-range-iqr`, 372),
    item10(5, "e", "Khoảng tứ phân vị", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/e/calculating-the-interquartile-range--iqr-`),
    item10(5, "v", "Phương sai của mẫu số liệu", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/variance-of-a-population`, 485),
    item10(5, "v", "Phương sai của mẫu số liệu", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/sample-variance`, 638),
    item10(5, "e", "Phương sai", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/e/variance`),
    item10(5, "a", "Tìm hiểu về mức độ phân tán và độ lệch chuẩn", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/a/introduction-to-standard-deviation`),
    item10(5, "a", "Tính toán độ lệch chuẩn theo từng bước", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/a/calculating-standard-deviation-step-by-step`),
    item10(5, "v", "Độ lệch chuẩn của mẫu số liệu", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/population-standard-deviation`, 485),
    item10(5, "e", "Độ lệch chuẩn của một mẫu số liệu", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/e/standard_deviation_of_a_population`),
    item10(5, "a", "Ôn tập: Độ lệch chuẩn", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/a/concept-check-standard-deviation`),
    item10(5, "v", "So sánh độ lệch chuẩn của các mẫu số liệu biểu diễn bằng biểu đồ chấm", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/visual-standard-deviation`, 229),
    item10(5, "e", "Đánh giá độ lệch chuẩn bằng trực quan", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/e/visual-standard-deviation`),
    item10(5, "v", "Số trung bình và độ lệch chuẩn với trung vị và khoảng tứ phân vị", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/mean-and-standard-deviation-versus-median-and-iqr`, 479),
    item10(5, "quiz", "Các số đặc trưng của mẫu số liệu không ghép nhóm: Bài kiểm tra nhỏ 2", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/quiz/xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt-quiz-2`),
    item10(5, "test", "Các số đặc trưng của mẫu số liệu không ghép nhóm: Bài kiểm tra lớn", `${T10_C5}/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/test/xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt-unit-test`),
    // ==================== TOÁN 10 — CHƯƠNG 6: HÀM SỐ, ĐỒ THỊ VÀ ỨNG DỤNG ====================
    item10(6, "v", "Hàm số là gì?", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/what-is-a-function`, 477),
    item10(6, "v", "Nhận diện hàm số từ mô tả bằng từ", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/recognizing-functions-example-1`, 91),
    item10(6, "v", "Bài toán về nhận diện hàm số từ mô tả bằng từ", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/recognizing-functions-example-5`, 203),
    item10(6, "v", "Nhận diện hàm số qua đồ thị", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/graphical-relations-and-functions`, 247),
    item10(6, "v", "Một đường thẳng song song với trục tung có phải là đồ thị của một hàm số không?", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/recognizing-functions-example-2`, 100),
    item10(6, "e", "Nhận diện hàm số qua đồ thị", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/e/recog-func-2`),
    item10(6, "v", "Tập xác định của hàm số", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/domain-of-a-function-intro`, 405),
    item10(6, "e", "Tìm tập xác định của hàm số", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/e/domain-of-algebraic-functions`),
    item10(6, "v", "Xác định giá trị thuộc tập xác định của hàm số", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/determine-values-domain`, 297),
    item10(6, "v", "Ví dụ về tìm tập xác định của hàm số", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/find-domain-function`, 265),
    item10(6, "v", "Tập giá trị của hàm số", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/range-of-a-function`, 399),
    item10(6, "e", "Xác định các giá trị thuộc tập xác định", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/e/values-in-domain`),
    item10(6, "v", "Ví dụ: Tìm tập xác định của hàm số", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/domain-of-a-modeling-function-example-1`, 139),
    item10(6, "v", "Bài toán thực tiễn: Tìm tập xác định của hàm số ", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/domain-of-a-modeling-function-example-3`, 334),
    item10(6, "v", "Ví dụ: Tìm tập xác định của hàm số (số nguyên dương)", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/domain-of-a-modeling-function-example-2`, 154),
    item10(6, "e", "Bài toán thực tiễn liên quan đến tập xác định của hàm số", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/e/interpreting-domain`),
    item10(6, "v", "Ví dụ: Tìm tập xác định của hàm số thông qua đồ thị", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/domain-and-range-from-graphs`, 214),
    item10(6, "e", "Tìm tập xác định và tập giá trị khi biết đồ thị hàm số", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/e/domain_and_range_0.5`),
    item10(6, "e", "Tính giá trị của hàm số", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/e/evaluate-functions`),
    item10(6, "v", "Bài tập: Tính giá trị của hàm số bằng đồ thị", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/understanding-function-notation-example-2`, 44),
    item10(6, "e", "Tính giá trị hàm số khi biết đồ thị của hàm số đó", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/e/evaluate-functions-from-their-graph`),
    item10(6, "v", "Ví dụ: Tính giá trị của hàm số từ đồ thị", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/evaluating-a-function-expression`, 83),
    item10(6, "e", "Tính giá trị biểu thức đại số chứa giá trị hàm số", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/e/functions_2`),
    item10(6, "v", "Ví dụ: Xác định giá trị biến số tương ứng với giá trị hàm số (dạng công thức)", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/finding-input-given-function-output-formula`, 100),
    item10(6, "e", "Tìm giá trị biến số và giá trị hàm số bằng cách giải phương trình", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/e/functions_matching_inputs_outputs`),
    item10(6, "v", "Xác định giá trị biến số tương ứng với giá trị hàm số từ đồ thị", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/matching-function-input-to-output-with-graph`, 67),
    item10(6, "v", "Ví dụ: Giải bài toán liên quan đến đồ thị hàm số", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/different-inputs-giving-same-value-for-function`, 108),
    item10(6, "e", "Tìm giá trị biến số và giá trị hàm số thông qua đồ thị", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/e/match-inputs-to-outputs-from-a-graph`),
    item10(6, "v", "Sự biến thiên và dấu của hàm số", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/increasing-decreasing-positive-and-negative-intervals`, 356),
    item10(6, "e", "Khoảng nghịch biến và khoảng đồng biến", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/e/increasing-decreasing-intervals-of-functions`),
    item10(6, "v", "Ví dụ về hàm số", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/understanding-function-notation-example-3`, 133),
    item10(6, "v", "Bài toán về hàm số: ngân hàng", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/interpreting-function-notation-example-1`, 204),
    item10(6, "e", "Bài toán thực tiễn liên quan đến hàm số cho bằng công thức", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/e/function-notation-in-context`),
    item10(6, "v", "Bài toán về hàm số: bãi biển", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/interpreting-function-notation-example-2`, 156),
    item10(6, "quiz", "Hàm số, đồ thị và ứng dụng: Bài kiểm tra nhỏ 1", `${T10_C6}/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/quiz/xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt-quiz-1`),
    item10(6, "v", "Vẽ đồ thị hàm số bậc hai", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/graphing-a-parabola-using-roots-and-vertex`, 281),
    item10(6, "e", "Vẽ đồ thị hàm số bậc hai được viết theo dạng chuẩn", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/e/graphing_parabolas_0.5`),
    item10(6, "e", "Vẽ đồ thị hàm số bậc hai khi được viết ở nhiều dạng", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/e/graphing_parabolas_2`),
    item10(6, "a", "Giới thiệu về đường parabol", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/a/parabolas-intro`),
    item10(6, "v", "Giới thiệu về đường parabol", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/parabolas-intro`, 494),
    item10(6, "e", "Giới thiệu về đường parabol", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/e/parabolas-intro`),
    item10(6, "v", "Tính chất của hàm số bậc hai", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/finding-features-of-quadratic-functions`, 503),
    item10(6, "e", "Tính chất của hàm số bậc hai", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/e/rewriting-expressions-to-reveal-information`),
    item10(6, "v", "Tìm đỉnh và giao điểm của đồ thị hàm số với trục hoành", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/rewriting-a-quadratic-function-to-find-roots-and-vertex`, 509),
    item10(6, "v", "Xác định đỉnh và trục đối xứng của đồ thị hàm số bậc hai", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/quadratic-functions-2`, 442),
    item10(6, "v", "Xác định đỉnh của đồ thị hàm số bậc hai", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/ex3-completing-the-square`, 340),
    item10(6, "e", "Bài toán liên quan đến tính chất của hàm số bậc hai", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/e/identifying-and-using-quadratic-forms`),
    item10(6, "v", "Giải bài toán bằng cách ứng dụng đồ thị hàm số bậc hai", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/interpret-parabola-context`, 154),
    item10(6, "e", "Bài toán thực tiễn liên quan đến đường parabol", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/e/interpreting-parabolas`),
    item10(6, "v", "Ví dụ 2: Giải bài toán bằng cách ứng dụng đồ thị hàm số bậc hai", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/interpret-a-quadratic-graph`, 157),
    item10(6, "e", "Ví dụ 2: Giải bài toán bằng cách ứng dụng đồ thị hàm số bậc hai", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/e/interpret-quadratic-graph`),
    item10(6, "v", "Giải bài toán bằng cách lập phương trình bậc hai: quả bóng", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/application-problem-with-quadratic-formula`, 353),
    item10(6, "e", "Các bài toán thực tiễn liên quan đến phương trình bậc hai (dạng chuẩn)", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/e/key-features-quadratics`),
    item10(6, "quiz", "Hàm số, đồ thị và ứng dụng: Bài kiểm tra nhỏ 2", `${T10_C6}/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/quiz/xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt-quiz-2`),
    item10(6, "v", "Giải bất phương trình bậc hai một ẩn", `${T10_C6}/xcb21687ae903a43d:dau-cua-tam-thuc-bac-hai-toan-lop-10-kntt/v/quadratic-inequality-example`, 461),
    item10(6, "v", "Giải bất phương trình bậc hai một ẩn (ví dụ 2)", `${T10_C6}/xcb21687ae903a43d:dau-cua-tam-thuc-bac-hai-toan-lop-10-kntt/v/quadratic-inequality-example-2`, 474),
    item10(6, "v", "Một số phương pháp giải bất phương trình bậc hai một ẩn", `${T10_C6}/xcb21687ae903a43d:dau-cua-tam-thuc-bac-hai-toan-lop-10-kntt/v/quadratic-inequalities-visual-explanation`, 593),
    item10(6, "v", "Bài toán thực tiễn: Giải bất phương trình bậc hai một ẩn", `${T10_C6}/xcb21687ae903a43d:dau-cua-tam-thuc-bac-hai-toan-lop-10-kntt/v/quadratic-inequality-word-problem`, 600),
    item10(6, "a", "Cách giải phương trình chứa căn bậc hai", `${T10_C6}/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/a/solve-square-root-equations-basic-examples`),
    item10(6, "v", "Giải phương trình quy về phương trình bậc hai: trường hợp vô nghiệm", `${T10_C6}/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/v/solving-square-root-equations-w-no-solution`, 239),
    item10(6, "v", "Giải phương trình quy về phương trình bậc hai", `${T10_C6}/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/v/extraneous-solutions-to-radical-equations`, 670),
    item10(6, "v", "Giải phương trình quy về phương trình bậc hai", `${T10_C6}/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/v/extraneous-solutions-of-radical-equations`, 323),
    item10(6, "v", "Giải phương trình quy về phương trình bậc hai: một nghiệm", `${T10_C6}/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/v/solving-radical-equations`, 191),
    item10(6, "v", "Giải phương trình quy về phương trình bậc hai: hai nghiệm phân biệt", `${T10_C6}/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/v/solving-square-root-equations-w-two-solutions`, 329),
    item10(6, "e", "Giải phương trình quy về phương trình bậc hai", `${T10_C6}/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/e/solve-square-root-equations-basic`),
    item10(6, "e", "Phương trình chứa căn bậc hai", `${T10_C6}/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/e/solve-square-root-equations-advanced`),
    item10(6, "quiz", "Hàm số, đồ thị và ứng dụng: Bài kiểm tra nhỏ 3", `${T10_C6}/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/quiz/xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt-quiz-3`),
    item10(6, "test", "Hàm số, đồ thị và ứng dụng: Bài kiểm tra lớn", `${T10_C6}/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/test/xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt-unit-test`),
    // ==================== TOÁN 10 — CHƯƠNG 7: PHƯƠNG PHÁP TỌA ĐỘ TRONG MẶT PHẲNG ====================
    item10(7, "a", "Dạng chuẩn của phương trình bậc nhất hai ẩn", `${T10_C7}/xcb21687ae903a43d:phuong-trinh-duong-thang-toan-lop-10-kntt/a/standard-form-review`),
    item10(7, "v", "Đường thẳng 5x+2y=20", `${T10_C7}/xcb21687ae903a43d:phuong-trinh-duong-thang-toan-lop-10-kntt/v/plotting-x-y-relationships`, 269),
    item10(7, "e", "Vẽ đường thẳng biểu diễn tập nghiệm của phương trình bậc nhất hai ẩn", `${T10_C7}/xcb21687ae903a43d:phuong-trinh-duong-thang-toan-lop-10-kntt/e/graph-from-standard-form-equation`),
    item10(7, "v", "Viết phương trình dạng y = ax + b dưới dạng ax + by = c", `${T10_C7}/xcb21687ae903a43d:phuong-trinh-duong-thang-toan-lop-10-kntt/v/converting-from-slope-intercept-to-standard-form`, 309),
    item10(7, "e", "Đưa phương trình về dạng chuẩn ax+by=c", `${T10_C7}/xcb21687ae903a43d:phuong-trinh-duong-thang-toan-lop-10-kntt/e/converting_between_slope_intercept_and_standard_form`),
    item10(7, "quiz", "Phương pháp tọa độ trong mặt phẳng: Bài kiểm tra nhỏ 1", `${T10_C7}/xcb21687ae903a43d:phuong-trinh-duong-thang-toan-lop-10-kntt/quiz/xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt-quiz-1`),
    item10(7, "v", "Khoảng cách từ một điểm đến một đường thẳng", `${T10_C7}/xcb21687ae903a43d:vi-tri-tuong-doi-giua-hai-duong-thang-goc-va-khoang-cach-toan-lop-10-kntt/v/distance-between-a-point-and-a-line`, 332),
    item10(7, "v", "Viết phương trình chính tắc của đường tròn", `${T10_C7}/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/writing-standard-equation-of-circle`, 340),
    item10(7, "e", "Viết phương trình chính tắc của đường tròn", `${T10_C7}/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/e/write-the-equation-of-a-circle`),
    item10(7, "v", "Tìm tâm và bán kính đường tròn khi biết hình biểu diễn", `${T10_C7}/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/center-and-radius-of-circle-from-graph`, 230),
    item10(7, "e", "Tìm tâm và bán kính đường tròn khi biết hình biểu diễn", `${T10_C7}/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/e/find-the-features-of-a-circle-from-its-graph`),
    item10(7, "v", "Tìm tâm và bán kính của đường tròn khi biết phương trình chính tắc", `${T10_C7}/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/radius-and-center-for-a-circle-equation-in-standard-form`, 231),
    item10(7, "e", "Tìm tâm và bán kính của đường tròn khi biết phương trình chính tắc", `${T10_C7}/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/e/equation_of_a_circle_1`),
    item10(7, "v", "Tìm tâm và bán kính của đường tròn khi biết phương trình tổng quát", `${T10_C7}/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/completing-the-square-to-write-equation-in-standard-form-of-a-circle`, 260),
    item10(7, "e", "Tìm tâm và bán kính của đường tròn khi biết phương trình tổng quát", `${T10_C7}/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/e/equation_of_a_circle_2`),
    item10(7, "v", "Vẽ đường tròn từ các dữ kiện cho sẵn", `${T10_C7}/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/graphing-circles-from-features`, 129),
    item10(7, "e", "Vẽ hình tròn từ các dữ kiện cho sẵn", `${T10_C7}/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/e/graph-a-circle-according-to-its-features`),
    item10(7, "v", "Vẽ đường tròn khi biết phương trình chính tắc", `${T10_C7}/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/graphing-a-circle-from-standard-equation`, 314),
    item10(7, "e", "Vẽ đường tròn khi biết phương trình chính tắc", `${T10_C7}/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/e/graphing_circles`),
    item10(7, "e", "Vẽ đường tròn khi biết phương trình tổng quát", `${T10_C7}/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/e/graphing_circles_2`),
    item10(7, "a", "Phương trình đường tròn", `${T10_C7}/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/a/circle-equation-review`),
    item10(7, "quiz", "Phương pháp tọa độ trong mặt phẳng: Bài kiểm tra nhỏ 2", `${T10_C7}/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/quiz/xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt-quiz-2`),
    item10(7, "test", "Phương pháp tọa độ trong mặt phẳng: Bài kiểm tra lớn", `${T10_C7}/xcb21687ae903a43d:ba-duong-conic-toan-lop-10-kntt/test/xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt-unit-test`),
    // ==================== TOÁN 10 — CHƯƠNG 8: ĐẠI SỐ TỔ HỢP ====================
    item10(8, "e", "Quy tắc đếm", `${T10_C8}/xcb21687ae903a43d:quy-tac-dem-toan-lop-10-kntt/e/fundamental-counting-principle`),
    item10(8, "v", "Công thức hoán vị và chỉnh hợp", `${T10_C8}/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/permutation-formula`, 455),
    item10(8, "v", "0! ", `${T10_C8}/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/zero-factorial-or-0`, 290),
    item10(8, "v", "Bài toán thực tiễn về giai thừa: sắp xếp chỗ ngồi", `${T10_C8}/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/factorial-and-counting-seat-arrangements`, 333),
    item10(8, "e", "Chỉnh hợp", `${T10_C8}/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/e/permutations_1`),
    item10(8, "v", "Bài toán thực tiễn về chỉnh hợp: chọn từ", `${T10_C8}/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/possible-three-letter-words`, 339),
    item10(8, "v", "Bài toán thực tiễn về chỉnh hợp: màu sắc", `${T10_C8}/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/permutations-and-combinations-1`, 225),
    item10(8, "v", "Bài toán thực tiễn về chỉnh hợp: bầu cử", `${T10_C8}/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/permutations-and-combinations-2`, 139),
    item10(8, "v", "Giới thiệu về tổ hợp", `${T10_C8}/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/introduction-to-combinations`, 378),
    item10(8, "v", "Công thức tính tổ hợp", `${T10_C8}/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/combination-formula`, 677),
    item10(8, "v", "Bài toán thực tiễn về tổ hợp: bắt tay", `${T10_C8}/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/handshaking-combinations`, 449),
    item10(8, "v", "Bài toán thực tiễn về tổ hợp: Số cách sắp xếp 9 lá bài", `${T10_C8}/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/permutations-and-combinations-3`, 462),
    item10(8, "e", "Tổ hợp", `${T10_C8}/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/e/combinations_1`),
    item10(8, "e", "Hoán vị và tổ hợp", `${T10_C8}/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/e/permutations_and_combinations_2`),
    item10(8, "quiz", "Đại số tổ hợp: Bài kiểm tra nhỏ 1", `${T10_C8}/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/quiz/xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt-quiz-1`),
    item10(8, "v", "Giới thiệu về nhị thức Newton", `${T10_C8}/xcb21687ae903a43d:nhi-thuc-newton-toan-lop-10-kntt/v/binomial-theorem`, 795),
    item10(8, "v", "Xác định hệ số của hạng tử trong khai triển nhị thức", `${T10_C8}/xcb21687ae903a43d:nhi-thuc-newton-toan-lop-10-kntt/v/coefficient-in-binomial-expansion`, 521),
    item10(8, "e", "Nhị thức Newton (tiếp theo)", `${T10_C8}/xcb21687ae903a43d:nhi-thuc-newton-toan-lop-10-kntt/e/binomial-theorem-8-2`),
    item10(8, "test", "Đại số tổ hợp: Bài kiểm tra lớn", `${T10_C8}/xcb21687ae903a43d:nhi-thuc-newton-toan-lop-10-kntt/test/xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt-unit-test`),
    // ==================== TOÁN 10 — CHƯƠNG 9: TÍNH XÁC SUẤT THEO ĐỊNH NGHĨA CỔ ĐIỂN ====================
    item10(9, "v", "Không gian mẫu của công việc được thực hiện với hai hành động trở lên", `${T10_C9}/xcb21687ae903a43d:bien-co-va-dinh-nghia-co-dien-cua-xac-suat-lop-10/v/compound-sample-spaces`, 550),
    item10(9, "v", "Bài toán thực tiễn về quy tắc đếm: chậu hoa", `${T10_C9}/xcb21687ae903a43d:bien-co-va-dinh-nghia-co-dien-cua-xac-suat-lop-10/v/counting-pot-and-flower-scenarios`, 155),
    item10(9, "e", "Không gian mẫu của công việc được thực hiện với hai hành động trở lên", `${T10_C9}/xcb21687ae903a43d:bien-co-va-dinh-nghia-co-dien-cua-xac-suat-lop-10/e/sample-spaces-for-compound-events`),
    item10(9, "e", "Một số bài toán tính xác suất đơn giản", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/e/probability_1`),
    item10(9, "v", "Bài toán tính xác suất khi tung xúc xắc", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/events-and-outcomes-2`, 315),
    item10(9, "v", "Tính xác suất bằng quy tắc đếm", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/events-and-outcomes-3`, 129),
    item10(9, "v", "Xác suất biến cố bao gồm hai hành động trở lên", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-from-compound-sample-space`, 303),
    item10(9, "v", "Đếm số kết quả có thể xảy ra bằng sơ đồ cây", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/tree-diagram-to-count-outcomes`, 271),
    item10(9, "e", "Xác suất của biến cố bao gồm hai hành động trở lên", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/e/compound-events`),
    item10(9, "v", "Tính xác suất bằng cách sử dụng công thức tính tổ hợp", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-using-combinations`, 550),
    item10(9, "v", "Bài toán thực tiễn về tính xác suất bằng tổ hợp: dầu ô liu", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-permutations-combinations-taste-testing`, 226),
    item10(9, "v", "Bài toán thực tiễn tính xác suất bằng tổ hợp: hội nghị", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-combinations-choosing-groups`, 219),
    item10(9, "v", "Bài toán thực tiễn tính xác suất bằng tổ hợp: chọn lá bài", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-combinations-example-choosing-cards`, 149),
    item10(9, "v", "Bài toán thực tiễn tính xác suất bằng chỉnh hợp: bầu cử", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-of-dependent-events`, 143),
    item10(9, "v", "Bài toán thực tiễn tính xác suất bằng tổ hợp: chia lá bài", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-of-dependent-events-2`, 651),
    item10(9, "v", "Bài toán thực tiễn về tính xác suất: tung đồng xu 5 lần", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/exactly-three-heads-in-five-flips`, 411),
    item10(9, "v", "Khái quát công thức tính xác suất bằng tổ hợp: tung đồng xu ", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/generalizing-with-binomial-coefficients-bit-advanced`, 700),
    item10(9, "v", "Bài toán thực tiễn tính xác suất bằng tổ hợp: xổ số", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/permutations-and-combinations-4`, 310),
    item10(9, "v", "Bài toán thực tế: Tính xác suất trúng xổ số mega", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/mega-millions-jackpot-probability`, 330),
    item10(9, "e", "Tính xác suất bằng chỉnh hợp và tổ hợp", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/e/probability_with_perm_comb`),
    item10(9, "quiz", "Tính xác suất theo định nghĩa cổ điển: Bài kiểm tra nhỏ 1", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/quiz/xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt-quiz-1`),
    item10(9, "test", "Tính xác suất theo định nghĩa cổ điển: Bài kiểm tra lớn", `${T10_C9}/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/test/xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt-unit-test`),
    // ==================== TOÁN 10 — CHƯƠNG 10: CHUYÊN ĐỀ 2: PHƯƠNG PHÁP QUY NẠP TOÁN HỌC. NHỊ THỨC NEWTON ====================
    item10(10, "v", "Chứng minh công thức tính tổng n số hạng đầu tiên của cấp số cộng bằng phương pháp quy nạp ", `${T10_C10}/xcb21687ae903a43d:phuong-phap-quy-nap-toan-hoc-toan-lop-10-kntt/v/proof-by-induction`, 563),
    item10(10, "v", "Chứng minh công thức tính n số hạng đầu tiên của cấp số cộng", `${T10_C10}/xcb21687ae903a43d:phuong-phap-quy-nap-toan-hoc-toan-lop-10-kntt/v/alternate-proof-to-induction-for-integer-sum`, 212),
    item10(10, "v", "Tam giác Pascal và khai triển nhị thức", `${T10_C10}/xcb21687ae903a43d:nhi-thuc-newton-chuyen-de-toan-lop-10-kntt/v/pascals-triangle-binomial-theorem`, 500),
    item10(10, "v", "Tam giác Pascal & Tổ hợp", `${T10_C10}/xcb21687ae903a43d:nhi-thuc-newton-chuyen-de-toan-lop-10-kntt/v/binomial-theorem-intuition`, 246),
    item10(10, "e", "Khai triển nhị thức", `${T10_C10}/xcb21687ae903a43d:nhi-thuc-newton-chuyen-de-toan-lop-10-kntt/e/binomial-theorem`),
    // ==================== THỬ THÁCH KHÓA HỌC TOÁN 10 ====================
    item10(0, 'test', 'Thử thách của khóa học Toán 10 (Tinh thông toàn khóa)', `${T10_BASE}/test/xcb21687ae903a43d:course-challenge`)
  ];

  const TOAN_10_EXERCISES = TOAN_10_ALL_ITEMS.filter((x) => x.kind === 'e');
  const TOAN_10_VIDEOS = TOAN_10_ALL_ITEMS.filter((x) => x.kind === 'v');
  const TOAN_10_ARTICLES = TOAN_10_ALL_ITEMS.filter((x) => x.kind === 'a');
  const TOAN_10_QUIZZES_TESTS = TOAN_10_ALL_ITEMS.filter((x) => x.kind === 'quiz' || x.kind === 'test');
  const TOAN_10_MASTERY = TOAN_10_ALL_ITEMS.filter((x) => x.kind === 'e' || x.kind === 'quiz' || x.kind === 'test');
  // 1. Default Full Toán 10: Strictly chapter-by-chapter small exercises -> quizzes -> unit tests (111 items, C1->C10, NO premature Course Challenge!)
  const TOAN_10_MASTERY_SEQUENTIAL = TOAN_10_ALL_ITEMS.filter(
    (x) => x.chapter > 0 && (x.kind === 'e' || x.kind === 'quiz' || x.kind === 'test')
  );
  // 2. Leapfrog (Nhảy cóc) Full Toán 10: Quizzes -> Unit Tests per chapter (C1..C9) + standalone exercise in C10 (25 items!)
  const TOAN_10_MASTERY_LEAPFROG = TOAN_10_ALL_ITEMS.filter(
    (x) =>
      x.chapter > 0 &&
      (x.kind === 'quiz' || x.kind === 'test' || (x.chapter === 10 && x.kind === 'e'))
  );
  const TOAN_10_COURSE_CHALLENGE = TOAN_10_ALL_ITEMS.filter(
    (x) => x.chapter === 0 && x.kind === 'test'
  );
  const TOAN_10_EXERCISE_SLUGS = new Set(TOAN_10_EXERCISES.map((x) => x.slug));

  const TOAN_10_QUIZ_COVERED_EXERCISES = {};
  const TOAN_10_CHAPTER_EXERCISES = {};
  {
    let pendingExSlugs = [];
    let prevChapter = -1;
    for (const it of TOAN_10_ALL_ITEMS) {
      if (it.chapter <= 0) continue;
      if (it.chapter !== prevChapter) {
        pendingExSlugs = [];
        prevChapter = it.chapter;
      }
      if (!TOAN_10_CHAPTER_EXERCISES[it.chapter]) TOAN_10_CHAPTER_EXERCISES[it.chapter] = [];
      if (it.kind === 'e') {
        pendingExSlugs.push(it.slug);
        TOAN_10_CHAPTER_EXERCISES[it.chapter].push(it.slug);
      } else if (it.kind === 'quiz') {
        TOAN_10_QUIZ_COVERED_EXERCISES[it.slug] = [...pendingExSlugs];
        pendingExSlugs = [];
      }
    }
  }

  const TOAN_10_CHAPTER_META = [
    { chapter: 1, title: "Chương 1: Mệnh đề và tập hợp", shortTitle: "C1 • Mệnh đề & Tập hợp", unitUrl: T10_C1, unitId: "xd61fd90f8d33886e" },
    { chapter: 2, title: "Chương 2: Bất phương trình và hệ bất phương trình bậc nhất hai ẩn", shortTitle: "C2 • BPT & Hệ BPT 2 ẩn", unitUrl: T10_C2, unitId: "xcae3a4f06285d320" },
    { chapter: 3, title: "Chương 3: Hệ thức lượng trong tam giác", shortTitle: "C3 • Hệ thức lượng Δ", unitUrl: T10_C3, unitId: "x184b16aa1ae392a2" },
    { chapter: 4, title: "Chương 4: Vectơ", shortTitle: "C4 • Vectơ", unitUrl: T10_C4, unitId: "xdb63e255c1ccdaf2" },
    { chapter: 5, title: "Chương 5: Các số đặc trưng của mẫu số liệu không ghép nhóm", shortTitle: "C5 • Thống kê mẫu số liệu", unitUrl: T10_C5, unitId: "x6089fab4f4445e26" },
    { chapter: 6, title: "Chương 6: Hàm số, đồ thị và ứng dụng", shortTitle: "C6 • Hàm số & Đồ thị", unitUrl: T10_C6, unitId: "xbebde3b7c3c0a168" },
    { chapter: 7, title: "Chương 7: Phương pháp tọa độ trong mặt phẳng", shortTitle: "C7 • Tọa độ mặt phẳng Oxy", unitUrl: T10_C7, unitId: "x05a88e6681ac615a" },
    { chapter: 8, title: "Chương 8: Đại số tổ hợp", shortTitle: "C8 • Đại số tổ hợp", unitUrl: T10_C8, unitId: "x1a4e964c380b4127" },
    { chapter: 9, title: "Chương 9: Tính xác suất theo định nghĩa cổ điển", shortTitle: "C9 • Xác suất cổ điển", unitUrl: T10_C9, unitId: "x1d1de2b0ace0d36a" },
    { chapter: 10, title: "Chương 10: Chuyên đề 2: Phương pháp quy nạp toán học. Nhị thức Newton", shortTitle: "C10 • Quy nạp & Nhị thức Newton", unitUrl: T10_C10, unitId: "x860f142bac0f29e9" },
    { chapter: 0, title: 'Thử thách toàn khóa Toán 10', shortTitle: 'Toàn khóa T10', unitUrl: T10_BASE, unitId: "xcb21687ae903a43d" }
  ];

  function getExercisesCoveredByQuiz(quizSlug) {
    if (QUIZ_COVERED_EXERCISES[quizSlug]) return [...QUIZ_COVERED_EXERCISES[quizSlug]];
    if (TOAN_11_QUIZ_COVERED_EXERCISES[quizSlug]) return [...TOAN_11_QUIZ_COVERED_EXERCISES[quizSlug]];
    if (TOAN_10_QUIZ_COVERED_EXERCISES[quizSlug]) return [...TOAN_10_QUIZ_COVERED_EXERCISES[quizSlug]];
    return [];
  }

  function getExercisesInChapter(chapterNum, grade = 12) {
    const g = Number(grade);
    const map = g === 10 ? TOAN_10_CHAPTER_EXERCISES : (g === 11 ? TOAN_11_CHAPTER_EXERCISES : CHAPTER_EXERCISES);
    return map[chapterNum] ? [...map[chapterNum]] : [];
  }

  function detectGradeFromUrl(url) {
    const s = String(url || '');
    if (/toan-lop-10|xcb21687ae903a43d/i.test(s)) return 10;
    if (/toan-lop-11|xe94abefcd88472f9/i.test(s)) return 11;
    if (/toan-lop-12|x25f2cdba93ea2a96/i.test(s)) return 12;
    const slugM = s.match(/\/(?:e|v|a|quiz|test)\/([^/?#]+)/);
    if (slugM && TOAN_10_EXERCISE_SLUGS.has(slugM[1])) return 10;
    if (slugM && TOAN_11_EXERCISE_SLUGS.has(slugM[1])) return 11;
    return 12;
  }

  function detectGradeFromScope(scope) {
    const s = String(scope || '');
    if (/toan10|^t10_chapter_|videos_lop_10/i.test(s)) return 10;
    if (/toan11|^t11_chapter_|videos_lop_11/i.test(s)) return 11;
    return 12;
  }

  const CHAPTER_META = [
    { chapter: 1, title: 'Chương 1: Ứng dụng đạo hàm', shortTitle: 'C1 • Đạo hàm', unitUrl: C1, unitId: 'x4fe8225a89b9385a' },
    { chapter: 2, title: 'Chương 2: Vectơ & Hệ trục Oxyz', shortTitle: 'C2 • Oxyz', unitUrl: C2, unitId: 'x4e8ef884e8e1c6c2' },
    { chapter: 3, title: 'Chương 3: Nguyên hàm & Tích phân', shortTitle: 'C3 • Tích phân', unitUrl: C3, unitId: 'xff8d2672d9111249' },
    { chapter: 4, title: 'Chương 4: Xác suất có điều kiện', shortTitle: 'C4 • Xác suất', unitUrl: C4, unitId: 'x025b6385fc731502' },
    { chapter: 0, title: 'Thử thách toàn khóa Toán 12', shortTitle: 'Toàn khóa', unitUrl: BASE, unitId: 'x25f2cdba93ea2a96' }
  ];

  /**
   * Supported Scopes:
   * - 'single_current'           : Default! Lock to current exercise/video/article
   * - 'mastery_full_toan12'      : 👑 Tinh thông FULL Toán 12 — Mặc định: Từng bài nhỏ → KT nhỏ → KT lớn (33 mục, C1→C3→C4, KHÔNG nhảy sớm vào Thử thách khóa!)
   * - 'mastery_leapfrog_toan12'  : ⚡ Tinh thông FULL Toán 12 — Nhảy cóc: Thẳng KT nhỏ → KT lớn từng chương (8 bài thi kéo full tinh thông!)
   * - 'course_challenge_toan12'  : 🏁 Chỉ làm Thử thách toàn khóa Toán 12
   * - 'all_items_toan12'         : 🌟 Học trọn gói A-Z (46 Videos + 11 Articles + 25 Exercises + 9 Quizzes/Tests = 91 items)
   * - 'articles_toan12'          : 📖 Auto Lướt Xem Bài Ôn Tập Toán 12 (11 bài đọc lên % KAV)
   * - 'videos_toan12'            : 🎬 Auto Xem Video 100% toàn khóa Toán 12 (46 videos)
   * - 'full_toan12'              : 🎓 Giải 100% toàn bộ 25 Bài luyện tập Toán 12
   * - 'chapter_3'                : 📘 Trọn bộ Chương 3: Nguyên hàm & Tích phân (Bài tập + Quiz + Kiểm tra chương)
   * - 'chapter_1'                : 📗 Trọn bộ Chương 1: Ứng dụng đạo hàm (Bài tập + Quiz + Kiểm tra chương)
   * - 'chapter_4'                : 📙 Trọn bộ Chương 4: Xác suất có điều kiện (Bài tập + Quiz + Kiểm tra chương)
   * - 'sidebar_auto'             : 🔀 Đi tuần tự từng mục trong danh sách cột bên trái
   */
  function getPlaylistForScope(scope, currentUrl, options = {}) {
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
        return options && options.masteryStrategy === 'leapfrog'
          ? TOAN_12_MASTERY_LEAPFROG
          : TOAN_12_MASTERY_SEQUENTIAL;
      case 'mastery_sequential_toan12':
        return TOAN_12_MASTERY_SEQUENTIAL;
      case 'mastery_leapfrog_toan12':
        return TOAN_12_MASTERY_LEAPFROG;
      case 'course_challenge_toan12':
        return TOAN_12_COURSE_CHALLENGE;
      case 'all_items_toan12':
        return ALL_COURSE_ITEMS;
      case 'articles_toan12':
        return TOAN_12_ARTICLES;
      case 'videos_toan12':
        return TOAN_12_VIDEOS;
      case 'full_toan12':
        return TOAN_12_EXERCISES;
      case 'chapter_1':
        return TOAN_12_MASTERY_SEQUENTIAL.filter((x) => x.chapter === 1);
      case 'chapter_3':
        return TOAN_12_MASTERY_SEQUENTIAL.filter((x) => x.chapter === 3);
      case 'chapter_4':
        return TOAN_12_MASTERY_SEQUENTIAL.filter((x) => x.chapter === 4);
      // ==================== TOÁN LỚP 11 SCOPES ====================
      case 'mastery_full_toan11':
        return options && options.masteryStrategy === 'leapfrog'
          ? TOAN_11_MASTERY_LEAPFROG
          : TOAN_11_MASTERY_SEQUENTIAL;
      case 'mastery_sequential_toan11':
        return TOAN_11_MASTERY_SEQUENTIAL;
      case 'mastery_leapfrog_toan11':
        return TOAN_11_MASTERY_LEAPFROG;
      case 'course_challenge_toan11':
        return TOAN_11_COURSE_CHALLENGE;
      case 'all_items_toan11':
        return TOAN_11_ALL_ITEMS;
      case 'articles_toan11':
        return TOAN_11_ARTICLES;
      case 'videos_toan11':
        return TOAN_11_VIDEOS;
      case 'full_toan11':
        return TOAN_11_EXERCISES;
      case 't11_chapter_1':
      case 't11_chapter_2':
      case 't11_chapter_3':
      case 't11_chapter_4':
      case 't11_chapter_5':
      case 't11_chapter_6':
      case 't11_chapter_7':
      case 't11_chapter_8':
      case 't11_chapter_9': {
        const chNum = Number(String(scope).replace('t11_chapter_', ''));
        return TOAN_11_MASTERY_SEQUENTIAL.filter((x) => x.chapter === chNum);
      }
      // ==================== TOÁN LỚP 10 SCOPES ====================
      case 'mastery_full_toan10':
        return options && options.masteryStrategy === 'leapfrog'
          ? TOAN_10_MASTERY_LEAPFROG
          : TOAN_10_MASTERY_SEQUENTIAL;
      case 'mastery_sequential_toan10':
        return TOAN_10_MASTERY_SEQUENTIAL;
      case 'mastery_leapfrog_toan10':
        return TOAN_10_MASTERY_LEAPFROG;
      case 'course_challenge_toan10':
        return TOAN_10_COURSE_CHALLENGE;
      case 'all_items_toan10':
        return TOAN_10_ALL_ITEMS;
      case 'articles_toan10':
        return TOAN_10_ARTICLES;
      case 'videos_toan10':
        return TOAN_10_VIDEOS;
      case 'full_toan10':
        return TOAN_10_EXERCISES;
      case 't10_chapter_1':
      case 't10_chapter_2':
      case 't10_chapter_3':
      case 't10_chapter_4':
      case 't10_chapter_5':
      case 't10_chapter_6':
      case 't10_chapter_7':
      case 't10_chapter_8':
      case 't10_chapter_9':
      case 't10_chapter_10': {
        const chNum = Number(String(scope).replace('t10_chapter_', ''));
        return TOAN_10_MASTERY_SEQUENTIAL.filter((x) => x.chapter === chNum);
      }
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

  function getNextItemInScope(scope, currentUrl, options = {}) {
    const playlist = getPlaylistForScope(scope, currentUrl, options);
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

  function getCurrentItemMeta(scope, currentUrl, options = {}) {
    let effectiveScope = scope;
    if (scope === 'single_current') {
      const g = detectGradeFromUrl(currentUrl);
      effectiveScope = g === 10 ? 'all_items_toan10' : (g === 11 ? 'all_items_toan11' : 'all_items_toan12');
    }
    let playlist = getPlaylistForScope(effectiveScope, currentUrl, options);
    let idx = findItemIndexByUrl(playlist, currentUrl);
    if (idx === -1 && scope === 'single_current') {
      for (const altScope of ['all_items_toan10', 'all_items_toan11', 'all_items_toan12']) {
        if (altScope === effectiveScope) continue;
        playlist = getPlaylistForScope(altScope, currentUrl, options);
        idx = findItemIndexByUrl(playlist, currentUrl);
        if (idx !== -1) break;
      }
    }
    if (idx === -1) return null;
    return {
      item: playlist[idx],
      exercise: playlist[idx],
      index: idx,
      total: playlist.length
    };
  }

  // Smart ETA Estimator for any scope (exercises + quizzes + unit tests + articles + videos)
  function isItemDone(it, completedSet) {
    if (!it || !completedSet) return false;
    const key = it.kind + ':' + it.slug;
    if (typeof completedSet.has === 'function') {
      return completedSet.has(key) || completedSet.has(it.slug) || completedSet.has(it.url);
    }
    if (Array.isArray(completedSet)) {
      return completedSet.includes(key) || completedSet.includes(it.slug) || completedSet.includes(it.url);
    }
    return !!(completedSet[key] || completedSet[it.slug] || completedSet[it.url]);
  }

  function estimateScopeEta(scope, currentUrl, completedSet, opts = {}) {
    const playlist = getPlaylistForScope(scope, currentUrl, opts) || [];
    const videoSpeed = Math.max(0.25, Math.min(4, Number(opts.videoSpeed) || 1.5));
    const turboVideo = !!opts.turboVideo;
    // Average per-question time in seconds based on thinkDelayMs (default ~5.5s per question)
    const thinkMs = Number.isFinite(Number(opts.thinkDelayMs)) ? Number(opts.thinkDelayMs) : 2500;
    const avgSecPerQuestion = Math.max(3.5, Math.min(25, (thinkMs / 1000) + 3.2));
    const secPerExercise = Number(opts.secPerExercise) || Math.round(avgSecPerQuestion * 5.2 + 8);
    const secPerQuiz = Number(opts.secPerQuiz) || Math.round(avgSecPerQuestion * 5.5 + 10);
    const secPerUnitTest = Number(opts.secPerUnitTest) || Math.round(avgSecPerQuestion * 10 + 14);
    const secPerCourseChallenge = Number(opts.secPerCourseChallenge) || Math.round(avgSecPerQuestion * 30 + 20);
    const secPerArticle = Number(opts.secPerArticle) || 18;
    const videoOverheadSec = Number.isFinite(Number(opts.videoOverheadSec)) ? Number(opts.videoOverheadSec) : 7;

    let totalItems = playlist.length;
    let doneItems = 0;
    let remainingVideos = 0;
    let remainingVideoRawSec = 0;
    let remainingVideoEstSec = 0;
    let remainingArticles = 0;
    let remainingExercises = 0;
    let remainingQuizzes = 0;
    let remainingTests = 0;
    let totalEstimatedRemainingSec = 0;

    for (const it of playlist) {
      if (isItemDone(it, completedSet)) {
        doneItems++;
        continue;
      }
      if (it.kind === 'v') {
        remainingVideos++;
        const rawSec = Number(it.durationSec) || VIDEO_DURATION_BY_SLUG[it.slug] || 240;
        remainingVideoRawSec += rawSec;
        const estV = turboVideo ? (14 + videoOverheadSec) : Math.round(rawSec / videoSpeed + videoOverheadSec);
        remainingVideoEstSec += estV;
        totalEstimatedRemainingSec += estV;
      } else if (it.kind === 'a') {
        remainingArticles++;
        totalEstimatedRemainingSec += secPerArticle;
      } else if (it.kind === 'e') {
        remainingExercises++;
        totalEstimatedRemainingSec += secPerExercise;
      } else if (it.kind === 'quiz') {
        remainingQuizzes++;
        totalEstimatedRemainingSec += secPerQuiz;
      } else if (it.kind === 'test') {
        remainingTests++;
        const isCourse = it.chapter === 0 || /course-challenge/i.test(it.slug || '');
        totalEstimatedRemainingSec += isCourse ? secPerCourseChallenge : secPerUnitTest;
      }
    }

    const nowMs = Date.now();
    return {
      scope,
      totalItems,
      doneItems,
      remainingItems: Math.max(0, totalItems - doneItems),
      remainingVideos,
      remainingVideoRawSec,
      remainingVideoEstSec,
      remainingArticles,
      remainingExercises,
      remainingQuizzes,
      remainingTests,
      estimatedRemainingSec: Math.round(totalEstimatedRemainingSec),
      estimatedFinishAt: nowMs + Math.round(totalEstimatedRemainingSec) * 1000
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
    TOAN_12_MASTERY_SEQUENTIAL,
    TOAN_12_MASTERY_LEAPFROG,
    TOAN_12_COURSE_CHALLENGE,
    QUIZ_COVERED_EXERCISES,
    CHAPTER_EXERCISES,
    // Toán 11 complete exports
    TOAN_11_COURSE_HOME_URL: T11_BASE,
    TOAN_11_DEFAULT_EXERCISE_URL,
    TOAN_11_CHAPTER_META,
    TOAN_11_ALL_ITEMS,
    TOAN_11_EXERCISES,
    TOAN_11_VIDEOS,
    TOAN_11_ARTICLES,
    TOAN_11_QUIZZES_TESTS,
    TOAN_11_MASTERY,
    TOAN_11_MASTERY_SEQUENTIAL,
    TOAN_11_MASTERY_LEAPFROG,
    TOAN_11_COURSE_CHALLENGE,
    TOAN_11_EXERCISE_SLUGS,
    TOAN_11_QUIZ_COVERED_EXERCISES,
    TOAN_11_CHAPTER_EXERCISES,
    // Toán 10 complete exports
    TOAN_10_COURSE_HOME_URL: T10_BASE,
    TOAN_10_DEFAULT_EXERCISE_URL,
    TOAN_10_CHAPTER_META,
    TOAN_10_ALL_ITEMS,
    TOAN_10_EXERCISES,
    TOAN_10_VIDEOS,
    TOAN_10_ARTICLES,
    TOAN_10_QUIZZES_TESTS,
    TOAN_10_MASTERY,
    TOAN_10_MASTERY_SEQUENTIAL,
    TOAN_10_MASTERY_LEAPFROG,
    TOAN_10_COURSE_CHALLENGE,
    TOAN_10_EXERCISE_SLUGS,
    TOAN_10_QUIZ_COVERED_EXERCISES,
    TOAN_10_CHAPTER_EXERCISES,
    VIDEO_DURATION_BY_SLUG,
    estimateScopeEta,
    detectGradeFromUrl,
    detectGradeFromScope,
    getExercisesCoveredByQuiz,
    getExercisesInChapter,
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
