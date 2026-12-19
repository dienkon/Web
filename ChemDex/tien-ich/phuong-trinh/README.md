# Phương trình và tính toán

[ChemDex](../../README.md) · [Bản đồ mã nguồn](../../docs/README.md)

Bốn trang dùng chung giao diện [Tools](../../src/Tools.jsx) và [dữ liệu công cụ](../../src/toolData.js). Chạy `npm run dev` tại ChemDex rồi mở đường dẫn tương ứng. Hai ứng dụng có README riêng dùng quy trình build độc lập.

| Điểm vào | Nội dung cần kiểm tra |
| --- | --- |
| [Bảo toàn electron](bao-toan-electron/index.html) | So số electron nhường và nhận sau khi nhân hệ số. |
| [Số oxi hóa](so-oxi-hoa/index.html) | Đối chiếu tổng số oxi hóa với điện tích của tiểu phân. |
| [Ion rút gọn](phuong-trinh-ion-rut-gon/index.html) | Kiểm tra ion khán giả và bảo toàn điện tích hai vế. |
| [Tính theo phương trình](tinh-theo-phuong-trinh/index.html) | Thay đổi đơn vị, kiểm tra tỉ lệ mol và dữ liệu thiếu. |
| [Chuỗi phản ứng](chuoi-phan-ung/README.md) | Kiểm tra từng bước với kho phản ứng dùng chung. |
| [Nhận diện từ ảnh](nhan-dien-pthh-thong-minh/README.md) | So văn bản OCR với ảnh trước khi cân bằng. |

Sau khi sửa, chạy `npm run test:platform` và `npm run test:reactions` tại ChemDex. Kiểm tra cả thao tác dán công thức và đường dẫn trực tiếp sau khi tải lại trang.
