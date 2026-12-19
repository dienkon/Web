# ChemDex · Đấu trường hóa học

[Trang chính](../README.md) · [Bản đồ mã nguồn](../docs/README.md) · [Lệnh và thư viện](package.json)

[Tài khoản](src/store/useAuthStore.ts) và [phòng đấu](src/store/useRoomStore.ts) có vòng đời riêng. Theo dõi [màn hình](src/pages/), [trò chơi](src/games/) và [dịch vụ](src/services/) khi phân biệt lỗi hiển thị với lỗi đồng bộ. [Giao diện](src/store/useThemeStore.ts) có thể kiểm tra độc lập với mạng.

**Ca kiểm tra nhanh.** Dùng hai hồ sơ thử nghiệm trên môi trường phát triển, tạo và tham gia cùng phòng. Gửi một đáp án, tải lại một phía rồi so số vòng và điểm ở cả hai phía. Sau khi rời phòng, xác nhận màn hình cũ không tiếp tục nhận sự kiện. Kiểm thử đơn vị nằm trong [trình chạy](scripts/run-unit-tests.ts).

## Lần theo một lượt đấu

1. Kiểm tra [chế độ](src/data/modes.ts) và [cấu hình](src/config/gameConfig.ts) trước khi sửa thời gian hoặc số câu.
2. Đối chiếu [bộ sinh câu](src/data/clientQuestionGenerator.ts) với [làm sạch nội dung](src/data/questionCleaner.ts). Giữ công thức và đáp án đúng khi đổi cách trình bày.
3. Tái hiện lỗi ở đúng kiểu nhập, ví dụ [cân bằng](src/features/gameplay/BalanceGame.tsx), [trắc nghiệm](src/features/gameplay/ChoiceGame.tsx) hoặc [bàn phím hóa học](src/features/gameplay/ChemKeypad.tsx).
4. Kiểm tra [gửi đáp án](src/features/gameplay/roundSubmission.ts) và [tính điểm](src/features/gameplay/scoring.ts) với tình huống nhấn hai lần hoặc hết giờ giữa lúc gửi.

## Chạy riêng

Dùng Node.js 22, mở terminal tại `dau-truong`. Chạy `npm ci` khi thiết lập lần đầu hoặc khi lockfile thay đổi, sau đó `npm run dev`. Mở địa chỉ terminal in ra. Chạy các bước kiểm tra dưới đây trong terminal thứ hai.

```sh
npm run lint
npm test
npm run build
```

Để thử trong toàn bộ website, quay về thư mục ChemDex, chạy `npm run build` rồi `npm run preview`. Xem [cấu hình dịch vụ](../README.md#biến-môi-trường) khi cần chức năng trực tuyến.

## Đồng bộ

Ứng dụng dùng Firebase Authentication và Cloud Firestore. Đối chiếu [cấu hình](src/config/) và [máy chủ](server.ts) trước khi kiểm tra nhiều người chơi.
