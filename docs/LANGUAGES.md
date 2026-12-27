# Languages — Igbo, Yoruba, Hausa, Pidgin, Nigerian English

Ụlọ AI is **not Igbo-only**. Nigeria's three major languages plus Pidgin and
Nigerian English are all first-class. Each household member selects their own
preferred language in the app (persisted per profile); the UI, example
phrases and the speech-recognition language hint follow that choice.

**Replies auto-detect per utterance.** The selected language is only a
default: Ụlọ detects the language of what the person actually said —
Igbo, Yoruba, Hausa, Pidgin or English — and replies in that same language,
whatever the setting says. Select Pidgin but speak English, the reply is
English; select Igbo but speak Yoruba, the reply is Yoruba; switch back to
Pidgin in the next breath and the reply switches back too. Detection runs
fresh on every utterance and never rewrites the saved default. Only a truly
ambiguous utterance (shared words like "light", "fan", "open gate") falls
back to the selected language, and a household-taught phrase keeps its
taught language. Code-switching is expected: the dominant language of the
utterance wins ("abeg gbanye ọkụ" replies in Igbo).

Implementation: `detectLanguage()` in `assets/js/parser.js` scores
language markers (diacritics optional) and `parseCommand()` returns the
reply language plus `detectedLanguage` / `languageSource`
(`detected` | `preferred` | `learned`). Both the demo and the simple app
reply from that detected language. Note the browser speech recognizer
still needs a language hint before transcription, so voice input uses the
selected language as its hint; detection then applies to the transcript.
Trained ASR language ID arrives with the speech roadmap below.

## Seed phrasebook (parser + data/intents.json)
| Intent | Igbo | Yoruba | Hausa | Pidgin |
|---|---|---|---|---|
| Turn on light | gbanye ọkụ | tan ìmọ́lẹ̀ / tan ina | kunna haske / kunna wuta | put on light |
| Turn off | gbanyụọ | pa ìmọ́lẹ̀ | kashe | off am / quench am |
| Open door/gate | mepee ụzọ | ṣí ìlẹ̀kùn | bude kofa | open gate |
| Close/lock | mechie ụzọ | tì ìlẹ̀kùn | rufe / kulle kofa | lock am |
| How are you | kedu ka ị mere | báwo ni | sannu / yaya kake | how far / how body |
| Welcome | nnọọ | ẹ káàbọ̀ | barka da zuwa | welcome o |
| Good evening | mgbede ọma | ẹ kú alẹ́ | barka da dare | good evening |
| Good night | ụra ọma | o dáàrọ̀ | sai da safe | i wan sleep |
| Thank you | daalụ | ẹ ṣé | na gode | thank you o |
| Power is out | ọkụ agaa | ina ti lọ | wuta ta tafi | NEPA don go |
| Power is back | NEPA abịa | ina ti dé | wuta ta dawo | NEPA don come |

Diacritics are optional everywhere (gbanyuo = gbanyụọ, si ilekun = ṣí ìlẹ̀kùn)
because most people type without them. Device words are multilingual too:
ọkụ/ina/haske (light), ụzọ/ìlẹ̀kùn/kofa (door), igbe onyonyo/tẹlifíṣàn/
talabijin (TV), famfo (pump), firiji (fridge).

## Dialects & mannerisms
Dialects vary (Igbo: Onitsha, Owerri, Awka, Nsukka; Yoruba: Lagos, Ibadan,
Ekiti; Hausa: Kano, Sokoto, Kaduna) — collect variants, never force one
"correct" form. Mannerisms matter as much as words: respect greetings for
elders (ẹ kú ilé, ndewo, sannu da zuwa), time-of-day greetings, softeners
(abeg, biko, jọ̀wọ́, don Allah). Households teach their own phrases in-app
(Teach Ụlọ); see LEARNING_AND_PRIVACY.md.

## Speech roadmap
1. Now: Web Speech API hints (ig-NG / yo-NG / ha-NG / en-NG where the browser
   supports them) + typed commands in all five languages.
2. Consented data collection per language with native-speaker teams:
   opt-in recordings, written consent, speaker payment/credit,
   anonymisation, community/linguist review. No scraping voices.
3. Fine-tune ASR + TTS per language; Pidgin model trained on Nigerian
   Pidgin data, not treated as "broken English".
4. Wake word per language ("Ụlọ!", "Ilé!", "Gida!") — to be tested with users.
