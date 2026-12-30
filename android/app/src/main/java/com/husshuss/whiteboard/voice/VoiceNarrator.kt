package com.husshuss.whiteboard.voice

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.speech.tts.Voice
import com.husshuss.whiteboard.data.model.VoiceSettings
import java.util.Locale
import java.util.UUID

data class AndroidVoiceOption(
    val name: String,
    val label: String,
    val languageTag: String,
    val isNetwork: Boolean,
    val score: Int,
)

/**
 * Calm, natural Android TextToSpeech narrator with math-to-speech cleanup,
 * sentence-by-sentence chunking, voice quality ranking, and zero overlap.
 */
class VoiceNarrator(context: Context) {
    private val mainHandler = Handler(Looper.getMainLooper())
    private var tts: TextToSpeech? = null
    private var isReady = false
    private var currentToken: String = ""
    private var queue: MutableList<String> = mutableListOf()
    private var activeSettings = VoiceSettings()
    private var activeSpeed = 1f
    private var onComplete: (() -> Unit)? = null
    private var onErrorCallback: ((String) -> Unit)? = null

    init {
        tts = TextToSpeech(context.applicationContext) { status ->
            isReady = status == TextToSpeech.SUCCESS
            if (isReady) {
                tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(utteranceId: String?) {}
                    override fun onDone(utteranceId: String?) {
                        mainHandler.post {
                            if (utteranceId?.startsWith(currentToken) == true) {
                                speakNextInQueue()
                            }
                        }
                    }

                    @Deprecated("Deprecated in Java")
                    override fun onError(utteranceId: String?) {
                        mainHandler.post {
                            if (utteranceId?.startsWith(currentToken) == true) {
                                onErrorCallback?.invoke("Could not play voice on this device. Notes stay readable on screen.")
                            }
                        }
                    }
                })
            }
        }
    }

    fun getInstalledVoices(preferredLang: String): List<AndroidVoiceOption> {
        val engine = tts ?: return emptyList()
        if (!isReady) return emptyList()
        val all = engine.voices ?: return emptyList()

        val scored = all.map { v ->
            val tag = v.locale.toLanguageTag()
            val n = v.name.lowercase(Locale.ROOT)
            var score = 0
            if (v.quality >= Voice.QUALITY_HIGH) score += 40
            if (v.quality >= Voice.QUALITY_VERY_HIGH) score += 20
            if (n.contains("network") || n.contains("neural") || n.contains("wavenet")) score += 25
            if (n.contains("en-in") || n.contains("hi-in")) score += 8
            if (preferredLang == "hi" && tag.startsWith("hi")) score += 60
            if (preferredLang == "en" && tag.startsWith("en")) score += 60
            val hint = if (v.isNetworkConnectionRequired) "Online voice" else "Device voice"
            AndroidVoiceOption(
                name = v.name,
                label = "${v.locale.displayName} · $hint",
                languageTag = tag,
                isNetwork = v.isNetworkConnectionRequired,
                score = score,
            )
        }
        return scored.sortedByDescending { it.score }
    }

    fun cleanForSpeech(raw: String): String {
        var text = raw
            .replace(Regex("```[\\s\\S]*?```"), " this code example ")
            .replace(Regex("\\*\\*([^*]+)\\*\\*"), "$1")
            .replace(Regex("\\*([^*]+)\\*"), "$1")
            .replace(Regex("^#+\\s*", RegexOption.MULTILINE), "")
            .replace("→", " leads to ")
            .replace("⇌", " balances with ")
            .replace("CO₂", "carbon dioxide")
            .replace("H₂O", "water")
            .replace("O₂", "oxygen")
            .replace("O(log n)", "big O of log n")
            .replace("O(n)", "big O of n")
            .replace("×", " times ")
            .replace("÷", " divided by ")
            .replace("=", " equals ")
            .replace("Ω", " ohms ")
            .replace("·", ", ")
            .replace("—", ", ")
            .replace(Regex("\\s{2,}"), " ")
            .trim()

        text = text.replace(Regex("\\be\\.g\\.,?", RegexOption.IGNORE_CASE), "for example,")
        text = text.replace(Regex("\\bi\\.e\\.,?", RegexOption.IGNORE_CASE), "that is,")
        return text
    }

    private fun splitSentences(cleaned: String): List<String> {
        if (cleaned.isBlank()) return emptyList()
        return cleaned.split(Regex("(?<=[.!?])\\s+"))
            .map { it.trim() }
            .filter { it.isNotEmpty() }
    }

    fun speak(
        rawText: String,
        settings: VoiceSettings,
        speed: Float = 1f,
        onDone: (() -> Unit)? = null,
        onError: ((String) -> Unit)? = null,
    ) {
        stop()
        if (!settings.enabled || settings.textOnly) return
        if (!isReady || tts == null) {
            onError?.invoke("Voice engine is still starting up. Tap Play again in a moment.")
            return
        }

        activeSettings = settings
        activeSpeed = speed
        onComplete = onDone
        onErrorCallback = onError

        val chunks = splitSentences(cleanForSpeech(rawText))
        if (chunks.isEmpty()) {
            onDone?.invoke()
            return
        }

        currentToken = UUID.randomUUID().toString().take(8)
        queue = chunks.toMutableList()

        // Pick best matching voice
        val engine = tts!!
        val voices = engine.voices
        val chosen = voices?.firstOrNull { it.name == settings.voiceName }
            ?: voices?.firstOrNull {
                val tag = it.locale.toLanguageTag().lowercase(Locale.ROOT)
                (settings.preferredLang == "hi" && tag.startsWith("hi")) ||
                    (settings.preferredLang == "en" && tag.startsWith("en"))
            }
        if (chosen != null) {
            engine.voice = chosen
        } else {
            engine.language = if (settings.preferredLang == "hi") Locale("hi", "IN") else Locale.US
        }

        val mappedRate = (settings.rate * when {
            speed <= 0.6f -> 0.78f
            speed >= 1.9f -> 1.45f
            speed >= 1.4f -> 1.24f
            else -> 1.0f
        }).coerceIn(0.6f, 1.55f)

        engine.setSpeechRate(mappedRate)
        engine.setPitch(settings.pitch.coerceIn(0.86f, 1.14f))

        speakNextInQueue()
    }

    private fun speakNextInQueue() {
        val engine = tts ?: return
        if (queue.isEmpty()) {
            onComplete?.invoke()
            return
        }
        val sentence = queue.removeAt(0)
        val uttId = "${currentToken}_${queue.size}"
        engine.speak(sentence, TextToSpeech.QUEUE_FLUSH, null, uttId)
    }

    fun stop() {
        currentToken = ""
        queue.clear()
        mainHandler.removeCallbacksAndMessages(null)
        try {
            tts?.stop()
        } catch (_: Exception) {
        }
    }

    fun release() {
        stop()
        try {
            tts?.shutdown()
        } catch (_: Exception) {
        }
        tts = null
    }
}
