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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Cancel
import androidx.compose.material.icons.filled.Draw
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.husshuss.whiteboard.data.model.QuizResultAttempt
import com.husshuss.whiteboard.data.model.SavedQuiz
import com.husshuss.whiteboard.ui.theme.AccentAmberSoft
import com.husshuss.whiteboard.ui.theme.AccentRose
import com.husshuss.whiteboard.ui.theme.AccentRoseSoft
import com.husshuss.whiteboard.ui.theme.AccentSage
import com.husshuss.whiteboard.ui.theme.AccentSageSoft
import com.husshuss.whiteboard.ui.theme.AccentViolet
import com.husshuss.whiteboard.ui.theme.AccentVioletSoft
import com.husshuss.whiteboard.ui.theme.PaperLine
import com.husshuss.whiteboard.ui.theme.PaperNote
import com.husshuss.whiteboard.ui.theme.PaperSheet

@Composable
fun QuizScreen(
    quizzes: List<SavedQuiz>,
    activeQuiz: SavedQuiz?,
    isGenerating: Boolean,
    error: String?,
    onSelectQuiz: (SavedQuiz) -> Unit,
    onGenerateQuiz: (String, String) -> Unit,
    onSaveCompletedQuiz: (SavedQuiz) -> Unit,
    onLearnWeakTopic: (String) -> Unit,
) {
    var topic by remember { mutableStateOf("") }
    var difficulty by remember { mutableStateOf("easy") }

    val quiz = activeQuiz ?: quizzes.firstOrNull()
    var step by remember(quiz?.id) { mutableIntStateOf(0) }
    var selectedAnswer by remember(quiz?.id, step) { mutableStateOf("") }
    var submittedCurrent by remember(quiz?.id, step) { mutableStateOf<QuizResultAttempt?>(null) }
    val attempts = remember(quiz?.id) { mutableStateListOf<QuizResultAttempt>() }
    var finished by remember(quiz?.id) { mutableStateOf(false) }

    val evaluate: (String, String, String) -> Boolean = { expected, actual, type ->
        val a = actual.trim().lowercase()
        val b = expected.trim().lowercase()
        if (a.isEmpty()) false
        else if (type == "short") {
            a == b || b.contains(a) || a.contains(b)
        } else a == b
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
    ) {
        Text("Quiz Time", style = MaterialTheme.typography.displayLarge)
        Text("A calm paper worksheet to check what clicked.", style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 2.dp))

        Spacer(Modifier.height(14.dp))

        OutlinedTextField(
            value = topic,
            onValueChange = { topic = it },
            placeholder = { Text("Topic for a new quiz worksheet...") },
            singleLine = true,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth(),
        )
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(top = 8.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf("easy", "medium", "difficult").forEach { d ->
                    FilterChip(
                        selected = difficulty == d,
                        onClick = { difficulty = d },
                        label = { Text(d.replaceFirstChar { it.uppercase() }) },
                    )
                }
            }
            Button(
                onClick = {
                    if (topic.isNotBlank()) {
                        onGenerateQuiz(topic.trim(), difficulty)
                        topic = ""
                        step = 0
                        attempts.clear()
                        finished = false
                    }
                },
                enabled = !isGenerating && topic.isNotBlank(),
                colors = ButtonDefaults.buttonColors(containerColor = AccentViolet),
            ) {
                if (isGenerating) CircularProgressIndicator(color = PaperSheet, strokeWidth = 2.dp, modifier = Modifier.size(16.dp))
                else Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(4.dp))
                Text("New")
            }
        }

        error?.let {
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = AccentAmberSoft,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 10.dp),
            ) {
                Text(it, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(12.dp))
            }
        }

        if (quizzes.size > 1) {
            Row(
                modifier = Modifier
                    .horizontalScroll(rememberScrollState())
                    .padding(vertical = 8.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                quizzes.forEach { q ->
                    FilterChip(
                        selected = quiz?.id == q.id,
                        onClick = {
                            onSelectQuiz(q)
                            step = 0
                            attempts.clear()
                            finished = false
                        },
                        label = { Text(q.title) },
                    )
                }
            }
        }

        quiz?.let { qz ->
            val currentQ = qz.questions.getOrNull(step)
            Spacer(Modifier.height(10.dp))

            if (!finished && currentQ != null) {
                Surface(
                    shape = RoundedCornerShape(20.dp),
                    color = PaperSheet,
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.5.dp, PaperLine, RoundedCornerShape(20.dp)),
                ) {
                    Column(modifier = Modifier.padding(18.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text("${qz.difficulty.replaceFirstChar { it.uppercase() }} · ${currentQ.topicTag}", style = MaterialTheme.typography.bodySmall, color = AccentViolet)
                            Text("${step + 1} / ${qz.questions.size}", style = MaterialTheme.typography.bodySmall)
                        }
                        HorizontalDivider(color = PaperLine, modifier = Modifier.padding(vertical = 10.dp))
                        Text(currentQ.question, style = MaterialTheme.typography.titleLarge)
                        Spacer(Modifier.height(14.dp))

                        if (currentQ.type == "short") {
                            OutlinedTextField(
                                value = selectedAnswer,
                                onValueChange = { selectedAnswer = it },
                                enabled = submittedCurrent == null,
                                placeholder = { Text("Write your short answer...") },
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier.fillMaxWidth(),
                            )
                        } else {
                            val opts = currentQ.options ?: listOf("True", "False")
                            opts.forEach { opt ->
                                val isChosen = selectedAnswer == opt
                                val isCorrectOpt = submittedCurrent != null && opt.equals(currentQ.correctAnswer, ignoreCase = true)
                                val isWrongChoice = submittedCurrent != null && isChosen && submittedCurrent?.isCorrect == false
                                val bg = when {
                                    isCorrectOpt -> AccentSageSoft
                                    isWrongChoice -> AccentRoseSoft
                                    isChosen -> AccentVioletSoft
                                    else -> PaperSheet
                                }
                                val border = when {
                                    isCorrectOpt -> AccentSage
                                    isWrongChoice -> AccentRose
                                    isChosen -> AccentViolet
                                    else -> PaperLine
                                }
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = bg,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(vertical = 4.dp)
                                        .border(1.3.dp, border, RoundedCornerShape(12.dp))
                                        .clickable(enabled = submittedCurrent == null) { selectedAnswer = opt },
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 14.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                    ) {
                                        Text(opt, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
                                        if (isCorrectOpt) Icon(Icons.Default.CheckCircle, contentDescription = null, tint = AccentSage)
                                        if (isWrongChoice) Icon(Icons.Default.Cancel, contentDescription = null, tint = AccentRose)
                                    }
                                }
                            }
                        }

                        submittedCurrent?.let { att ->
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = if (att.isCorrect) AccentSageSoft else AccentRoseSoft,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(top = 12.dp),
                            ) {
                                Column(modifier = Modifier.padding(12.dp)) {
                                    Text(
                                        if (att.isCorrect) "Correct! Well done." else "Expected: ${currentQ.correctAnswer}",
                                        fontWeight = FontWeight.SemiBold,
                                        style = MaterialTheme.typography.bodyMedium,
                                    )
                                    Text(currentQ.explanation, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 4.dp))
                                }
                            }
                        }

                        Spacer(Modifier.height(16.dp))
                        if (submittedCurrent == null) {
                            Button(
                                onClick = {
                                    val correct = evaluate(currentQ.correctAnswer, selectedAnswer, currentQ.type)
                                    val att = QuizResultAttempt(currentQ.id, selectedAnswer.trim(), correct)
                                    submittedCurrent = att
                                    attempts.add(att)
                                },
                                enabled = selectedAnswer.isNotBlank(),
                                colors = ButtonDefaults.buttonColors(containerColor = AccentViolet),
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Text("Submit answer")
                            }
                        } else {
                            Button(
                                onClick = {
                                    if (step >= qz.questions.lastIndex) {
                                        val score = attempts.count { it.isCorrect }
                                        val weak = attempts.filter { !it.isCorrect }
                                            .mapNotNull { a -> qz.questions.firstOrNull { it.id == a.questionId }?.topicTag }
                                            .distinct()
                                        onSaveCompletedQuiz(qz.copy(attempts = attempts.toList(), score = score, weakTopics = weak, completedAt = System.currentTimeMillis()))
                                        finished = true
                                    } else {
                                        step += 1
                                        selectedAnswer = ""
                                        submittedCurrent = null
                                    }
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = AccentViolet),
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Text(if (step >= qz.questions.lastIndex) "See my score" else "Next question")
                            }
                        }
                    }
                }
            } else if (finished) {
                val score = attempts.count { it.isCorrect }
                val weakTopics = attempts.filter { !it.isCorrect }
                    .mapNotNull { a -> qz.questions.firstOrNull { it.id == a.questionId }?.topicTag }
                    .distinct()

                Surface(
                    shape = RoundedCornerShape(20.dp),
                    color = PaperSheet,
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.5.dp, PaperLine, RoundedCornerShape(20.dp)),
                ) {
                    Column(
                        modifier = Modifier.padding(22.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Text("Worksheet Complete", style = MaterialTheme.typography.bodySmall, color = AccentViolet)
                        Text("$score / ${qz.questions.size}", style = MaterialTheme.typography.displayLarge)
                        Text(
                            if (score == qz.questions.size) "Every concept clicked cleanly!" else "Review missed ideas on the whiteboard to lock them in.",
                            style = MaterialTheme.typography.bodyMedium,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.padding(top = 6.dp),
                        )

                        if (weakTopics.isNotEmpty()) {
                            Surface(
                                shape = RoundedCornerShape(14.dp),
                                color = PaperNote,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(top = 16.dp),
                            ) {
                                Column(modifier = Modifier.padding(14.dp)) {
                                    Text("Topics to revisit", style = MaterialTheme.typography.titleMedium)
                                    weakTopics.forEach { wt ->
                                        Row(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .padding(top = 8.dp),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically,
                                        ) {
                                            Text(wt, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
                                            TextButton(onClick = { onLearnWeakTopic("${qz.topic}: $wt") }) {
                                                Icon(Icons.Default.Draw, contentDescription = null, modifier = Modifier.size(16.dp))
                                                Spacer(Modifier.width(4.dp))
                                                Text("Draw it")
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        Spacer(Modifier.height(16.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            OutlinedButton(onClick = {
                                step = 0
                                attempts.clear()
                                selectedAnswer = ""
                                submittedCurrent = null
                                finished = false
                            }) {
                                Text("Try again")
                            }
                            Button(
                                onClick = { onLearnWeakTopic(qz.topic) },
                                colors = ButtonDefaults.buttonColors(containerColor = AccentViolet),
                            ) {
                                Text("Review lesson")
                            }
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(24.dp))
    }
}
