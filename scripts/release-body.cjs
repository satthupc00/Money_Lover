// Tạo mô tả GitHub Release từ release-notes.json (gốc repo). Ghi chú thay đổi chỉ nằm trên GitHub, không đóng gói vào app.
// Dùng: node scripts/release-body.cjs > RELEASE_BODY.md
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const n = JSON.parse(fs.readFileSync(path.join(root, 'release-notes.json'), 'utf8'));
const v = require(path.join(root, 'package.json')).version;
const sec = (k, t) => (n[k] && n[k].length ? `**${t}**\n${n[k].map((x) => `- ${x}`).join('\n')}\n\n` : '');
process.stdout.write(`## Mon Money Lover ${v}

**Tải về**
- **Điện thoại Android:** \`MonMoneyLover-${v}.apk\`
- **Máy tính Windows:** \`MonMoneyLover-Setup-${v}.exe\`

${sec('new', 'Mới')}${sec('improved', 'Cải thiện')}${sec('fixed', 'Sửa lỗi')}**Lưu ý**
- Android: bản 1.0.25 trở về trước là app cũ, không cài đè được: đồng bộ dữ liệu → cài \`MonMoneyLover-${v}.apk\` → gỡ bản cũ. Đã dùng bản 1.0.26 trở lên thì cập nhật đè bình thường.

Created by Mondiro
`);
