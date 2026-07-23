# ORION — مساعد صوتي ذكي

مساعد صوتي يتحدث معك بالعربية: تتكلم في الميكروفون، يفهم كلامك، يرد بذكاء اصطناعي، ويُسمعك الرد صوتياً — بدون كتابة.

**مستودع GitHub:** [HZCS-IoT/Voice-Assistant-AI-task3-](https://github.com/HZCS-IoT/Voice-Assistant-AI-task3-)

---

## نظرة عامة

**ORION (أوريون)** هو تطبيق ويب يجمع بين واجهة حديثة (Next.js) وخادم خلفي (FastAPI) لبناء تجربة محادثة صوتية كاملة:

1. **تسجيل صوتك** من المتصفح عبر الميكروفون.
2. **تحويل الكلام إلى نص** (Speech-to-Text) بالعربية.
3. **توليد رد ذكي** من نموذج Cohere.
4. **تحويل الرد إلى صوت** (Text-to-Speech) وإعادة تشغيله لك.

الردود تظهر أيضاً كنص في واجهة المحادثة، مع إمكانية إيقاف صوت ORION أثناء التشغيل.

---

## فيديو العرض (Demo)

**ملف الفيديو:** [`AI_voice_small.mp4`](./AI_voice_small.mp4) (~1.7 MB)

[▶ مشاهدة / تحميل فيديو العرض على GitHub](https://github.com/HZCS-IoT/Voice-Assistant-AI-task3-/blob/main/AI_voice_small.mp4)

في الفيديو تم توضيح التشغيل الكامل للمشروع من **Visual Studio Code** على جهاز محلي:

### 1) تشغيل الخادم الخلفي (Backend)

في **Terminal الأول**:

```bash
pip install -r backend/requirements.txt
python backend/app.py
```

بعد التشغيل يعمل الخادم على: `http://localhost:8000`

### 2) تشغيل الواجهة الأمامية (Frontend)

في **Terminal ثاني**:

```bash
npm install
npm run dev
```

بعد التشغيل تفتح الواجهة على: `http://localhost:3000`

### 3) تجربة المحادثة الصوتية

من المتصفح، تم الضغط على زر الميكروفون والتحدث بثلاث أسئلة/طلبات:

| ما قيل | ما يفعله ORION |
|--------|----------------|
| سؤال عن **اسمه** | يجيب: **اسمي أوريون** |
| سؤال عن **الوقت** | يذكر الوقت والتاريخ حسب **توقيت جهازك** (المتصفح) |
| طلب **قصة قصيرة** | يروي قصة قصيرة بالعربية بأسلوب طبيعي ويسمعها صوتياً |

هذا يوضح أن المسار الكامل يعمل: **صوت → نص → ذكاء اصطناعي → صوت**.

---

## المميزات

- محادثة **صوت إلى صوت** باللغة العربية.
- واجهة محادثة تعرض رسائل **أنت** و**ORION** مع حالات واضحة: جاهز، تسجيل، تفكير، يتحدث.
- **معرفة الوقت والتاريخ** الحالي حسب توقيت جهاز المستخدم في كل طلب.
- **بحث ويب اختياري** عند الحاجة (طقس، أخبار، أسعار، إلخ) عبر DuckDuckGo.
- زر **إيقاف كلام ORION** أثناء تشغيل الرد الصوتي.
- معالجة صوتية عبر **FFmpeg** لتحسين جودة التسجيل قبل التفريغ.

---

## كيف يعمل المشروع؟

```
المتصفح (Next.js)
    │
    │  ① تسجيل صوت WebM من الميكروفون
    ▼
FastAPI — /api/process-audio
    │
    │  ② FFmpeg: WebM → WAV (16kHz mono)
    │  ③ Cohere Transcribe Arabic → نص المستخدم
    │  ④ إضافة الوقت/التاريخ (+ بحث ويب إن لزم)
    │  ⑤ Cohere Chat (command-r7b-12-2024) → رد ORION
    │  ⑥ edge-tts (ar-SA-HamedNeural) → ملف MP3
    ▼
المتصفح
    │
    │  ⑦ عرض النص + تشغيل الصوت
    ▼
المستخدم يسمع الرد
```

---

## التقنيات المستخدمة

| الطبقة | التقنية |
|--------|---------|
| الواجهة | Next.js 16, React 19, TypeScript, Tailwind CSS |
| الخادم | FastAPI, Uvicorn |
| Speech-to-Text | Cohere — `cohere-transcribe-arabic-07-2026` |
| LLM | Cohere — `command-r7b-12-2024` |
| Text-to-Speech | edge-tts — صوت `ar-SA-HamedNeural` |
| معالجة الصوت | FFmpeg |
| بحث ويب | duckduckgo-search |
| المتغيرات البيئية | python-dotenv |

---

## المتطلبات قبل التشغيل

تأكد من توفر التالي على جهازك:

- **Python 3.10+**
- **Node.js 18+** و **npm**
- **FFmpeg** مثبت ومضاف إلى PATH (مطلوب لتحويل الصوت)
- **مفتاح Cohere API** — احصل عليه من [cohere.com](https://cohere.com)

---

## التثبيت والتشغيل

### 1) استنساخ المشروع

```bash
git clone https://github.com/HZCS-IoT/Voice-Assistant-AI-task3-.git
cd Voice-Assistant-AI-task3-
```

### 2) إعداد مفتاح Cohere

انسخ ملف المثال وأضف مفتاحك:

```bash
copy .env.example .env
```

افتح `.env` وضع مفتاحك:

```env
COHERE_API_KEY=your_actual_cohere_api_key_here
```

> **مهم:** لا ترفع ملف `.env` إلى GitHub أو أي منصة تسليم — المفتاح سري.

### 3) تثبيت وتشغيل Backend

في **Terminal الأول** (من جذر المشروع):

```bash
pip install -r backend/requirements.txt
python backend/app.py
```

رسالة نجاح التشغيل تعني أن API جاهز على المنفذ **8000**.

### 4) تثبيت وتشغيل Frontend

في **Terminal ثاني**:

```bash
npm install
npm run dev
```

افتح المتصفح على: **http://localhost:3000**

### 5) الاستخدام

1. اسمح للمتصفح باستخدام **الميكروفون**.
2. اضغط زر الميكروفون و**تحدث 2–3 ثوانٍ على الأقل**.
3. اضغط مرة أخرى لإيقاف التسجيل وإرسال الصوت.
4. انتظر حتى ينتهي ORION من التفكير ثم استمع للرد.
5. يمكنك إيقاف الصوت بزر **«إيقاف كلام ORION»** أثناء التشغيل.

---

## أمثلة على ما يمكنك قوله

- **«ما اسمك؟»** → يرد: اسمي أوريون.
- **«كم الساعة؟»** أو **«ما التاريخ اليوم؟»** → يذكر الوقت والتاريخ حسب توقيت جهازك.
- **«احكِ لي قصة قصيرة»** → يروي قصة بالعربية ويسمعها لك.
- **«ما الطقس في الرياض؟»** → قد يستخدم بحث الويب إن وُجدت نتائج.

---

## هيكل المشروع

```
Voice-to-Voice AI Assistant/
├── app/                      # صفحات Next.js
│   ├── page.tsx              # الصفحة الرئيسية
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── voice-assistant.tsx   # واجهة المحادثة الصوتية الرئيسية
│   ├── neon-mic-button.tsx
│   ├── audio-visualizer.tsx
│   └── ui/                   # مكونات الواجهة
├── backend/
│   ├── app.py                # FastAPI — STT, LLM, TTS
│   ├── requirements.txt
│   └── audio_output/         # ملفات MP3 المؤقتة (يُنشأ تلقائياً)
├── lib/
├── public/
├── .env.example              # قالب مفتاح API
├── .gitignore
├── package.json
└── README.md
```

---

## نقاط API

| Method | Endpoint | الوصف |
|--------|----------|--------|
| `POST` | `/api/process-audio` | يستقبل ملف صوتي WebM ويرجع النص، الرد، ورابط الصوت |
| `GET` | `/audio/{filename}` | يخدم ملفات MP3 المُولَّدة |

---

## استكشاف الأخطاء

| المشكلة | الحل المحتمل |
|---------|--------------|
| `Missing Cohere API key` | أضف `COHERE_API_KEY` في ملف `.env` |
| `Failed to fetch` | تأكد أن `python backend/app.py` يعمل على المنفذ 8000 |
| `Audio conversion failed` | ثبّت FFmpeg وأضفه إلى PATH |
| `التسجيل قصير جداً` | تحدث 2–3 ثوانٍ على الأقل قبل إيقاف التسجيل |
| لا يظهر صوت | تحقق من إذن الميكروفون في المتصفح |
| خطأ 401/502 من Cohere | تحقق من صحة مفتاح API أو حصة الحساب |

---

## ملاحظات التسليم

- **لا ترفع:** `.env`، `node_modules/`، `.next/`، `backend/audio_output/`، أو ملفات صوت/فيديو مؤقتة.
- **ارفع:** كل ملفات المصدر، `.env.example`، `.gitignore`، وملفات الإعداد، **وفيديو العرض** `AI_voice_small.mp4`.
- المُقيّم يحتاج إضافة مفتاح Cohere الخاص به في `.env` قبل التشغيل.

---

## الروابط

- **GitHub:** https://github.com/HZCS-IoT/Voice-Assistant-AI-task3-
- **فيديو العرض:** [`AI_voice_small.mp4`](./AI_voice_small.mp4)

---

## Hashem did that 
