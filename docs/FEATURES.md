# Shadowing Helper — Danh sách chức năng

> Web app giúp luyện shadowing tiếng Anh. Nguồn video chính: YouTube (nhúng iframe).

---

## 1. Nguồn bài học
- Paste link YouTube → nhúng iframe player
- Lưu bài yêu thích, lịch sử luyện tập
- (V2) Upload mp3/mp4 riêng để unlock full waveform + Whisper

## 2. Transcript
- Tự động lấy caption từ YouTube
- Nếu không có → user paste transcript thủ công
- Hiển thị đồng bộ theo timestamp (highlight câu đang phát)
- Hover từ → nghĩa + phiên âm IPA
- Ẩn / blur transcript để ép nghe

## 3. Player luyện tập (YouTube IFrame API)
- Play / pause, seek
- A-B loop theo câu
- Chỉnh tốc độ 0.25x – 2x
- Lặp câu N lần tự động
- Phím tắt: `space` (play/pause), `← →` (câu trước/sau), `R` (lặp)

## 4. Ghi âm & chấm phát âm
- Record giọng user (MediaRecorder API)
- Play song song audio gốc + giọng mình
- Vẽ waveform giọng user
- Speech-to-text giọng user → so với transcript
- Chấm điểm phát âm (Azure Pronunciation Assessment hoặc Levenshtein)
- Highlight từ phát âm sai

## 5. Chế độ luyện tập
- Listen → Mimic → Parallel → Overlap
- Dictation (nghe chép chính tả)
- Mục tiêu phút / ngày

## 6. 🔥 Chuỗi ngày học (Streak)
- Đếm số ngày liên tiếp luyện đủ mục tiêu (vd: ≥10 phút hoặc ≥1 session)
- Lịch calendar heatmap (như GitHub contribution graph)
- Huy hiệu mốc: 3 / 7 / 30 / 100 / 365 ngày
- **Streak freeze**: 1–2 "lá bùa" / tháng để giữ streak khi lỡ ngày
- Thông báo nhắc nhở (push / email) trước khi hết ngày
- Hiển thị streak hiện tại + best streak trên dashboard
- Reset theo múi giờ local của user (00:00 local time)

## 7. Tiến độ & phân tích
- Dashboard: thời gian luyện, điểm phát âm theo thời gian
- Danh sách từ / âm hay sai → ôn lại
- Export báo cáo (CSV / PDF)

## 8. Tài khoản
- Login Google / email
- Sync bài + tiến độ đa thiết bị (quan trọng để streak chính xác)

---

## Phạm vi MVP (đề xuất)
- [ ] (1) Paste link YouTube + nhúng player
- [ ] (2) Lấy caption YouTube + hiển thị sync
- [ ] (3) A-B loop + tốc độ + lặp câu
- [ ] (4) Record giọng + play song song
- [ ] (4) Chấm điểm text-based (STT + Levenshtein)
- [ ] (6) Streak cơ bản (đếm ngày + heatmap)
- [ ] (8) Login Google

## V2+
- Upload file riêng + Whisper + waveform gốc
- Azure Pronunciation Assessment
- Streak freeze, badge, push notification
- Export báo cáo
