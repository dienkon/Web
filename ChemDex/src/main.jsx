import { createRoot } from "react-dom/client";

const pages = import.meta.glob("../tien-ich/*/*/Page.jsx");
const routes = {
  "/": () => import("./periodic/Home"),
  "/nguyen-to.html": () => import("./periodic/Home"),
  "/tien-ich/": () => import("./Tools"),
  "/on-tap/": () => import("./Study"),
  "/tien-ich/cau-truc-3d/": () => import("./Structures"),
};
const route = location.pathname.replace(/index\.html$/, "");
const sections = {
  "/tien-ich/": "tools",
  "/on-tap/": "study",
  "/tien-ich/cau-truc-3d/": "structures",
};
if (sections[route]) document.body.dataset.page = sections[route];
const load = routes[route] ?? pages[".." + route + "Page.jsx"];
const root = createRoot(document.getElementById("root"));
async function start() {
  const { default: Page } = await load();
  root.render(<Page />);
}
start().catch((error) => {
  console.error(error);
  root.render(
    <p role="alert">
      Không tải được trang. <a href={location.href}>Tải lại</a>
    </p>,
  );
});
