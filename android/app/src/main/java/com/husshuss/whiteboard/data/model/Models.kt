package com.husshuss.whiteboard.data.model

import kotlinx.serialization.Serializable

@Serializable
data class DrawElement(
    val kind: String,
    val x: Float,
    val y: Float,
    val x2: Float? = null,
    val y2: Float? = null,
    val cx: Float? = null,
    val cy: Float? = null,
    val w: Float? = null,
    val h: Float? = null,
    val r: Float? = null,
    val label: String? = null,
    val color: String = "pencil",
    val fill: Boolean = false,
    val dashed: Boolean = false,
    val size: String? = null,
    val icon: String? = null,
    val stepOrder: Int = 1,
)

@Serializable
data class KeyTerm(
    val term: String,
    val definition: String,
)

@Serializable
data class LessonScene(
    val id: String,
    val title: String,
    val subtitle: String = "",
    val narration: String,
    val explanationNotes: String,
    val highlightTip: String? = null,
    val example: String? = null,
    val durationSec: Int = 20,
    val elements: List<DrawElement> = emptyList(),
)

@Serializable
data class Lesson(
    val id: String,
    val title: String,
    val topic: String,
    val summary: String = "",
    val objectives: List<String> = emptyList(),
    val keyTerms: List<KeyTerm> = emptyList(),
    val scenes: List<LessonScene> = emptyList(),
    val source: String = "ai",
    val createdAt: Long = System.currentTimeMillis(),
    val lastSceneIndex: Int = 0,
    val sourceDocName: String? = null,
    val notice: String? = null,
)

@Serializable
data class Flashcard(
    val id: String,
    val front: String,
    val back: String,
    val concept: String = "Key Idea",
    val explanation: String = "",
    val status: String = "new", // "new" | "known" | "revise"
)

@Serializable
data class FlashcardDeck(
    val id: String,
    val title: String,
    val topic: String,
    val cards: List<Flashcard> = emptyList(),
    val createdAt: Long = System.currentTimeMillis(),
    val source: String = "ai",
    val notice: String? = null,
)

@Serializable
data class QuizQuestion(
    val id: String,
    val type: String, // "mcq" | "truefalse" | "short"
    val question: String,
    val options: List<String>? = null,
    val correctAnswer: String,
    val explanation: String,
    val topicTag: String = "Core Concept",
)

@Serializable
data class QuizResultAttempt(
    val questionId: String,
    val userAnswer: String,
    val isCorrect: Boolean,
)

@Serializable
data class SavedQuiz(
    val id: String,
    val title: String,
    val topic: String,
    val difficulty: String = "easy",
    val questions: List<QuizQuestion> = emptyList(),
    val attempts: List<QuizResultAttempt>? = null,
    val score: Int? = null,
    val completedAt: Long? = null,
    val weakTopics: List<String>? = null,
    val createdAt: Long = System.currentTimeMillis(),
    val source: String = "ai",
    val notice: String? = null,
)

@Serializable
data class UploadedStudyDoc(
    val id: String,
    val name: String,
    val mimeType: String,
    val sizeBytes: Long,
    val kind: String, // "text" | "pdf" | "image"
    val textContent: String? = null,
    val base64Data: String? = null,
    val extractedPreview: String,
    val chapters: List<String> = emptyList(),
    val uploadedAt: Long = System.currentTimeMillis(),
)

@Serializable
data class StudyNote(
    val id: String,
    val lessonId: String? = null,
    val title: String,
    val content: String,
    val createdAt: Long = System.currentTimeMillis(),
)

@Serializable
data class TutorMessage(
    val id: String,
    val role: String, // "student" | "teacher"
    val text: String,
    val sceneTitle: String? = null,
    val createdAt: Long = System.currentTimeMillis(),
)

@Serializable
data class VoiceSettings(
    val enabled: Boolean = true,
    val voiceName: String = "",
    val preferredLang: String = "en", // "en" | "hi" | "auto"
    val rate: Float = 0.94f,
    val pitch: Float = 1.0f,
    val textOnly: Boolean = false,
)

@Serializable
data class DocSection(
    val title: String,
    val content: String,
    val keyPoints: List<String> = emptyList(),
)

@Serializable
data class DocStudyResult(
    val heading: String,
    val summary: String,
    val sections: List<DocSection> = emptyList(),
    val chapters: List<String> = emptyList(),
)
