# NEON STRIKER

Tựa game bắn máy bay 2D màn hình dọc phong cách **Galaga / Space Shooter** kết hợp đồ họa **Cyberpunk / Synthwave Neon** trên HTML5 Canvas + JavaScript thuần (ES Modules) và đóng gói sẵn khung **Android WebView** có hỗ trợ **GitHub Releases OTA**.

## Tính năng chính
- **100% Procedural Graphics & Web Audio**: Không dùng file ảnh hay mp3 bên ngoài. Vẽ vector Neon với hiệu ứng phát sáng, nền vũ trụ 3 lớp sao Parallax + lưới Synthwave, tự tổng hợp âm thanh bằng Web Audio API.
- **Tối ưu 60 FPS**: Object Pooling cố định cho đạn, kẻ địch, hạt nổ, tia laser/sét, vật phẩm rơi và chữ nổi.
- **Điều khiển cảm ứng 1 tay**: Chạm và kéo bất kỳ đâu để di chuyển theo độ lệch ngón tay (không che tàu), tự động bắn liên tục, nút **Bom EMP** ở góc dưới phải.
- **5 mẫu Phi thuyền** (cấu hình tách riêng tại `www/js/config/ships.js`): *Cyber Dart*, *Crimson Viper*, *Emerald Titan*, *Solar Flare*, *Void Phantom* với chỉ số và nội tại riêng.
- **5 loại Đầu đạn** (nâng cấp Lv.1–Lv.5 tại Hangar): *Plasma*, *Spread Shotgun*, *Piercing Laser*, *Homing Missile*, *Chain Lightning*.
- **Đội hình Wave & Boss**: Đội hình chữ V, Ziczac, Vòng tròn, Gọng kìm; Boss khổng lồ mỗi 5 Wave với các kiểu đạn hoa thị (Bullet Hell) có khe né hợp lý.
- **Lưu tiến trình**: Tự động lưu vào `LocalStorage` và đồng bộ `player_save.json` trên Android.

## Chạy thử Live Preview trên PC
Nhấp đúp `Start-Preview.cmd` hoặc chạy:
```powershell
C:\Users\LOQ\AppData\Local\Python\pythoncore-3.15-64\python.exe D:\Apps\NeonStriker\scripts\dev-server.py 8780
```
Mở trình duyệt tại `http://127.0.0.1:8780`.
