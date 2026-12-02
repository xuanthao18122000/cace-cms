# CACE CMS - ngôn ngữ giao diện

Admin dày vừa phải, phẳng: nền xám nhạt, khối trắng viền mảnh bo 8px, gần như không bóng.
Màu thương hiệu chỉ dùng cho hành động chính, mục đang chọn, focus. Viết mới hoàn toàn bằng CSS thuần + token.

## Token (tokens.css - nơi duy nhất được ghi mã màu)
- Chữ: Inter (có tiếng Việt). Thang `--fs-xs 12 · sm 13 · md 14 (thân) · lg 16 (tiêu đề card) · xl 20 (tiêu đề trang) · 2xl 24 (số liệu)`.
  Độ đậm: 400 thân, 500 nhãn/nút/menu, 600 tiêu đề, 700 chỉ cho số liệu. Không in hoa, không giãn chữ.
- Nền: `--bg` trang, `--card` khối, `--card-2` khối lồng, `--pop` lớp nổi, `--head-bg` đầu bảng, `--row-hover`.
- Chữ: `--ink` tiêu đề, `--text` thân, `--muted` phụ, `--faint` gợi ý. Tất cả ≥ 4.5:1 trên nền tương ứng.
- Thương hiệu: `--accent` (chữ, icon, viền focus) tách với `--accent-solid` + `--on-accent` (nền nút) để tối màu vẫn đủ tương phản.
- Trạng thái: mỗi màu có cặp `--x` (chữ) / `--x-bg` (nền); nút đỏ dùng `--red-solid`.
- Bo: `--r-xs 4` (thẻ nhỏ) · `--r-s 6` (nút, ô nhập, badge, mục menu) · `--r 8` (card, dialog, popover) · tròn cho avatar, công tắc.
- Bóng: card không bóng; `--sh-btn` rất nhẹ; `--sh-pop` cho menu, select, dialog, drawer.
- Khoảng cách: bội số 4. Padding card `--card-pad 16`, khe giữa khối 16, padding trang 20/24 (16 trên điện thoại).
- Focus: viền `--accent` + vòng 3px `--ring`. Mọi phần tử bấm được phải thấy focus khi dùng phím.

## Mật độ
Nút, ô nhập, ô lọc 36px · nút nhỏ 32 · nút lớn 40 · mục menu trái 38 · đầu bảng 44 · ô bảng đệm 10 (bản gọn 6).

## Khung
- Sidebar 260px (thu gọn 72px, chỉ icon + tooltip), nền card, vạch phải nét đứt; nhóm bấm để đóng/mở;
  mục đang mở: nền tint thương hiệu 8-12%, chữ thương hiệu. Nút thu gọn tròn nằm trên vạch. ≤ 900px thành ngăn kéo.
- Topbar 60px dính, nền mờ: breadcrumb (nhóm / danh sách / trang) - tìm nhanh Ctrl/Cmd+K - sáng/tối - tài khoản.
- Nội dung rộng hết khung, tối đa 1600px.

## Mẫu trang
- Đầu trang: một dải card; tiêu đề 20px + mô tả trái, hành động phải.
- Danh sách: một card gồm tab (nếu có) → thanh lọc → bảng tràn mép → phân trang.
- Bảng: đầu bảng thường, màu phụ, dính dưới topbar; hover xám rất nhẹ; khi tràn ngang thì cuộn trong khung và cột thao tác dính phải;
  ≤ 560px mỗi dòng thành một thẻ.
- Sửa: cột chính + cột bên 340px (trạng thái, phân loại, ảnh), thanh lưu nổi dính đáy.
- Chi tiết: cột tóm tắt + cột nội dung; cặp nhãn/giá trị là danh sách kẻ mảnh, không đóng hộp từng ô.
- Tab / Segmented: rãnh xám, mục chọn là viên trắng. Bộ lọc có giá trị thì tint thương hiệu.
- Badge: nền tint, chữ đậm cùng màu, không viền; chấm tròn = trạng thái, không chấm = phân loại.
- Rỗng/lỗi: icon trong vòng tròn tint, tiêu đề, một câu, nút.
- Toast: góc phải trên, nền card, icon màu. Drawer 560/880px trượt từ phải. Dialog 460px, lớp phủ 50%.

## Nền tối
`<html data-theme="light|dark">`. Lựa chọn light/dark/system lưu `cace.cms.theme`; script trong index.html đặt trước khi vẽ để không nháy.
Component không tự viết luật riêng cho nền tối; chỉ đổi token.

## Cấm
Mã màu ngoài tokens.css · nút đen · `<select>`/`<input type=date>` gốc · gradient, hiệu ứng nhấc card · chữ < 12px · thư viện UI ngoài.
Chuyển động ≤ 200ms, tắt khi `prefers-reduced-motion`.
