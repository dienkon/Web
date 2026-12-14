export default function Filters() {
  return (
    <>
      <option value="all">Tất cả nguyên tố</option>
      <optgroup label="Phân loại">
        <option value="cat-kiem">Kim loại kiềm</option>
        <option value="cat-kiem-tho">Kim loại kiềm thổ</option>
        <option value="cat-chuyen-tiep">Kim loại chuyển tiếp</option>
        <option value="cat-kim-loai-sau-chuyen-tiep">
          Kim loại hậu chuyển tiếp
        </option>
        <option value="cat-phi-kim">Phi kim</option>
        <option value="cat-a-kim">Á kim</option>
        <option value="cat-halogen">Halogen</option>
        <option value="cat-khi-hiem">Khí hiếm</option>
        <option value="cat-lanthanide">Họ Lantan</option>
        <option value="cat-actinide">Họ Actini</option>
      </optgroup>
      <optgroup label="Chu kỳ">
        <option value="per-1">Chu kỳ 1</option>
        <option value="per-2">Chu kỳ 2</option>
        <option value="per-3">Chu kỳ 3</option>
        <option value="per-4">Chu kỳ 4</option>
        <option value="per-5">Chu kỳ 5</option>
        <option value="per-6">Chu kỳ 6</option>
        <option value="per-7">Chu kỳ 7</option>
      </optgroup>
      <optgroup label="Phân lớp (Block)">
        <option value="block-s">Nguyên tố họ s</option>
        <option value="block-p">Nguyên tố họ p</option>
        <option value="block-d">Nguyên tố họ d</option>
        <option value="block-f">Nguyên tố họ f</option>
      </optgroup>
      <optgroup label="Chương trình học">
        <option value="tier-gdpt2018">
          Trọng tâm GDPT 2018 (36 nguyên tố)
        </option>
      </optgroup>
    </>
  );
}
