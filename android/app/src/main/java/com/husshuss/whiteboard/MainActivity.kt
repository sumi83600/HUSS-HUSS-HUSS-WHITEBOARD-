package com.husshuss.whiteboard

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.CheckBox
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Layers
import androidx.compose.material.icons.filled.UploadFile
import androidx.compose.material.icons.filled.VolumeOff
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextOverflow
import com.husshuss.whiteboard.data.FirebaseAiBridge
import com.husshuss.whiteboard.data.LocalStudyStore
import com.husshuss.whiteboard.data.OfflineLessons
import com.husshuss.whiteboard.data.WhiteboardApiClient
import com.husshuss.whiteboard.data.model.FlashcardDeck
import com.husshuss.whiteboard.data.model.Lesson
import com.husshuss.whiteboard.data.model.SavedQuiz
import com.husshuss.whiteboard.data.model.StudyNote
import com.husshuss.whiteboard.data.model.UploadedStudyDoc
import com.husshuss.whiteboard.data.model.VoiceSettings
import com.husshuss.whiteboard.ui.components.VoiceSettingsSheet
import com.husshuss.whiteboard.ui.screens.FlashcardsScreen
import com.husshuss.whiteboard.ui.screens.HomeScreen
import com.husshuss.whiteboard.ui.screens.LessonPlayerScreen
import com.husshuss.whiteboard.ui.screens.NotebookScreen
import com.husshuss.whiteboard.ui.screens.QuizScreen
import com.husshuss.whiteboard.ui.screens.UploadNotesScreen
import com.husshuss.whiteboard.ui.theme.AccentViolet
import com.husshuss.whiteboard.ui.theme.HussWhiteboardTheme
import com.husshuss.whiteboard.ui.theme.InkMuted
import com.husshuss.whiteboard.ui.theme.PaperCanvas
import com.husshuss.whiteboard.ui.theme.PaperSheet
import com.husshuss.whiteboard.voice.VoiceNarrator
import kotlinx.coroutines.launch
import java.util.UUID

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        FirebaseAiBridge.initializeIfEnabled(applicationContext)
        setContent {
            HussWhiteboardTheme {
                WhiteboardAppRoot()
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun WhiteboardAppRoot() {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    val store = remember { LocalStudyStore(context) }
    val apiClient = remember { WhiteboardApiClient() }
    val narrator = remember { VoiceNarrator(context) }

    DisposableEffect(Unit) {
        onDispose { narrator.release() }
    }

    var currentRoute by remember { mutableStateOf("home") }
    var showVoiceSheet by remember { mutableStateOf(false) }

    var voiceSettings by remember { mutableStateOf(store.loadVoiceSettings()) }
    var lessonLanguage by remember { mutableStateOf(store.loadLessonLanguage()) }

    val savedLessons = remember { mutableStateListOf<Lesson>().apply { addAll(store.loadLessons()) } }
    val decks = remember {
        mutableStateListOf<FlashcardDeck>().apply {
            val loaded = store.loadDecks()
            addAll(if (loaded.any { it.id == OfflineLessons.starterDeck.id }) loaded else loaded + OfflineLessons.starterDeck)
        }
    }
    val quizzes = remember {
        mutableStateListOf<SavedQuiz>().apply {
            val loaded = store.loadQuizzes()
            addAll(if (loaded.any { it.id == OfflineLessons.starterQuiz.id }) loaded else loaded + OfflineLessons.starterQuiz)
        }
    }
    val notes = remember { mutableStateListOf<StudyNote>().apply { addAll(store.loadNotes()) } }
    val docs = remember { mutableStateListOf<UploadedStudyDoc>().apply { addAll(store.loadDocs()) } }

    var activeLesson by remember { mutableStateOf<Lesson?>(null) }
    var activeDeck by remember { mutableStateOf<FlashcardDeck?>(decks.firstOrNull()) }
    var activeQuiz by remember { mutableStateOf<SavedQuiz?>(quizzes.firstOrNull()) }

    var generatingLesson by remember { mutableStateOf(false) }
    var lessonError by remember { mutableStateOf<String?>(null) }

    var generatingDeck by remember { mutableStateOf(false) }
    var deckError by remember { mutableStateOf<String?>(null) }

    var generatingQuiz by remember { mutableStateOf(false) }
    var quizError by remember { mutableStateOf<String?>(null) }

    val updateVoice: (VoiceSettings) -> Unit = { next ->
        voiceSettings = next
        store.saveVoiceSettings(next)
    }

    val startLesson: (String, UploadedStudyDoc?) -> Unit = { topic, doc ->
        lessonError = null
        generatingLesson = true
        scope.launch {
            try {
                val created = apiClient.generateLesson(
                    topic = topic,
                    language = lessonLanguage,
                    doc = doc,
                )
                savedLessons.removeAll { it.id == created.id }
                savedLessons.add(0, created)
                store.saveLessons(savedLessons.toList())
                activeLesson = created
                currentRoute = "lesson"
            } catch (e: Exception) {
                val msg = e.message ?: "Could not generate lesson right now."
                val offlineMatch = OfflineLessons.starterLessons.firstOrNull {
                    doc == null && topic.isNotBlank() &&
                        (it.topic.contains(topic, ignoreCase = true) || topic.contains(it.topic, ignoreCase = true))
                }
                if (offlineMatch != null) {
                    activeLesson = offlineMatch.copy(notice = "$msg Opened built-in guide instead.")
                    currentRoute = "lesson"
                } else {
                    lessonError = msg
                }
            } finally {
                generatingLesson = false
            }
        }
    }

    val createDeck: (String, String?, UploadedStudyDoc?) -> Unit = { topic, contextNotes, doc ->
        deckError = null
        generatingDeck = true
        currentRoute = "flashcards"
        scope.launch {
            try {
                val deck = apiClient.generateFlashcards(topic, contextNotes, 8, doc)
                decks.removeAll { it.id == deck.id }
                decks.add(0, deck)
                store.saveDecks(decks.toList())
                activeDeck = deck
            } catch (e: Exception) {
                deckError = e.message ?: "Could not create flashcards right now."
            } finally {
                generatingDeck = false
            }
        }
    }

    val createQuiz: (String, String, String?, UploadedStudyDoc?) -> Unit = { topic, diff, ctx, doc ->
        quizError = null
        generatingQuiz = true
        currentRoute = "quiz"
        scope.launch {
            try {
                val quiz = apiClient.generateQuiz(topic, diff, ctx, 6, doc)
                quizzes.removeAll { it.id == quiz.id }
                quizzes.add(0, quiz)
                store.saveQuizzes(quizzes.toList())
                activeQuiz = quiz
            } catch (e: Exception) {
                quizError = e.message ?: "Could not create quiz right now."
            } finally {
                generatingQuiz = false
            }
        }
    }

    val allLessonsForNotebook = savedLessons + OfflineLessons.starterLessons.filter { ol -> savedLessons.none { it.id == ol.id } }

    Scaffold(
        containerColor = PaperCanvas,
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        "HUSS HUSS HUSS WHITEBOARD",
                        style = MaterialTheme.typography.headlineMedium,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                },
                actions = {
                    IconButton(onClick = { showVoiceSheet = true }) {
                        Icon(
                            if (voiceSettings.enabled && !voiceSettings.textOnly) Icons.Default.VolumeUp else Icons.Default.VolumeOff,
                            contentDescription = "Voice settings",
                            tint = if (voiceSettings.enabled && !voiceSettings.textOnly) AccentViolet else InkMuted,
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = PaperCanvas),
            )
        },
        bottomBar = {
            if (currentRoute != "lesson") {
                NavigationBar(containerColor = PaperSheet) {
                    val items = listOf(
                        Triple("home", "Home", Icons.Default.Home),
                        Triple("upload", "Notes", Icons.Default.UploadFile),
                        Triple("flashcards", "Cards", Icons.Default.Layers),
                        Triple("quiz", "Quiz", Icons.Default.CheckBox),
                        Triple("notebook", "Book", Icons.Default.Book),
                    )
                    items.forEach { (route, label, icon) ->
                        NavigationBarItem(
                            selected = currentRoute == route,
                            onClick = {
                                narrator.stop()
                                currentRoute = route
                            },
                            icon = { Icon(icon, contentDescription = label) },
                            label = { Text(label) },
                        )
                    }
                }
            }
        },
    ) { innerPadding ->
        Box(modifier = Modifier.padding(innerPadding)) {
            when (currentRoute) {
                "home" -> HomeScreen(
                    recentLessons = savedLessons,
                    starterLessons = OfflineLessons.starterLessons,
                    lessonLanguage = lessonLanguage,
                    isGenerating = generatingLesson,
                    errorMessage = lessonError,
                    onLanguageChange = {
                        lessonLanguage = it
                        store.saveLessonLanguage(it)
                    },
                    onStartLesson = { topic -> startLesson(topic, null) },
                    onOpenLesson = {
                        narrator.stop()
                        activeLesson = it
                        currentRoute = "lesson"
                    },
                    onNavigate = {
                        narrator.stop()
                        currentRoute = it
                    },
                    onDismissError = { lessonError = null },
                )

                "lesson" -> activeLesson?.let { lesson ->
                    LessonPlayerScreen(
                        lesson = lesson,
                        voiceSettings = voiceSettings,
                        narrator = narrator,
                        apiClient = apiClient,
                        onVoiceSettingsOpen = { showVoiceSheet = true },
                        onToggleVoiceQuick = {
                            val nextOn = !(voiceSettings.enabled && !voiceSettings.textOnly)
                            updateVoice(voiceSettings.copy(enabled = nextOn, textOnly = !nextOn))
                            if (!nextOn) narrator.stop()
                        },
                        onBack = { currentRoute = "home" },
                        onSaveProgress = { id, sceneIdx ->
                            val idx = savedLessons.indexOfFirst { it.id == id && it.source != "offline-guide" }
                            if (idx >= 0 && savedLessons[idx].lastSceneIndex != sceneIdx) {
                                savedLessons[idx] = savedLessons[idx].copy(lastSceneIndex = sceneIdx)
                                store.saveLessons(savedLessons.toList())
                            }
                        },
                        onCreateFlashcards = { t, ctx -> createDeck(t, ctx, null) },
                        onCreateQuiz = { t, ctx -> createQuiz(t, "easy", ctx, null) },
                        onSaveNote = { lid, title, content ->
                            notes.add(0, StudyNote("note-${UUID.randomUUID()}", lid, title, content))
                            store.saveNotes(notes.toList())
                        },
                    )
                }

                "upload" -> UploadNotesScreen(
                    apiClient = apiClient,
                    isBusyLesson = generatingLesson,
                    onSaveDoc = { doc ->
                        docs.removeAll { it.id == doc.id }
                        docs.add(0, doc)
                        store.saveDocs(docs.toList())
                    },
                    onTeachDoc = { doc -> startLesson(doc.name, doc) },
                    onFlashcardsFromDoc = { doc -> createDeck(doc.name, doc.textContent, doc) },
                    onQuizFromDoc = { doc -> createQuiz(doc.name, "easy", doc.textContent, doc) },
                    onSaveStudyNote = { title, content ->
                        notes.add(0, StudyNote("note-${UUID.randomUUID()}", null, title, content))
                        store.saveNotes(notes.toList())
                    },
                )

                "flashcards" -> FlashcardsScreen(
                    decks = decks,
                    activeDeck = activeDeck,
                    isGenerating = generatingDeck,
                    error = deckError,
                    onSelectDeck = { activeDeck = it },
                    onGenerateDeck = { t -> createDeck(t, null, null) },
                    onUpdateDeck = { updated ->
                        val idx = decks.indexOfFirst { it.id == updated.id }
                        if (idx >= 0) decks[idx] = updated else decks.add(0, updated)
                        activeDeck = updated
                        store.saveDecks(decks.toList())
                    },
                )

                "quiz" -> QuizScreen(
                    quizzes = quizzes,
                    activeQuiz = activeQuiz,
                    isGenerating = generatingQuiz,
                    error = quizError,
                    onSelectQuiz = { activeQuiz = it },
                    onGenerateQuiz = { t, d -> createQuiz(t, d, null, null) },
                    onSaveCompletedQuiz = { completed ->
                        val idx = quizzes.indexOfFirst { it.id == completed.id }
                        if (idx >= 0) quizzes[idx] = completed else quizzes.add(0, completed)
                        activeQuiz = completed
                        store.saveQuizzes(quizzes.toList())
                    },
                    onLearnWeakTopic = { t -> startLesson(t, null) },
                )

                "notebook" -> NotebookScreen(
                    lessons = allLessonsForNotebook,
                    decks = decks,
                    quizzes = quizzes,
                    notes = notes,
                    onOpenLesson = {
                        activeLesson = it
                        currentRoute = "lesson"
                    },
                    onDeleteLesson = { id ->
                        savedLessons.removeAll { it.id == id }
                        store.saveLessons(savedLessons.toList())
                    },
                    onOpenDeck = {
                        activeDeck = it
                        currentRoute = "flashcards"
                    },
                    onDeleteDeck = { id ->
                        decks.removeAll { it.id == id }
                        store.saveDecks(decks.toList())
                    },
                    onOpenQuiz = {
                        activeQuiz = it
                        currentRoute = "quiz"
                    },
                    onDeleteQuiz = { id ->
                        quizzes.removeAll { it.id == id }
                        store.saveQuizzes(quizzes.toList())
                    },
                    onDeleteNote = { id ->
                        notes.removeAll { it.id == id }
                        store.saveNotes(notes.toList())
                    },
                )
            }
        }
    }

    if (showVoiceSheet) {
        VoiceSettingsSheet(
            settings = voiceSettings,
            narrator = narrator,
            onChange = updateVoice,
            onDismiss = { showVoiceSheet = false },
        )
    }
}
