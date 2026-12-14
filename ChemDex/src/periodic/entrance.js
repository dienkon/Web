/** Trigger a radial-wave entrance animation across visible periodic table cells on initial load. */
export function runTableEntranceAnimation(tableContainer) {
  if (!tableContainer || matchMedia("(prefers-reduced-motion: reduce)").matches)
    return;
  const cells = Array.from(
    tableContainer.querySelectorAll(".el-cell:not(.hidden-series)"),
  );
  const labels = Array.from(tableContainer.querySelectorAll(".grid-label"));
  if (!cells.length) return;

  const centerCol = 10.5;
  const centerRow = 4.9;
  tableContainer.classList.add("table-entering");

  cells.forEach((cell) => {
    const col = Number(cell.dataset.col || cell.style.gridColumn) || centerCol;
    const row = Number(cell.dataset.row || cell.style.gridRow) || centerRow;
    const dx = col - centerCol;
    const dy = row - centerRow;
    const dist = Math.hypot(dx * 0.74, dy * 1.15);
    const nx = dist > 0.01 ? dx / dist : 0;
    const ny = dist > 0.01 ? dy / dist : -1;

    const enterX = Math.round(-dx * 13 - ny * 15);
    const enterY = Math.round(-dy * 12 + nx * 10);
    const enterRx = Math.round(Math.max(-20, Math.min(20, dy * 6)));
    const enterRy = Math.round(Math.max(-24, Math.min(24, -dx * 2.4)));
    const enterRz = Math.round(Math.max(-14, Math.min(14, dx * dy * 0.42)));
    const delay = Math.min(
      410,
      Math.max(0, Math.round(dist * 48 + (col + row) * 3)),
    );

    cell.style.setProperty("--enter-x", `${enterX}px`);
    cell.style.setProperty("--enter-y", `${enterY}px`);
    cell.style.setProperty("--enter-rx", `${enterRx}deg`);
    cell.style.setProperty("--enter-ry", `${enterRy}deg`);
    cell.style.setProperty("--enter-rz", `${enterRz}deg`);
    cell.style.setProperty("--enter-delay", `${delay}ms`);
    cell.classList.add("el-entering");
  });

  labels.forEach((label, idx) => {
    const delay = Math.min(420, 120 + idx * 12);
    label.style.setProperty("--enter-delay", `${delay}ms`);
    label.classList.add("el-label-entering");
  });

  const timer = window.setTimeout(() => {
    tableContainer.classList.remove("table-entering");
    cells.forEach((cell) => {
      cell.classList.remove("el-entering");
      cell.style.removeProperty("--enter-x");
      cell.style.removeProperty("--enter-y");
      cell.style.removeProperty("--enter-rx");
      cell.style.removeProperty("--enter-ry");
      cell.style.removeProperty("--enter-rz");
      cell.style.removeProperty("--enter-delay");
    });
    labels.forEach((label) => {
      label.classList.remove("el-label-entering");
      label.style.removeProperty("--enter-delay");
    });
  }, 1060);
  return () => clearTimeout(timer);
}
