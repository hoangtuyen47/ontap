/**
 * Cấu hình kết nối Google Sheets (Google Apps Script Web App) cho: Gia Sư Aura - Ôn Tập Cùng Con
 *
 * HƯỚNG DẪN:
 * 1. Mở Google Sheet của hệ thống này -> Tiện ích mở rộng -> Apps Script.
 * 2. Dán toàn bộ nội dung file backend/Code.gs vào trình soạn thảo Apps Script và lưu lại.
 * 3. Nhấn "Triển khai" (Deploy) -> "Triển khai mới" (New deployment) -> chọn "Ứng dụng web" (Web app):
 *      - Thực thi dưới dạng: Tôi (Me)
 *      - Ai có quyền truy cập: Bất kỳ ai (Anyone)
 * 4. Copy đường dẫn Web App (có dạng https://script.google.com/macros/s/.../exec) và dán vào gasApiUrl bên dưới.
 */
window.APP_CONFIG = {
  appKey: 'gia-su-aura',
  appName: 'Gia Sư Aura - Ôn Tập Cùng Con',
  gasApiUrl: 'https://script.google.com/macros/s/AKfycbzFHZKV8Vo_cPiQdij7i9cg7IvOLitgU9KCxOxMhlj4SeP6Em4MxC-I6ZLKm3BXA3mKGg/exec' // <-- Dán URL https://script.google.com/macros/s/.../exec vào đây
};
