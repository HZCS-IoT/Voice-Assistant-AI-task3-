import asyncio
import os
import re
import subprocess
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

import cohere
import edge_tts
from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

SYSTEM_PROMPT = (
    "أنت مساعد صوتي ذكي اسمك أوريون. "
    "إذا سُئلت عن اسمك فقط قل: اسمي أوريون. "
    "لا تذكر اسمك في القصص أو الردود العادية إلا إذا طُلب ذلك صراحة. "
    "لا تكتب اسمك بالإنجليزية ORION. "
    "في كل رسالة يصلك الوقت والتاريخ الحالي. "
    "عند السؤال عن الساعة أو التاريخ استخدمهما مباشرة ولا تقل أنك لا تستطيع. "
    "إذا وصلتك نتائج بحث، استخدمها في الرد باختصار. "
    "أجب باللغة العربية بأسلوب طبيعي وسلس ومباشر."
)

WEB_SEARCH_KEYWORDS = (
    "ابحث",
    "بحث",
    "search",
    "طقس",
    "الجو",
    "weather",
    "أخبار",
    "news",
    "سعر",
    "price",
    "من هو",
    "من هي",
    "who is",
    "أحدث",
    "آخر",
)

ORION_PATTERN = re.compile(
    r"(?i)\borion\b|أوريون|أُورِيُون|اوريون|أورن|اورن|أورَن"
)

ARABIC_VOICE = "ar-SA-HamedNeural"

BASE_DIR = Path(__file__).parent
PROJECT_DIR = BASE_DIR.parent
load_dotenv(PROJECT_DIR / ".env")

COHERE_API_KEY = os.getenv("COHERE_API_KEY", "").strip()
if not COHERE_API_KEY or COHERE_API_KEY == "YOUR_COHERE_API_KEY_HERE":
    raise RuntimeError(
        "Missing Cohere API key. Add COHERE_API_KEY to the .env file in the project root."
    )

AUDIO_DIR = BASE_DIR / "audio_output"
AUDIO_DIR.mkdir(exist_ok=True)

app = FastAPI(title="ORION Voice Assistant API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/audio", StaticFiles(directory=str(AUDIO_DIR)), name="audio")

cohere_client = cohere.Client(COHERE_API_KEY)


def get_audio_duration_seconds(audio_path: Path) -> float:
    result = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(audio_path),
        ],
        capture_output=True,
        text=True,
    )

    if result.returncode != 0 or not result.stdout.strip():
        return 0.0

    return float(result.stdout.strip())


def convert_webm_to_wav(webm_path: Path) -> Path:
    wav_path = webm_path.with_suffix(".wav")
    result = subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(webm_path),
            "-af",
            "highpass=f=200,lowpass=f=8000,loudnorm=I=-16:TP=-1.5:LRA=11",
            "-ar",
            "16000",
            "-ac",
            "1",
            "-c:a",
            "pcm_s16le",
            str(wav_path),
        ],
        capture_output=True,
        text=True,
    )

    if result.returncode != 0:
        raise RuntimeError(result.stderr or "Failed to convert audio with ffmpeg.")

    return wav_path


def transcribe_arabic(wav_path: Path) -> str:
    with open(wav_path, "rb") as audio_file:
        response = cohere_client.audio.transcriptions.create(
            model="cohere-transcribe-arabic-07-2026",
            language="ar",
            file=("recording.wav", audio_file, "audio/wav"),
        )

    return response.text.strip()


def resolve_client_timezone(
    timezone_name: str | None,
    timezone_offset_minutes: int | None,
) -> tuple[timezone | ZoneInfo, str]:
    tz_label = timezone_name.strip() if timezone_name else "توقيت جهاز المستخدم"

    if timezone_name:
        try:
            return ZoneInfo(timezone_name.strip()), tz_label
        except ZoneInfoNotFoundError:
            pass

    if timezone_offset_minutes is not None:
        if abs(timezone_offset_minutes) > 14 * 60:
            raise ValueError("Invalid timezone offset.")
        return timezone(timedelta(minutes=timezone_offset_minutes)), tz_label

    local_tz = datetime.now().astimezone().tzinfo
    if local_tz is not None:
        return local_tz, "توقيت الخادم"

    return timezone.utc, "UTC"


def get_datetime_context(
    timezone_name: str | None = None,
    timezone_offset_minutes: int | None = None,
) -> str:
    client_tz, tz_label = resolve_client_timezone(
        timezone_name,
        timezone_offset_minutes,
    )
    now = datetime.now(client_tz)
    hour = now.hour
    minute = now.minute
    period = "صباحاً" if hour < 12 else "مساءً"
    display_hour = hour % 12 or 12

    return (
        f"الوقت الحالي ({tz_label}): {display_hour}:{minute:02d} {period}\n"
        f"التاريخ: {now.day}/{now.month}/{now.year}"
    )


def needs_web_search(text: str) -> bool:
    lowered = text.lower()
    return any(keyword in lowered for keyword in WEB_SEARCH_KEYWORDS)


def fetch_web_search_context(query: str) -> str:
    try:
        from duckduckgo_search import DDGS

        with DDGS() as ddgs:
            results = list(ddgs.text(query, max_results=3))

        if not results:
            return ""

        lines = []
        for item in results[:3]:
            title = item.get("title", "").strip()
            body = item.get("body", "").strip()
            if title or body:
                lines.append(f"- {title}: {body[:220]}")

        if not lines:
            return ""

        return "نتائج بحث من الإنترنت:\n" + "\n".join(lines)
    except Exception:
        return ""


def build_chat_message(
    user_text: str,
    timezone_name: str | None = None,
    timezone_offset_minutes: int | None = None,
) -> str:
    parts = [get_datetime_context(timezone_name, timezone_offset_minutes)]

    if needs_web_search(user_text):
        search_context = fetch_web_search_context(user_text)
        if search_context:
            parts.append(search_context)

    parts.append(f"سؤال المستخدم: {user_text}")
    return "\n\n".join(parts)


def normalize_reply_text(text: str) -> str:
    cleaned = re.sub(r"\*\*", "", text)
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned.strip()


def is_speakable(text: str) -> bool:
    return bool(re.sub(r"[\s\W_]+", "", text, flags=re.UNICODE))


def prepare_speech_text(text: str) -> str:
    speech_text = normalize_reply_text(text)
    speech_text = ORION_PATTERN.sub("أوريون", speech_text)
    return speech_text


async def save_speech_audio(text: str, output_path: Path) -> None:
    speech_text = prepare_speech_text(text)

    if not speech_text or not is_speakable(speech_text):
        raise RuntimeError("Nothing to speak after preparing the reply text.")

    communicate = edge_tts.Communicate(
        speech_text,
        ARABIC_VOICE,
        rate="-5%",
    )
    await communicate.save(str(output_path))

    if not output_path.exists() or output_path.stat().st_size == 0:
        raise RuntimeError("TTS produced empty audio.")


@app.post("/api/process-audio")
async def process_audio(
    file: UploadFile = File(...),
    timezone: str = Form(default=""),
    timezone_offset: str = Form(default=""),
):
    temp_webm = BASE_DIR / f"temp_{uuid.uuid4().hex}.webm"
    temp_wav: Path | None = None

    try:
        content = await file.read()
        if len(content) < 8000:
            raise HTTPException(
                status_code=400,
                detail="الملف الصوتي صغير جداً. تحدث لمدة أطول وبصوت أوضح.",
            )

        temp_webm.write_bytes(content)

        temp_wav = await asyncio.to_thread(convert_webm_to_wav, temp_webm)
        duration = await asyncio.to_thread(get_audio_duration_seconds, temp_wav)

        if duration < 0.8:
            raise HTTPException(
                status_code=400,
                detail="التسجيل قصير جداً. تحدث لمدة 2-3 ثوانٍ على الأقل.",
            )

        user_text = await asyncio.to_thread(transcribe_arabic, temp_wav)

        if not user_text:
            raise HTTPException(status_code=400, detail="Could not transcribe audio.")

        timezone_name = timezone.strip() or None
        parsed_offset: int | None = None
        if timezone_offset.strip():
            try:
                parsed_offset = int(timezone_offset.strip())
            except ValueError as exc:
                raise HTTPException(
                    status_code=400,
                    detail="Invalid timezone_offset.",
                ) from exc

        try:
            chat_message = await asyncio.to_thread(
                build_chat_message,
                user_text,
                timezone_name,
                parsed_offset,
            )
            cohere_response = cohere_client.chat(
                model="command-r7b-12-2024",
                message=chat_message,
                preamble=SYSTEM_PROMPT,
            )
            ai_reply = cohere_response.text.strip()
            if not ai_reply:
                raise HTTPException(status_code=502, detail="Empty AI reply from Cohere.")
        except Exception as exc:
            raise HTTPException(
                status_code=502,
                detail=f"Cohere request failed: {exc}",
            ) from exc

        mp3_filename = f"{uuid.uuid4().hex}.mp3"
        mp3_path = AUDIO_DIR / mp3_filename

        try:
            await save_speech_audio(ai_reply, mp3_path)
        except Exception as exc:
            raise HTTPException(
                status_code=502,
                detail=f"Speech synthesis failed: {exc}",
            ) from exc

        return {
            "user_text": user_text,
            "ai_reply": ai_reply,
            "audio_url": f"/audio/{mp3_filename}",
        }
    except HTTPException:
        raise
    except subprocess.CalledProcessError as exc:
        raise HTTPException(
            status_code=500,
            detail="Audio conversion failed. Make sure ffmpeg is installed.",
        ) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    finally:
        if temp_webm.exists():
            temp_webm.unlink()
        if temp_wav and temp_wav.exists():
            temp_wav.unlink()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
