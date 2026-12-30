export function calculateRank(xp: number): string {
  if (xp >= 18000) return 'Huyền Thoại Graphene (C_sp²)';
  if (xp >= 14000) return 'Kim Cương Hóa Học (C)';
  if (xp >= 10500) return 'Rubi Lửa (Cr-Al2O3)';
  if (xp >= 7500) return 'Saphia Tinh Khiết (Al2O3)';
  if (xp >= 5000) return 'Hợp Kim Titan (Ti-Al)';
  if (xp >= 3000) return 'Bạch Kim (Pt)';
  if (xp >= 1500) return 'Vàng Ròng (Au)';
  if (xp >= 700) return 'Bạc Nguyên Chất (Ag)';
  if (xp >= 300) return 'Đồng Đỏ (Cu)';
  return 'Sắt Thô (Fe)';
}