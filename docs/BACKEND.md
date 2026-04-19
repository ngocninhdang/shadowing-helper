# Backend Design — Shadowing Helper

## Stack
- **Framework**: Next.js 16 (App Router) — Route Handlers + Server Actions
- **Runtime**: Node.js (mặc định) — một số route nhẹ có thể dùng Edge
- **Auth**: Clerk middleware (bảo vệ `/api/*` và `/app/*`)
- **DB client**: Drizzle ORM + Neon serverless driver
- **External services**:
  - YouTube Data API v3 (metadata video)
  - `youtube-transcript` (npm) — lấy caption
  - Vercel Blob (upload audio user)
  - Azure Speech / Web Speech API (STT + pronunciation scoring)

---

## Cấu trúc API

### 1. Lessons (bài học / video YouTube)

| Method | Route | Mục đích |
|---|---|---|
| POST | `/api/lessons` | Thêm bài mới từ link YouTube — fetch metadata + caption, lưu DB |
| GET | `/api/lessons` | List bài của user (pagination) |
| GET | `/api/lessons/[id]` | Chi tiết bài + transcript |
| PATCH | `/api/lessons/[id]` | Update (favorite, level, title) |
| DELETE | `/api/lessons/[id]` | Xoá bài |

**Flow POST `/api/lessons`**:
1. Parse `youtubeId` từ URL
2. Gọi YouTube API → title, thumbnail, duration
3. Gọi `youtube-transcript` → array `{start, duration, text}`
4. Nếu không có caption → trả `needs_manual_transcript: true`
5. Insert `lessons` + bulk insert `transcripts`

### 2. Transcripts

| Method | Route | Mục đích |
|---|---|---|
| POST | `/api/lessons/[id]/transcripts` | User paste transcript thủ công |
| PATCH | `/api/transcripts/[id]` | Sửa text / timestamp 1 dòng |
| POST | `/api/transcripts/[id]/translate` | Dịch lazy (gọi AI SDK, cache kết quả) |

### 3. Practice Sessions

| Method | Route | Mục đích |
|---|---|---|
| POST | `/api/sessions` | Bắt đầu session — trả `session_id` |
| PATCH | `/api/sessions/[id]` | Heartbeat: update `duration_sec` mỗi 30s |
| POST | `/api/sessions/[id]/end` | Kết thúc → trigger cập nhật `daily_activity` + `streaks` |

### 4. Recordings (ghi âm + chấm điểm)

| Method | Route | Mục đích |
|---|---|---|
| POST | `/api/recordings/upload-url` | Tạo presigned Vercel Blob URL (client upload trực tiếp) |
| POST | `/api/recordings` | Sau upload → gọi STT, chấm điểm, lưu DB |
| GET | `/api/recordings?session_id=` | List recordings của session |

**Flow chấm điểm** (trong POST `/api/recordings`):
1. Nhận `blob_url` + `transcript_id`
2. Gọi STT (Azure hoặc fallback Web Speech) → `transcribed_text`
3. So với `transcripts.text` → điểm + word diff
4. Lưu `recordings`
5. Update `word_mistakes` (upsert, tăng `mistake_count`)

### 5. Streak & Activity

| Method | Route | Mục đích |
|---|---|---|
| GET | `/api/streak` | Trả current + best + freezes |
| GET | `/api/activity?from=&to=` | Heatmap theo khoảng ngày |
| POST | `/api/streak/freeze` | Dùng bùa giữ streak |

### 6. Stats / Dashboard

| Method | Route | Mục đích |
|---|---|---|
| GET | `/api/stats/overview` | Tổng phút, avg score, streak |
| GET | `/api/stats/score-trend` | Điểm phát âm theo ngày (7d/30d) |
| GET | `/api/stats/weak-words` | Top từ sai nhiều nhất |

### 7. User

| Method | Route | Mục đích |
|---|---|---|
| GET | `/api/me` | Profile + settings |
| PATCH | `/api/me` | Update timezone, daily_goal |

---

## Logic Streak (quan trọng — dễ sai)

### Khi kết thúc session (`POST /api/sessions/[id]/end`):
```
1. today = ngày hiện tại theo timezone của user
2. Upsert daily_activity[user_id, today]:
     minutes_practiced += session.duration
     sessions_count += 1
     goal_met = minutes_practiced >= user.daily_goal_minutes
3. Nếu goal_met chuyển false → true lần đầu hôm nay:
     → gọi updateStreak(user_id, today)
```

### `updateStreak(user_id, today)`:
```
load streaks[user_id]
if last_active_date == today:
    return  // đã tính rồi
if last_active_date == today - 1 day:
    current_streak += 1
else if last_active_date < today - 1 day:
    // bị đứt
    gap = today - last_active_date - 1
    if gap <= freezes_available:
        freezes_available -= gap
        current_streak += 1  // giữ streak
    else:
        current_streak = 1   // reset
last_active_date = today
best_streak = max(best_streak, current_streak)
```

### Cron job hàng ngày (Vercel Cron)
- `0 */1 * * *` — mỗi giờ check user nào vừa qua 00:00 local time mà hôm trước không goal_met → reset streak nếu hết freeze
- Gửi push/email nhắc trước 22:00 local nếu hôm nay chưa đạt goal

---

## Caching

- `lessons` list user → `revalidateTag('lessons:' + userId)` sau khi thêm/sửa
- `stats/overview` → cache 5 phút, invalidate khi end session
- Caption YouTube → cache Vercel Runtime Cache theo `youtube_id` (không đổi)
- Translation từ AI → cache theo hash(text) vĩnh viễn

---

## Validation & Security
- Tất cả route `/api/*` check `userId` từ Clerk
- Row-level check: mọi query filter theo `user_id` (drizzle `where`)
- Zod schema validate body
- Rate limit upload recording (vd 100 req/giờ/user) qua Upstash Redis

---

## Thứ tự implement
1. Setup Next.js + Clerk + Drizzle + Neon + migrations
2. `/api/lessons` POST/GET (core flow: nhận link → có bài + transcript)
3. `/api/sessions` start/end + `daily_activity` + `streaks`
4. `/api/recordings` upload + chấm điểm
5. `/api/stats/*` cho dashboard
6. Cron job + notifications (V2)
