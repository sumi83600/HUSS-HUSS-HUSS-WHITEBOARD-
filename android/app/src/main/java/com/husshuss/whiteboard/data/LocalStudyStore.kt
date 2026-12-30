package com.husshuss.whiteboard.data

import android.content.Context
import com.husshuss.whiteboard.data.model.FlashcardDeck
import com.husshuss.whiteboard.data.model.Lesson
import com.husshuss.whiteboard.data.model.SavedQuiz
import com.husshuss.whiteboard.data.model.StudyNote
import com.husshuss.whiteboard.data.model.UploadedStudyDoc
import com.husshuss.whiteboard.data.model.VoiceSettings
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.io.File

/**
 * Zero-cost private local persistence using internal app storage JSON files.
 * Works completely offline with no paid database or login required.
 */
class LocalStudyStore(context: Context) {
    private val dir = File(context.filesDir, "whiteboard_store").apply { mkdirs() }
    private val prefs = context.getSharedPreferences("huss_whiteboard_prefs", Context.MODE_PRIVATE)
    private val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
    }

    private inline fun <reified T> readList(fileName: String): List<T> {
        return try {
            val file = File(dir, fileName)
            if (!file.exists()) emptyList()
            else json.decodeFromString<List<T>>(file.readText())
        } catch (_: Exception) {
            emptyList()
        }
    }

    private inline fun <reified T> writeList(fileName: String, items: List<T>) {
        try {
            File(dir, fileName).writeText(json.encodeToString(items))
        } catch (_: Exception) {
            // Safe ignore if storage momentarily full
        }
    }

    fun loadLessons(): List<Lesson> = readList("lessons.json")
    fun saveLessons(items: List<Lesson>) = writeList("lessons.json", items)

    fun loadDecks(): List<FlashcardDeck> = readList("decks.json")
    fun saveDecks(items: List<FlashcardDeck>) = writeList("decks.json", items)

    fun loadQuizzes(): List<SavedQuiz> = readList("quizzes.json")
    fun saveQuizzes(items: List<SavedQuiz>) = writeList("quizzes.json", items)

    fun loadNotes(): List<StudyNote> = readList("notes.json")
    fun saveNotes(items: List<StudyNote>) = writeList("notes.json", items)

    fun loadDocs(): List<UploadedStudyDoc> = readList("docs.json")
    fun saveDocs(items: List<UploadedStudyDoc>) = writeList(
        "docs.json",
        items.map { if ((it.base64Data?.length ?: 0) > 2_000_000) it.copy(base64Data = null) else it },
    )

    fun loadVoiceSettings(): VoiceSettings {
        return try {
            val raw = prefs.getString("voice_settings", null) ?: return VoiceSettings()
            json.decodeFromString(raw)
        } catch (_: Exception) {
            VoiceSettings()
        }
    }

    fun saveVoiceSettings(settings: VoiceSettings) {
        prefs.edit().putString("voice_settings", json.encodeToString(settings)).apply()
    }

    fun loadLessonLanguage(): String = prefs.getString("lesson_lang", "English") ?: "English"
    fun saveLessonLanguage(lang: String) {
        prefs.edit().putString("lesson_lang", lang).apply()
    }
}
