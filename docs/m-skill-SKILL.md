---
name: "m-skill"
description: "Bộ nhận diện + quy trình chuẩn cho mọi app Mondiro (Electron desktop, Android Z Fold 7): header, credit, màu, icon, layout, auto-update, cách giao file. Dùng khi tạo, sửa giao diện hoặc build app."
---

# Mondiro App Style

Người dùng (Mondiro) là artist 2D/3D, animator, concept artist, không biết lập trình. Mọi app làm cho Mondiro phải trông như cùng một bộ sản phẩm. Skill này là **nguồn chuẩn duy nhất** về brand. Khi dùng chung với `ui-ux-pro-max` hay `taste-skill`, brand ở đây luôn thắng; hai skill kia chỉ dùng cho UX rule và "gu" chi tiết.

Chuẩn tham chiếu: header của **Mon TriNote** (1 logo + tên, không dòng mô tả; thông số bên dưới lấy từ source thật).

---

## 0. Trước khi bắt đầu một app MỚI

1. **Hỏi tên app**: luôn hỏi người dùng tên app, kèm **1 tên đề xuất** do Claude tự đặt (ngắn, tiếng Anh, dạng "Mondiro <Tên>" hoặc "Mon <Tên>", xem §2). Dùng AskUserQuestion nếu có.2. Nếu yêu cầu còn chỗ đắn đo (tính năng, platform, cách lưu file…) → hỏi lại, mỗi lần ít câu, có phương án đề xuất.
3. Nếu có cách làm tốt hơn yêu cầu → đề xuất + giải thích vì sao, để người dùng chọn.
4. **Icon app mới: KHÔNG tự vẽ/thiết kế logo.** Hỏi người dùng gửi **logo có sẵn** (ảnh PNG/WebP…), rồi chỉ xử lý lại theo yêu cầu (bỏ chữ, căn giữa, tách nền…) và xuất đủ file icon (xem §4.0). Chỉ tự vẽ khi người dùng nói rõ là muốn Claude vẽ.
5. Platform mặc định: desktop = **Electron (Windows 10)**; mobile = **Android, tối ưu Samsung Z Fold 7**.
6. Bối cảnh nghề: hay dùng **Spine 3.7.94** và **Cocos Creator 2.1.3** — app liên quan phải tương thích đúng các phiên bản này.

---

## 1. Design tokens (dark theme, mặc định cho mọi app)

```css
:root{
  --chrome:#1F2126;  /* nền cửa sổ, header, footer */
  --panel:#26292F;   /* sidebar, panel, input */
  --line:#363A42;    /* viền, divider */
  --hover:#2F333A;
  --stage:#2B2D31;   /* vùng canvas / preview */
  --text:#E8E9EC;
  --muted:#8D929C;
  --red:#E5383B;     /* màu thương hiệu: chữ Mondiro, nút chính, focus, chọn */
  --warn:#F2B84B;
  --selected-bg:#3A2426; /* nền item đang chọn (đỏ rất tối) */
}
html,body{margin:0;height:100%;background:var(--chrome);color:var(--text);
  font:13px/1.4 "Segoe UI",system-ui,sans-serif;overflow:hidden;user-select:none}
:focus-visible{outline:2px solid var(--red);outline-offset:1px}
```

- Font: **Segoe UI** (Windows), body 13px. Số liệu dùng `font-variant-numeric: tabular-nums`.
- Bo góc: nút/input 6px, panel nổi 8px, ô màu 5px.
- Spacing theo bội số 2/4px; padding header/footer `10px 14px` / `8px 14px`.
- Màu đỏ chỉ dùng cho nhấn mạnh (nút chính, trạng thái chọn, playhead, focus). Không tô đỏ diện rộng.
- Không dùng emoji làm icon; icon UI là SVG nét/khối đơn giản.

## 2. Header chuẩn Mondiro (desktop — BẮT BUỘC)

Góc trái trên cùng: **1 logo app** (34px) → đứng ngay cạnh là **"Mondiro"/"Mon"** (đỏ) + **tên app** (trắng), cùng size, **căn giữa theo chiều dọc với logo** trên 1 hàng. **KHÔNG có dòng mô tả nhỏ bên dưới tên** (không `brand-desc`). Kích thước **giống hệt giữa các app**. Chuẩn tham chiếu: **Mon TriNote**.

**Hai dạng tên (chọn theo tên app):**
- Tên dạng **"Mondiro + tên app"** (vd Mondiro GifCap) → làm như cũ: `<span class="m">Mondiro</span> <span class="a">GifCap</span>`.
- Tên có chữ **"Mon"** (vd Mon Money Lover) → chữ **Mon** thay chỗ chữ Mondiro, **không** thêm "Mondiro" phía trước: `<span class="m">Mon</span> <span class="a">Money Lover</span>`.
- Rule màu giữ nguyên ở cả hai dạng: phần đầu (Mondiro / Mon) màu đỏ `--red`, phần còn lại màu trắng; cùng size, cùng font, cùng icon 34px.

```html
<header class="top">
  <div class="brand">
    <img class="brand-icon" src="build/icon.png" alt="">
    <div class="brand-name"><span><span class="m">Mon</span> <span class="a">Tên App</span></span><!-- badge latest chèn ở đây khi là bản mới nhất --></div>
  </div>
  <div class="file-info" id="fileInfo"></div>   <!-- tuỳ app, có thể bỏ -->
  <div class="tools"><!-- nút chính bên phải --></div>
</header>
```

```css
.top{display:flex;align-items:center;gap:16px;padding:10px 14px;border-bottom:1px solid var(--line);flex:0 0 auto}
.brand{display:flex;align-items:center;gap:10px;min-width:0}
.brand-icon{width:34px;height:34px;flex:0 0 auto}
.brand-name{font-size:17px;font-weight:700;line-height:34px;white-space:nowrap;display:flex;align-items:center;gap:6px}
.brand-name .m{color:var(--red)} .brand-name .a{color:#fff}
.latest{font-size:10.5px;font-weight:800;color:#2EB872;background:#2eb87224;padding:1px 7px;border-radius:20px;
  animation:pop .32s var(--ease-spring)}  /* chữ "latest" khi đã là bản mới nhất */
.tools{display:flex;gap:8px}
```
- Logo chỉ có **1** cái (không lặp icon nhỏ khác cạnh tên). `line-height:34px` để tên nằm giữa đúng chiều cao logo.
- Màn hình khoá / màn mật khẩu: dùng cùng cặp logo + tên (logo to hơn ở giữa), cũng không có dòng mô tả.

- `<title>` và `BrowserWindow.title` = đúng tên hiển thị trên header ("Mondiro Tên App" hoặc "Mon Tên App"). `backgroundColor:'#1F2126'` để không chớp trắng khi mở.
- Ghi chú tên: luôn là **Mondiro** (không phải "Mondrio"). Dòng "Created by Mondiro" (§3) giữ nguyên ở mọi app, kể cả app dạng "Mon".

### 2.1 Ẩn thanh tiêu đề Windows (BẮT BUỘC mọi app PC)

Không dùng thanh tiêu đề trắng/xám mặc định của Windows. Header Mondiro chính là thanh tiêu đề: kéo được cửa sổ, 3 nút thu nhỏ / phóng to / đóng của Windows nằm đè góc phải, cùng màu header. Chuẩn tham chiếu: **Mon Money Lover**.

```js
// main.js
win = new BrowserWindow({
  title: 'Mondiro Tên App', backgroundColor: '#1F2126',
  titleBarStyle: 'hidden',                 // ẩn title bar, giữ viền + snap + shadow của Windows
  titleBarOverlay: { color: '#1F2126', symbolColor: '#FFFFFF', height: 58 }, // height = chiều cao header
  autoHideMenuBar: true,
  // ...
});
// Nếu app đổi theme / màu header lúc chạy:
// win.setTitleBarOverlay({ color: <màu header>, symbolColor: '#FFFFFF', height: 58 });
```

```css
.top{-webkit-app-region:drag;min-height:58px}          /* kéo cửa sổ bằng header */
.electron .top{padding-right:150px}                     /* chừa chỗ cho 3 nút Windows */
.top button,.top input,.top select,.top a,.top .no-drag{-webkit-app-region:no-drag} /* control vẫn bấm được */
```
```js
// renderer: đánh dấu đang chạy trong Electron (preload hoặc đầu script)
document.documentElement.classList.add('electron');
```

- `titleBarOverlay.height` phải bằng đúng chiều cao header; `color` = màu nền header (mặc định `--chrome` #1F2126) để 3 nút hoà vào header.
- Dùng `titleBarStyle:'hidden'` + overlay (KHÔNG dùng `frame:false` tự vẽ nút) để giữ Snap Layout, double-click phóng to, viền và bóng chuẩn Windows.
- Mọi control trong vùng drag phải `no-drag`, nếu không sẽ không bấm được.
- Màn hình khoá / splash / modal phủ toàn cửa sổ: thêm dải `-webkit-app-region:drag` cao bằng header ở trên cùng để vẫn kéo được cửa sổ.
- Không có menu bar (File/Edit…) — tính năng đưa vào nút trên header.

### 2.2 Mã PIN / khoá app trên PC (BẮT BUỘC khi app có khoá)

Trên PC **không dùng bàn phím số / ô PIN 4–6 chữ số**. Luôn là **1 ô mật khẩu dài** nhập text tự do. Chuẩn tham chiếu: **Mon Inkdays** (bản PC).
- Mật khẩu đặt tự do: chữ, số, ký tự đặc biệt, khoảng trắng, tiếng Việt có dấu đều được; **phân biệt hoa thường**; không giới hạn độ dài cứng, không ép quy tắc độ mạnh.
- Ô nhập: `<input type="password">` dài (~360px, max 86vw, cao 52px, bo 16px), placeholder "Mật khẩu", tự focus khi mở. Bên phải ô có nút **mắt** (hiện/ẩn, tooltip "Hiện/ẩn mật khẩu") và nút **mũi tên đỏ** mở khoá (tooltip "Mở khóa (Enter)"). Enter = mở khoá. Focus: viền đỏ 2px.
- Sai mật khẩu: ô rung ngang nhẹ + dòng báo muted/đỏ phía trên, xoá ô và focus lại. Đúng: màn khoá mờ dần + trượt (~.45s).
- Màn khoá: logo app + tên app (Mondiro/Mon đỏ) + ô mật khẩu ở giữa, "Created by Mondiro" góc dưới phải, có dải drag trên cùng (§2.1).
- Đặt / đổi mật khẩu: 2 ô (mật khẩu mới + nhập lại), cũng là ô text tự do có nút mắt; phải nhập mật khẩu cũ trước khi đổi.
- Lưu: **không lưu plain text** — lưu hash SHA-256 (có tiền tố/salt riêng của app) rồi so hash. Không `trim()`, không đổi hoa/thường trước khi hash.
- Android có thể vẫn dùng keypad số + vân tay; rule ô mật khẩu dài này áp dụng cho PC.

```html
<form class="pw" autocomplete="off">
  <input type="password" placeholder="Mật khẩu" aria-label="Mật khẩu" autofocus>
  <button type="button" class="ibtn" data-eye title="Hiện/ẩn mật khẩu"><!-- icon eye --></button>
  <button class="ibtn go" title="Mở khóa (Enter)"><!-- icon arrow-right --></button>
</form>
```
```css
.pw{display:flex;align-items:center;gap:6px;width:360px;max-width:86vw;height:52px;background:var(--panel);border-radius:16px;
  padding:0 6px 0 16px;box-shadow:0 0 0 1px var(--line);transition:box-shadow .2s}
.pw:focus-within{box-shadow:0 0 0 2px var(--red)}
.pw input{flex:1;border:0;outline:0;background:none;color:var(--text);font-weight:600;font-size:17px;letter-spacing:.1em;min-width:0}
.pw .go{background:var(--red);color:#fff}
```
```js
async function hashPw(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('<app-id>:'+s));
  return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
```

## 2b. Góc trên: chấm đồng bộ + nút kiểm tra cập nhật (BẮT BUỘC, desktop + Android)

**Không ghi chữ "Firebase"** ở bất kỳ chỗ nào liên quan tới đồng bộ trên giao diện (tooltip, toast, nút, menu, trang cài đặt, màn đăng nhập…). Chỉ dùng chữ chung: "Đồng bộ", "Đã đồng bộ", "Đang đồng bộ…", "Lỗi đồng bộ", "Đăng nhập để đồng bộ". Tên dịch vụ backend chỉ nằm trong code.

**Chấm tròn đồng bộ** — mọi app có đồng bộ đám mây dùng **1 chấm tròn** ở **góc phải trên**, không ghi chữ "Đã đồng bộ" dài dòng:
- Chấm 12px, có quầng mờ 4px cùng màu. Màu theo trạng thái: **xám** `#A6A9B0` = chỉ lưu trên máy / chưa đăng nhập; **vàng nhấp nháy** `#F5A623` = đang đồng bộ; **xanh lá** = đồng bộ xong (`#1FA463` trên nền sáng, `#3DDC8A` trên header tối); **đỏ** `#E5383B` = lỗi.
- Chấm là nút 38px: `title`/tooltip ghi trạng thái (+ email tài khoản); chạm vào hiện toast trạng thái. Đổi màu có transition .3s; có reduced-motion tắt nhấp nháy.
```html
<button type="button" class="syncdot synced" title="Đã đồng bộ · email" aria-label="Đồng bộ: Đã đồng bộ"><i></i></button>
```
```css
.syncdot{width:38px;height:38px;border:0;background:none;border-radius:50%;display:grid;place-items:center;cursor:pointer}
.syncdot i{width:12px;height:12px;border-radius:50%;background:#A6A9B0;box-shadow:0 0 0 4px rgba(166,169,176,.2);transition:background-color .3s,box-shadow .3s}
.syncdot.synced i{background:#1FA463;box-shadow:0 0 0 4px rgba(31,164,99,.18)}
.syncdot.pending i{background:#F5A623;animation:syncPulse 1s ease-in-out infinite}
.syncdot.error i{background:#E5383B}
@keyframes syncPulse{50%{transform:scale(.7);opacity:.6}}
```

**Nút kiểm tra cập nhật** — icon **mũi tên xoay** (lucide `refresh-cw`), tách riêng với chấm đồng bộ:
- **Chỉ kiểm tra khi người dùng bấm nút này** (xem §6.0): khi mở app không tự kiểm tra, không tự đổi màu/nhấp nháy, không badge "latest" cho tới khi người dùng bấm.
- Sau khi bấm: đang kiểm tra → icon xoay. Có bản mới → icon xanh lá nhấp nháy (pulse) + hỏi tải/cài. Đã là bản mới nhất → icon **xanh lá** (Android: thêm chữ **"latest"** xanh lá ngay cạnh icon).
- **Desktop (PC): chỉ có icon**, KHÔNG ghi chữ "Kiểm tra cập nhật" bên cạnh. Tooltip `title="Kiểm tra cập nhật"` (+ `aria-label` giống vậy). Trạng thái thể hiện bằng màu/animation của icon và nội dung tooltip (vd "Kiểm tra cập nhật · Đã là bản mới nhất"). Badge "latest" xanh lá cạnh tên app trên header (§2) chỉ hiện sau khi người dùng bấm kiểm tra và đã là bản mới nhất.
```html
<button type="button" class="ibtn upd" title="Kiểm tra cập nhật" aria-label="Kiểm tra cập nhật"><svg><!-- lucide refresh-cw --></svg></button>
```
- Thứ tự góc phải trên: `[chấm đồng bộ] [các nút khác, vd Tìm] [cập nhật]`.

**Nút Cài đặt** — icon luôn là **bánh răng** (lucide `settings`: vòng ngoài có răng + vòng tròn nhỏ ở giữa), **không** dùng hình mặt trời / tia sáng (lucide `sun`, `sun-medium`) hay vòng tròn có các vạch toả ra, vì dễ nhầm với nút sáng/tối. Tooltip "Cài đặt". Cập nhật 28/11/2026.
```html
<symbol id="i-gear" viewBox="0 0 24 24"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></symbol>
```

## 3. "Created by Mondiro" (BẮT BUỘC mọi app)

- Desktop: góc phải footer/status bar: `.credit{color:#6B707A;font-size:11px;white-space:nowrap}`.
- Android: góc dưới (phải) màn hình chính, 10–11sp, màu muted, không che nội dung, nằm trong safe area.
- App dạng shell nhiều tool (vd Toolbox): đặt 1 lần ở shell, không lặp trong từng tool.

## 4. Icon app

### 4.0 Quy trình mặc định: dùng logo người dùng đưa (BẮT BUỘC, cập nhật 01/11/2026)
Mondiro muốn làm nhanh: **không build/thiết kế logo từ đầu, không làm 3 concept, không gọi logo-design** trừ khi được yêu cầu rõ.
1. Khi tạo app mới: hỏi "Bạn gửi logo có sẵn cho app nhé?" (cùng lúc với câu hỏi tên app). Chưa có logo thì làm layout trước, dùng chỗ trống cho icon.
2. Nhận logo → làm **đúng** những gì người dùng dặn (vd bỏ chữ, căn giữa, đổi nền). Không tự ý bỏ chữ / bỏ nền / đổi bố cục logo; nếu thấy nên chỉnh thì đề xuất, chờ đồng ý.
3. Xử lý ảnh bằng Python (Pillow + numpy, cài thêm opencv-python-headless / scipy nếu cần): tách nền đen ngoài thành trong suốt, cắt sát ô logo, giữ tỉ lệ vuông.
4. Xuất: `build/icon.png` (512), `build/icon-1024.png`, `build/icon.ico` (16, 20, 24, 32, 40, 48, 64, 128, 256); Android: adaptive icon từ cùng logo. Lưu file gốc người dùng gửi vào `design/icon/source-logo.*`.
5. Gửi preview icon ở cỡ taskbar (24/32px, nền tối + sáng) kèm bản layout.
Các mục dưới đây (phong cách 3D, không khung…) chỉ áp dụng khi người dùng **yêu cầu Claude tự vẽ** icon.

### 4.1 Khi người dùng yêu cầu Claude tự vẽ icon

Luôn dùng skill logo-design (anthropic-skills:logo-design) mỗi khi vẽ mới hoặc vẽ lại icon/logo cho app Mondiro: gọi skill đó trước rồi làm theo quy trình của nó (brief → 3 concept → dừng cho người dùng chọn → mới làm bộ hoàn chỉnh), dùng các script của nó để audit SVG và xem thử các cỡ. Các quy tắc brand ở mục này (không khung, nhấn đỏ, màu…) luôn được ưu tiên hơn gợi ý chung của logo-design.

**Phong cách mặc định: có khối 3D, màu rực rỡ** (người dùng yêu cầu). Icon phải **phù hợp với app**, nhìn vào là đoán được app làm gì, và vẽ theo kiểu khối nổi:
- Mỗi mảng có gradient sáng → tối (linear/radial) để ra khối; vật tròn dùng radialGradient tâm lệch trên-trái.
- Có **độ dày**: lớp cạnh/đáy tối hơn lệch xuống 8–18px dưới mặt chính (đồng xu, nút, thẻ, cột).
- Có **highlight**: vệt/ellipse trắng opacity .3–.7 ở góc trên-trái; có **bóng đổ** ellipse đen opacity ~.28 dưới chân.
- Màu bão hoà, tươi (vd xanh dương #3D9BFF→#1747B8, vàng #FFE680→#E8930A, tím #7B5CFF→#4B2BD6, xanh ngọc #22C3A6, đỏ #FF7E80→#A3161A). Không dùng tông xám bệt cho mảng chính.
- Vẫn giữ 1 điểm nhấn đỏ Mondiro và vẫn đọc rõ ở 16px (gradient/bóng không được làm mờ hình chính).
Tham chiếu: icon **Mondiro Spine Preview** (chuỗi bone + nút play đỏ, gradient + bóng đổ) và **Mondiro Mon Money Lover** (sổ ghi chú + đồng xu đỏ nổi khối có dấu cộng).

- Motif trung tâm: 1 biểu tượng nói đúng chức năng app (bone Spine, ảnh, khung phim, đồng hồ, xu…). Giữ ít khối lớn, không vụn.
- Desktop: KHÔNG có khung/nền bọc (không squircle, không ô vuông nền). Motif tự đứng một mình và chiếm gần hết canvas (lề ≤ ~4% mỗi cạnh) để khi nằm cạnh icon app khác trên taskbar/desktop thì không bị nhỏ hơn. Vì không có nền, motif phải tự đọc được trên cả taskbar tối lẫn sáng: dùng mảng màu đậm/trung tính, hoặc viền outline #1F2126 quanh mảng sáng (kem trên nền trắng sẽ chìm).
Để các app nhìn cùng một bộ: 1 điểm nhấn đỏ #E5383B trên motif. Nếu app cần màu khác cho đúng tinh thần thì được đổi, nhưng hỏi người dùng trước.
Kiểm tra bằng mockup taskbar Windows (nền tối và sáng, cỡ 24/32px) đặt cạnh vài icon app khác: icon phải to ngang các icon kia.

**Ưu tiên số 1 cho app PC: đẹp nhất ở cỡ pin trên taskbar Windows.** Khi phải đánh đổi giữa chi tiết ở cỡ lớn và độ rõ ở taskbar, luôn chọn taskbar.
- Cỡ taskbar thật trên Windows 10: **24px** (scale 100%), **32px** (125%), **36–40px** (150%), **48px** (200%). Thiết kế và duyệt chính ở **24px và 32px**; các cỡ lớn (256/512) chỉ là bản phóng to.
- Ở 24px: tối đa 2–3 khối chính, nét/khe hở ≥ 2px thật (≈ 40px trên viewBox 512), không chữ, không chi tiết < 2px. Bóng đổ/highlight có thể bỏ bớt nếu làm nhoè.
- Xuất `.ico` bằng các ảnh **vẽ/căn riêng theo từng cỡ** (ít nhất 16, 20, 24, 32, 40, 48, 64, 256), không chỉ thu nhỏ từ 512: căn mép khối vào lưới pixel (pixel-snap) để không bị mờ viền; bản 16/24/32 được phép đơn giản hoá motif.
- Preview cho người dùng **bắt buộc có mockup thanh taskbar Windows 10 thật** (nền tối + sáng, cỡ 24 và 32px, đặt cạnh icon Chrome/Explorer/các app Mondiro khác) — đây là ảnh chính để chốt icon.
- Màu gợi ý: dùng bảng màu rực ở trên; nét outline `#1F2126` chỉ khi cần tách mảng sáng khỏi nền sáng.
- Phải đọc được ở 16px: thử thu nhỏ 16/32/64px, bỏ chi tiết vụn. Gradient/bóng chỉ để tạo khối, không làm mờ hình chính.
- Vẽ bằng SVG (viewBox 512, lưu kèm `build/icon.svg`), rồi xuất:
  - Electron: `build/icon.png` 512×512 + `build/icon.ico` (16, 20, 24, 32, 40, 48, 64, 128, 256 — các cỡ nhỏ căn pixel riêng, xem mục taskbar ở trên).
  - Android: adaptive icon — foreground 108dp với motif nằm trong vùng an toàn 66dp, background màu `#262930`; kèm monochrome layer cho themed icon.
  (Riêng Android vẫn cần background vì launcher tự cắt hình theo mask.)
- Cho người dùng xem preview icon (nền tối, nền sáng và cỡ nhỏ) trước khi chốt.

## 5. Layout & UX chuẩn

**Desktop (Electron)**
- Bố cục: header → body (sidebar trái ~250px `--panel` + vùng chính `--stage`) → footer/status bar (có credit).
- Nhớ kích thước/vị trí cửa sổ giữa các lần mở (lưu settings). App kiểu tool nhỏ có thể khoá kích thước nếu người dùng muốn.
- Kéo thả file: viền nét đứt đỏ `2px dashed var(--red)` + nền `rgba(229,56,59,.08)` + chữ "Thả để mở".
- Empty state: tiêu đề 20px + 1 dòng hướng dẫn + danh sách phím tắt dạng `<kbd>`.
- Toast: góc dưới giữa, viền đỏ 1px bao quanh, tự ẩn.
- Mọi nút có tooltip `title` kèm phím tắt. Ưu tiên phím tắt cho thao tác lặp (Space play/pause, F fit, Ctrl+O mở).
- Text giao diện tiếng Việt có dấu, ngắn gọn, động từ trước ("Mở file json", "Xuất GIF").
- Không hiện đường dẫn dài làm vỡ layout — cắt bằng ellipsis hoặc ẩn.

**Android — Samsung Galaxy Z Fold 7**
- **Không có header logo + tên app** (để dành diện tích cho nội dung). Đầu màn hình chỉ là **1 hàng mỏng** (padding trên = safe-area + 2px), các icon nhỏ 38px dồn về **góc phải**: chấm đồng bộ → nút phụ (Tìm…) → nút cập nhật (§2b). Tên app chỉ còn ở launcher / màn hình khoá.
- Hai màn hình: **màn ngoài ~6.5" (2520×1080, ~21:9, dài hẹp)** và **màn trong ~8" (2184×1968, gần vuông)**.
- Thiết kế responsive theo window size class: màn ngoài = compact (1 cột), màn trong = medium/expanded (2 cột hoặc list-detail).
- Xử lý gập/mở không mất trạng thái (`configChanges` hoặc lưu state đúng cách), không khoá orientation.
- Touch target ≥ 48dp, chừa safe area/cutout, hỗ trợ dark theme (mặc định dark theo token ở §1).

## 6. Auto-update (app nằm trên GitHub repo — BẮT BUỘC)

GitHub username: `satthupc00`.

### 6.0 Không tự thông báo bản mới (BẮT BUỘC mọi app, cập nhật 24/12/2026)
- **Không tự kiểm tra cập nhật khi mở app**, không chạy kiểm tra ngầm định kỳ.
- **Không hiện bất kỳ thông báo / bảng / banner / toast / chấm đỏ / pulse "có bản mới"** nào mà người dùng không yêu cầu (kể cả tooltip, menu khay, badge).
- Người dùng chỉ biết có bản mới khi **tự bấm nút kiểm tra cập nhật** (§2b, hoặc nút "Kiểm tra cập nhật" trong Cài đặt / menu khay). Khi đó mới hiện kết quả: "latest" xanh lá, hoặc "Có bản mới vX.Y.Z" + nút Cập nhật (tải có thanh % rồi cài).
- **Không có nút / bảng "What's new" trong app** (xem §6.1).

- **Electron**: `electron-builder` + `electron-updater`, `publish: { provider: "github", owner: "satthupc00", repo: "<repo>" }`, `autoDownload: false`, **không** gọi `checkForUpdates` lúc khởi động. Người dùng bấm nút kiểm tra → có bản mới → 1 click tải + cài lại. Tăng `version` trong package.json mỗi bản phát hành.
- **Android**: khi người dùng bấm kiểm tra → so GitHub Releases mới nhất (`versionCode`/tag) → có bản mới thì hỏi → tải APK (hiện %) → mở trình cài (`REQUEST_INSTALL_PACKAGES`, FileProvider). Repo private thì cần token hoặc kênh phát hành public — hỏi người dùng trước.
- Có GitHub Actions build tự động khi push nếu phù hợp.

### 6.1 Ghi chú thay đổi — KHÔNG hiển thị trong app (cập nhật 24/12/2026, thay quy định nút "What's new" cũ)

- **Không làm nút "What's new"**, không bảng thông báo cập nhật, không popup "bản mới có gì" trong app (desktop + Android). App cũ đang có thì gỡ ra khi sửa app đó.
- Mỗi lần tăng version, Claude vẫn **ghi thay đổi vào `release-notes.json` ở gốc repo** (không đóng gói vào app), chia nhóm **Mới / Cải thiện / Sửa lỗi**, tiếng Việt có dấu, viết cho người dùng hiểu (không tên hàm/thư viện, không chữ "Firebase"). File này chỉ dùng để tạo **mô tả GitHub Release** (CI đọc file này).
- Trong Cài đặt, nhóm "Phiên bản" chỉ gồm: số phiên bản + nút kiểm tra cập nhật (+ "latest"/"Có bản mới" sau khi bấm).

```json
{ "version": "1.4.0", "date": "2026-10-21",
  "new": ["..."],
  "improved": ["..."],
  "fixed": ["..."] }
```

### 6.1b Bản cập nhật liên quan quyền sử dụng / bảo mật (BẮT BUỘC mọi app, cập nhật 16/12/2026)

Áp dụng khi bản phát hành có thay đổi về bất kỳ phần nào sau đây:
- quyền sử dụng app
- key / kích hoạt
- giới hạn số máy
- quyền Admin
- mật khẩu Admin / mã PIN
- khóa app
- đăng nhập

Khi đó, ở **mọi nơi người dùng đọc được** chỉ ghi đúng 1 dòng duy nhất, không ghi thêm gì khác:

> **Update Admin**

Mọi nơi gồm: `release-notes.json` / `release-notes.md`, mô tả GitHub Release, `latest.yml` (app không còn bảng thông báo cập nhật, §6.1).
- Không ghi chi tiết (không "giới hạn 2 máy", không "thêm mật khẩu", không tên phím tắt, không cách hoạt động).
- Nếu cùng bản có thay đổi khác (tính năng, sửa lỗi) thì các dòng đó vẫn ghi bình thường, còn phần quyền sử dụng / bảo mật gộp thành 1 dòng "Update Admin".
- Commit message trên repo public cũng không ghi chi tiết cách vượt/kiểm tra quyền, phím tắt hay mật khẩu.

### 6.1c Nút "Phím tắt" trong Cài đặt (BẮT BUỘC mọi app có phím tắt, cập nhật 28/11/2026)

**Không liệt kê phím tắt tràn lan ngay trong trang Cài đặt.** Gom tất cả vào **1 nút "Phím tắt"** (icon lucide `keyboard` + chữ), đặt trong Cài đặt (nhóm "Khác" hoặc cạnh các nút phụ). Bấm vào → mở **bảng danh sách phím tắt**.
- Bảng là dialog/modal theo §9 (pop-in spring, nền mờ, đóng bằng Esc / bấm ra ngoài / nút X); có nút "Quay lại Cài đặt" nếu mở từ Cài đặt.
- Nội dung: lưới 2 cột — bên trái phím dạng `<kbd>`, bên phải mô tả ngắn tiếng Việt, động từ trước ("Tab mới", "Đóng tab"). Thao tác chuột đặc biệt (kéo, chuột giữa) cũng ghi ở đây.
- Trang Cài đặt chỉ còn các nhóm lựa chọn + các nút; không có danh sách `<kbd>` dài.
- Tooltip trên từng nút vẫn ghi kèm phím tắt như §5. Empty state vẫn được hiện vài phím tắt chính.
- Chuẩn tham chiếu: **MExplorer** (Cài đặt → Phím tắt).

### 6.2 Nút đặt app mặc định cho định dạng file (app PC mở được file)

Khi app có tính năng tự đặt mình làm **app mặc định** cho các định dạng nó hỗ trợ (ảnh, json, spine…), **luôn làm theo kiểu Mon View**. Cách làm đầy đủ (code + cấu hình, đủ để dựng lại kể cả khi repo M-View không còn) nằm ở **`references/default-app-windows.md`** — đọc file đó trước khi làm.

Tóm tắt:
- Installer (electron-builder `fileAssociations` + `build/installer.nsh`) đăng ký ProgId riêng `<App>.<ext>`, icon loại file, đưa app vào "Open with" và menu chuột phải "Mở bằng <App> (cửa sổ mới)". Gỡ sạch khi uninstall.
- Trong **Cài đặt** có nhóm **"Ứng dụng mặc định"**: lưới chip từng định dạng (trạng thái "Đặt" / "Đang đặt…" / "✓ <App>" xanh lá), nút **"Đặt mặc định tất cả"** (đỏ) và nút **"Default apps"** (mở trang Windows).
- Bấm → đặt thẳng bằng PowerShell **Set-FTA** (PS-SFTA, MIT, vendored + `asarUnpack`), không bắt người dùng qua hộp thoại. Thất bại 1 định dạng → mở hộp thoại "Open with" của Windows trên file tạm làm dự phòng.
- Trạng thái đọc từ registry (`UserChoice` → ProgId → lệnh open có chứa exe của app), tự làm mới khi cửa sổ được focus lại.

## 7. Giao file cho người dùng

**Mặc định: KHÔNG gửi bất kỳ file nào** — không file preview (HTML), không zip source, không bản build/installer/APK — sau mỗi lần build/sửa, kể cả app Android. Chỉ gửi khi người dùng **chủ động nhờ** trong lần đó (vd "gửi mình file preview", "gửi zip source").
- Thay vào đó: commit + push thay đổi lên repo GitHub của app (`satthupc00/<repo>`); bản phát hành đi qua GitHub Releases + auto-update (§6).
- Có thư mục máy tính được kết nối → ghi thẳng file vào thư mục repo đó (giữ cấu trúc) rồi commit/push.
- Cuối mỗi lần làm, báo ngắn gọn: đã push lên repo nào / nhánh nào, có tạo Release mới không (số version), và cách thử bằng các bước đơn giản cho người không biết code. Không gửi kèm file nếu không được hỏi.
- Ngoại lệ duy nhất: người dùng nhờ gửi → gửi đúng file được nhờ (Android: file preview HTML chạy được và/hoặc zip source). App chưa có repo GitHub thì hỏi người dùng có muốn tạo repo không, thay vì tự gửi zip.

## 9. Animation cho control (BẮT BUỘC mọi app desktop)

Mọi control phải có phản hồi chuyển động nhẹ, nhanh, đồng bộ giữa các app. Chuẩn tham chiếu: **Mondiro Spine Preview** (bản layout mới).

**Nguyên tắc**
- Ngắn: hover/màu 120ms, transform/bóng 220ms. Không animation nào > 450ms (trừ pulse chờ bấm).
- Easing: `--ease-out: cubic-bezier(.22,1,.36,1)` cho di chuyển; `--ease-spring: cubic-bezier(.34,1.56,.64,1)` cho dấu tick/pop.
- Chỉ animate `transform`, `opacity`, màu, `box-shadow` (không animate width/height/top của layout).
- Màu nhấn khi hover/chọn/focus luôn là `--red`.
- **KHÔNG dùng vạch / thanh highlight dọc ở cạnh trái** của item, card, toast, tab, menu (kiểu `border-left` đỏ hay `inset 3px 0 0`). Khi cần đánh dấu hover/chọn thì chỉ dùng: **viền bao quanh** (stroke 1px đỏ, vd `box-shadow:0 0 0 1px var(--red)`) hoặc **gạch chân dưới** (stroke 2px đỏ ở đáy, như thanh dưới tab).
- Bắt buộc có `@media (prefers-reduced-motion: reduce)` tắt animation.

**Token**
```css
:root{
  --ease-out:cubic-bezier(.22,1,.36,1);
  --ease-spring:cubic-bezier(.34,1.56,.64,1);
  --t-fast:.12s; --t-med:.22s;
}
button,select,input,.chip,.list-item{
  transition:background-color var(--t-fast) ease,border-color var(--t-fast) ease,color var(--t-fast) ease,
    box-shadow var(--t-med) var(--ease-out),transform var(--t-med) var(--ease-out),opacity var(--t-fast) ease}
button:not(:disabled):active{transform:scale(.95);transition-duration:.06s}
```

**Bảng hành vi**

| Control | Hover | Bấm / chọn |
|---|---|---|
| Nút chính (đỏ) | nhấc lên 1px, sáng hơn (`#F04447`), bóng đỏ `0 6px 16px rgba(229,56,59,.35)`, 1 vệt sáng quét ngang (sheen 0.6s) | lún xuống `scale(.97)` |
| Nút phụ / icon / text-btn | viền đỏ, nhấc 1px | `scale(.95)` |
| Tab | chữ sáng lên | **thanh đỏ 2px trượt** sang tab mới (left/width, 220ms ease-out, đặt bằng JS) |
| Chip (anim, tag) | viền đỏ, nhấc 1px | nền `--selected-bg` + viền đỏ, pop `scale(.9→1)` spring |
| Item trong list | nhấc lên 1px + viền đỏ 1px bao quanh (`box-shadow:0 0 0 1px var(--red)`) | giữ viền đỏ bao quanh + nền `--selected-bg` |
| Checkbox | viền đỏ | hộp tô đỏ, dấu ✓ **pop** `scale(0→1)` spring (vẽ bằng `::after`, `appearance:none`) |
| Toggle dạng nút (Loop…) | viền đỏ | dấu ✓ pop spring, nền `rgba(229,56,59,.12)` |
| Slider (range) | thumb trắng phóng `1.25` + quầng đỏ 4px | khi kéo `1.4` + quầng 6px; phần track đã kéo tô đỏ (`--fill`, cập nhật bằng JS mỗi frame để theo cả giá trị đổi từ code) |
| Input / select | viền sáng hơn | focus: viền đỏ + quầng `0 0 0 3px rgba(229,56,59,.18)` |
| Panel khi mở app | — | hiện dần + trượt lên 8px (`fx-rise` .45s), lệch nhau 60ms |
| Dialog / modal | — | pop-in `translateY(10px) scale(.96) → none` spring .32s, nền mờ fade .2s |
| Nút "có bản cập nhật" (chỉ sau khi người dùng bấm kiểm tra, §6.0) | — | pulse xanh nhẹ lặp lại cho tới khi bấm Cập nhật |
| Hold & drag sắp xếp (tab, sticker, card, item) | con trỏ `grab` | xem mục **Hold & drag** bên dưới — các phần tử khác luôn **trượt mượt** sang vị trí mới |

**Hold & drag sắp xếp lại (BẮT BUỘC có animation)**

Mỗi khi làm tính năng giữ và kéo để đổi chỗ (tab, sticker, thẻ, item list, layer…), các phần tử **luôn có animation di chuyển vị trí** — không bao giờ nhảy cóc.
- Phần tử đang kéo: nhấc lên `scale(1.04)`, bóng `0 10px 24px rgba(0,0,0,.45)`, viền đỏ bao quanh, `z-index` cao, theo sát con trỏ (không transition khi đang kéo), `cursor:grabbing`. Mờ nhẹ ô gốc hoặc hiện ô trống nét đứt đỏ ở chỗ sẽ thả.
- Các phần tử còn lại: khi thứ tự đổi, **trượt** sang chỗ mới bằng kỹ thuật **FLIP** (`transform` 220ms `--ease-out`) — áp dụng cho cả hàng ngang (tab), lưới (sticker) và list dọc.
- Khi thả: phần tử kéo **bay về đúng ô** (220ms ease-out) rồi hạ `scale` về 1 kèm pop nhẹ spring; huỷ kéo (Esc / thả ra ngoài) thì bay về chỗ cũ.
- Hold trên cảm ứng/Android: giữ ~250–350ms mới bắt đầu kéo (kèm rung nhẹ), để không nhầm với cuộn. Desktop: bắt đầu kéo khi chuột di > 4px.
- Dùng Pointer Events (`pointerdown/move/up` + `setPointerCapture`), không dùng HTML5 drag&drop mặc định (ảnh ma xấu, không animate được).
- Có `prefers-reduced-motion` thì đổi chỗ tức thì.

```js
// FLIP: gọi quanh mọi thay đổi thứ tự DOM để các phần tử trượt mượt
function flip(container, mutate){
  const items=[...container.children], first=new Map(items.map(el=>[el,el.getBoundingClientRect()]));
  mutate();                                   // đổi thứ tự DOM ở đây
  for(const el of container.children){
    if(el.classList.contains('dragging')) continue;
    const a=first.get(el); if(!a) continue;
    const b=el.getBoundingClientRect(), dx=a.left-b.left, dy=a.top-b.top;
    if(!dx&&!dy) continue;
    el.style.transition='none'; el.style.transform=`translate(${dx}px,${dy}px)`;
    requestAnimationFrame(()=>{el.style.transition='transform var(--t-med) var(--ease-out)';el.style.transform='';});
  }
}
```
Android (Compose): dùng `Modifier.animateItem()` trong `LazyColumn/LazyRow/LazyVerticalGrid` (hoặc thư viện reorderable) để item trượt khi đổi chỗ; item đang kéo phóng nhẹ + elevation.

**Mẫu code checkbox + slider**
```css
input[type=checkbox]{appearance:none;width:16px;height:16px;margin:0;border:1.5px solid #5A5F69;border-radius:4px;
  background:var(--panel);display:inline-grid;place-content:center;cursor:pointer}
input[type=checkbox]::after{content:'';width:9px;height:5px;border:2px solid #fff;border-top:0;border-right:0;
  transform:translateY(-1px) rotate(-45deg) scale(0);transition:transform var(--t-med) var(--ease-spring)}
input[type=checkbox]:checked{background:var(--red);border-color:var(--red)}
input[type=checkbox]:checked::after{transform:translateY(-1px) rotate(-45deg) scale(1)}

input[type=range]{-webkit-appearance:none;appearance:none;height:16px;background:transparent}
input[type=range]::-webkit-slider-runnable-track{height:4px;border-radius:4px;
  background:linear-gradient(to right,var(--red) var(--fill,0%),#474C55 var(--fill,0%))}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:12px;margin-top:-4px;border-radius:50%;
  background:#fff;transition:transform var(--t-med) var(--ease-spring),box-shadow var(--t-med) var(--ease-out)}
input[type=range]:hover::-webkit-slider-thumb{transform:scale(1.25);box-shadow:0 0 0 4px rgba(229,56,59,.25)}
```
```js
// tô phần đã kéo của mọi slider (kể cả khi giá trị đổi từ code)
(function tick(){document.querySelectorAll('input[type=range]').forEach(r=>{
  const p=((r.value-(r.min||0))/((r.max||100)-(r.min||0)))*100;r.style.setProperty('--fill',p+'%')});
  requestAnimationFrame(tick)})();
```

**Android (Compose)**: cùng tinh thần, gồm ripple đỏ nhạt, `animateFloatAsState` cho scale khi bấm (0.95, spring), chuyển tab có indicator trượt, checkbox/switch dùng animation mặc định của Material 3 tô màu `#E5383B`.

## 8. Checklist trước khi giao

- [ ] Desktop: header đúng §2 (icon 34px, "Mondiro" hoặc "Mon" đỏ 17px bold + phần tên còn lại trắng, cùng 1 hàng với logo, KHÔNG có dòng mô tả bên dưới). Android: không header logo/tên, chỉ hàng icon mỏng góc phải.
- [ ] Đã hỏi người dùng tên app (kèm 1 tên đề xuất).
- [ ] Góc phải trên đúng §2b: chấm đồng bộ (xanh lá khi xong) + nút cập nhật mũi tên xoay (PC: chỉ icon, tooltip "Kiểm tra cập nhật"). Không có chữ "Firebase" trên giao diện.
- [ ] App PC: đã ẩn thanh tiêu đề Windows, header kéo được, 3 nút cửa sổ cùng màu header (§2.1).
- [ ] App PC có khoá: 1 ô mật khẩu dài nhập tự do, phân biệt hoa thường, lưu hash (§2.2).
- [ ] Hold & drag (nếu có): các tab/sticker/item trượt mượt khi đổi chỗ, không nhảy cóc (§9).
- [ ] Có "Created by Mondiro".
- [ ] Icon: dùng logo người dùng đưa (không tự vẽ trừ khi được yêu cầu), đủ size .png/.ico hoặc adaptive icon.
- [ ] Dùng đúng token màu §1, không màu lạ ngoài bảng.
- [ ] Hover / active / focus-visible / disabled cho mọi control, animation đúng §9 (có reduced-motion).
- [ ] Empty state + drag-drop feedback + tooltip phím tắt.
- [ ] Android: thử cả màn ngoài và màn trong Z Fold 7.
- [ ] Repo GitHub: đã có auto-update, **không tự kiểm tra / không tự thông báo bản mới** — chỉ khi bấm nút (§6.0).
- [ ] Nút Cài đặt dùng icon bánh răng (lucide `settings`), không dùng icon mặt trời (§2b).
- [ ] Phím tắt gom vào 1 nút "Phím tắt" trong Cài đặt, không liệt kê tràn lan (§6.1c).
- [ ] Không có nút / bảng "What's new" trong app; `release-notes.json` (gốc repo) đã ghi đúng bản này cho GitHub Release (§6.1).
- [ ] App có đặt app mặc định: làm đúng kiểu Mon View theo `references/default-app-windows.md` (§6.2), đã test bản cài thật.
- [ ] Giao file đúng §7: đã push lên GitHub, KHÔNG gửi file preview / zip source / bản build trừ khi người dùng nhờ.