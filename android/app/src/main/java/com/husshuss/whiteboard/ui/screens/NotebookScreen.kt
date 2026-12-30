package com.husshuss.whiteboard.ui.screens

import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.husshuss.whiteboard.data.model.FlashcardDeck
import com.husshuss.whiteboard.data.model.Lesson
import com.husshuss.whiteboard.data.model.SavedQuiz
import com.husshuss.whiteboard.data.model.StudyNote
import com.husshuss.whiteboard.ui.theme.AccentRose
import com.husshuss.whiteboard.ui.theme.InkMuted
import com.husshuss.whiteboard.ui.theme.PaperLine
import com.husshuss.whiteboard.ui.theme.PaperNote
import com.husshuss.whiteboard.ui.theme.PaperSheet

@Composable
fun NotebookScreen(
    lessons: List<Lesson>,
    decks: List<FlashcardDeck>,
    quizzes: List<SavedQuiz>,
    notes: List<StudyNote>,
    onOpenLesson: (Lesson) -> Unit,
    onDeleteLesson: (String) -> Unit,
    onOpenDeck: (FlashcardDeck) -> Unit,
    onDeleteDeck: (String) -> Unit,
    onOpenQuiz: (SavedQuiz) -> Unit,
    onDeleteQuiz: (String) -> Unit,
    onDeleteNote: (String) -> Unit,
) {
    var tab by remember { mutableStateOf("lessons") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
    ) {
        Text("My Study Notebook", style = MaterialTheme.typography.displayLarge)
        Text("Saved privately on your phone — no login or paid cloud required.", style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 2.dp))

        Row(
            modifier = Modifier
                .horizontalScroll(rememberScrollState())
                .padding(vertical = 12.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            listOf(
                "lessons" to "Lessons (${lessons.size})",
                "decks" to "Cards (${decks.size})",
                "quizzes" to "Quizzes (${quizzes.size})",
                "notes" to "Notes (${notes.size})",
            ).forEach { (key, label) ->
                FilterChip(selected = tab == key, onClick = { tab = key }, label = { Text(label) })
            }
        }

        Surface(
            shape = RoundedCornerShape(18.dp),
            color = PaperSheet,
            modifier = Modifier
                .fillMaxWidth()
                .border(1.3.dp, PaperLine, RoundedCornerShape(18.dp)),
        ) {
            Column(modifier = Modifier.padding(14.dp)) {
                when (tab) {
                    "lessons" -> lessons.forEachIndexed { i, lesson ->
                        if (i > 0) HorizontalDivider(color = PaperLine)
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onOpenLesson(lesson) }
                                .padding(vertical = 12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(lesson.title, style = MaterialTheme.typography.titleMedium)
                                Text(
                                    "${lesson.scenes.size} scenes · ${if (lesson.source == "offline-guide") "Built-in guide" else "Custom lesson"}",
                                    style = MaterialTheme.typography.bodySmall,
                                )
                            }
                            if (lesson.source != "offline-guide") {
                                IconButton(onClick = { onDeleteLesson(lesson.id) }) {
                                    Icon(Icons.Default.DeleteOutline, contentDescription = "Delete", tint = AccentRose)
                                }
                            }
                        }
                    }

                    "decks" -> decks.forEachIndexed { i, deck ->
                        if (i > 0) HorizontalDivider(color = PaperLine)
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onOpenDeck(deck) }
                                .padding(vertical = 12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(deck.title, style = MaterialTheme.typography.titleMedium)
                                Text("${deck.cards.size} cards · ${deck.cards.count { it.status == "known" }} known", style = MaterialTheme.typography.bodySmall)
                            }
                            if (deck.source != "offline-guide") {
                                IconButton(onClick = { onDeleteDeck(deck.id) }) {
                                    Icon(Icons.Default.DeleteOutline, contentDescription = "Delete", tint = AccentRose)
                                }
                            }
                        }
                    }

                    "quizzes" -> quizzes.forEachIndexed { i, quiz ->
                        if (i > 0) HorizontalDivider(color = PaperLine)
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onOpenQuiz(quiz) }
                                .padding(vertical = 12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(quiz.title, style = MaterialTheme.typography.titleMedium)
                                val scorePart = quiz.score?.let { " · Last score $it/${quiz.questions.size}" } ?: ""
                                Text("${quiz.questions.size} questions · ${quiz.difficulty}$scorePart", style = MaterialTheme.typography.bodySmall)
                            }
                            if (quiz.source != "offline-guide") {
                                IconButton(onClick = { onDeleteQuiz(quiz.id) }) {
                                    Icon(Icons.Default.DeleteOutline, contentDescription = "Delete", tint = AccentRose)
                                }
                            }
                        }
                    }

                    "notes" -> {
                        if (notes.isEmpty()) {
                            Text(
                                "No saved study notes yet. Tap the bookmark icon during any lesson.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = InkMuted,
                                modifier = Modifier.padding(18.dp),
                            )
                        } else {
                            notes.forEach { n ->
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = PaperNote,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(vertical = 5.dp),
                                ) {
                                    Column(modifier = Modifier.padding(12.dp)) {
                                        Row(verticalAlignment = Alignment.CenterVertically) {
                                            Text(n.title, style = MaterialTheme.typography.headlineMedium, modifier = Modifier.weight(1f))
                                            IconButton(onClick = { onDeleteNote(n.id) }) {
                                                Icon(Icons.Default.DeleteOutline, contentDescription = "Delete note", tint = AccentRose)
                                            }
                                        }
                                        Text(n.content, style = MaterialTheme.typography.bodyMedium)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(24.dp))
    }
}
