# Database Design — Shadowing Helper

## Stack
- **DB**: PostgreSQL (Neon qua Vercel Marketplace)
- **ORM**: Drizzle
- **Auth**: Clerk (hoặc NextAuth với Google OAuth)
- **Storage audio**: Vercel Blob (lưu file ghi âm user)

---

## Sơ đồ quan hệ

```
users 1─∞ lessons 1─∞ transcripts
users 1─∞ practice_sessions ∞─1 lessons
practice_sessions 1─∞ recordings ∞─1 transcripts
users 1─∞ daily_activity
users 1─1 streaks
users 1─∞ word_mistakes
```

---

## Bảng chi tiết

### `users`
| field | type | note |
|---|---|---|
| id | uuid PK | |
| email | text unique | |
| name | text | |
| avatar_url | text | |
| timezone | text | vd `Asia/Ho_Chi_Minh` — để reset streak đúng |
| daily_goal_minutes | int | default 10 |
| created_at | timestamptz | |

### `lessons` (1 video YouTube user thêm)
| field | type | note |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK → users | owner |
| youtube_id | text | vd `dQw4w9WgXcQ` |
| title | text | |
| thumbnail_url | text | |
| duration_sec | int | |
| language | text | default `en` |
| level | text | A1–C2 (optional) |
| is_favorite | bool | |
| created_at | timestamptz | |

### `transcripts` (từng dòng caption có timestamp)
| field | type | note |
|---|---|---|
| id | uuid PK | |
| lesson_id | uuid FK → lessons | |
| start_ms | int | |
| end_ms | int | |
| text | text | câu gốc |
| translation | text nullable | dịch (lazy load) |
| order_index | int | sort |

### `practice_sessions` (1 lần user luyện)
| field | type | note |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| lesson_id | uuid FK | |
| mode | text | `listen` / `mimic` / `parallel` / `overlap` / `dictation` |
| duration_sec | int | thời gian thực luyện |
| started_at | timestamptz | |
| ended_at | timestamptz | |

### `recordings` (ghi âm user theo câu)
| field | type | note |
|---|---|---|
| id | uuid PK | |
| session_id | uuid FK → practice_sessions | |
| transcript_id | uuid FK → transcripts | câu nào |
| blob_url | text | Vercel Blob URL |
| transcribed_text | text | STT của giọng user |
| score | int | 0–100 |
| word_errors | jsonb | `[{word, expected, got}]` |
| created_at | timestamptz | |

### `daily_activity` (agg theo ngày cho streak + heatmap)
| field | type | note |
|---|---|---|
| user_id | uuid FK | PK compound |
| date | date | PK compound (theo timezone user) |
| minutes_practiced | int | |
| sessions_count | int | |
| goal_met | bool | `minutes >= daily_goal` |

### `streaks`
| field | type | note |
|---|---|---|
| user_id | uuid PK FK | 1-1 |
| current_streak | int | |
| best_streak | int | |
| last_active_date | date | |
| freezes_available | int | bùa giữ streak |
| freezes_used_this_month | int | |

### `word_mistakes` (gợi ý ôn lại)
| field | type | note |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| word | text | |
| mistake_count | int | |
| last_seen_at | timestamptz | |

---

## Index gợi ý
- `lessons (user_id, created_at desc)` — list bài gần nhất
- `transcripts (lesson_id, order_index)` — load transcript theo thứ tự
- `practice_sessions (user_id, started_at desc)` — lịch sử
- `daily_activity (user_id, date desc)` — heatmap 1 năm
- `word_mistakes (user_id, mistake_count desc)` — top từ sai
