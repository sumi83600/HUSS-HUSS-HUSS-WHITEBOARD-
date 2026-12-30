package com.husshuss.whiteboard.ui.screens

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.ChevronLeft
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Shuffle
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.husshuss.whiteboard.data.model.FlashcardDeck
import com.husshuss.whiteboard.ui.theme.AccentAmberSoft
import com.husshuss.whiteboard.ui.theme.AccentPeach
import com.husshuss.whiteboard.ui.theme.AccentSage
import com.husshuss.whiteboard.ui.theme.AccentViolet
import com.husshuss.whiteboard.ui.theme.InkMuted
import com.husshuss.whiteboard.ui.theme.PaperLine
import com.husshuss.whiteboard.ui.theme.PaperNote
import com.husshuss.whiteboard.ui.theme.PaperSheet

@Composable
fun FlashcardsScreen(
    decks: List<FlashcardDeck>,
    activeDeck: FlashcardDeck?,
    isGenerating: Boolean,
    error: String?,
    onSelectDeck: (FlashcardDeck) -> Unit,
    onGenerateDeck: (String) -> Unit,
    onUpdateDeck: (FlashcardDeck) -> Unit,
) {
    var topic by remember { mutableStateOf("") }
    var cardIndex by remember(activeDeck?.id) { mutableIntStateOf(0) }
    var flipped by remember(activeDeck?.id, cardIndex) { mutableStateOf(false) }
    var reviseOnly by remember { mutableStateOf(false) }
    var shuffledIds by remember(activeDeck?.id) { mutableStateOf<List<String>?>(null) }

    val deck = activeDeck ?: decks.firstOrNull()
    val visibleCards = remember(deck, shuffledIds, reviseOnly) {
        if (deck == null) emptyList()
        else {
            val base = shuffledIds?.let { ids -> ids.mapNotNull { id -> deck.cards.firstOrNull { it.id == id } } }
                ?: deck.cards
            if (reviseOnly) base.filter { it.status == "revise" } else base
        }
    }

    val safeIndex = if (visibleCards.isEmpty()) 0 else cardIndex.coerceIn(0, visibleCards.lastIndex)
    val current = visibleCards.getOrNull(safeIndex)

    val rotation by animateFloatAsState(
        targetValue = if (flipped) 180f else 0f,
        animationSpec = tween(durationMillis = 420),
        label = "cardFlip",
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
    ) {
        Text("Paper Flashcards", style = MaterialTheme.typography.displayLarge)
        Text("Tap any card to flip between question and answer.", style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 2.dp))

        Spacer(Modifier.height(14.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            OutlinedTextField(
                value = topic,
                onValueChange = { topic = it },
                placeholder = { Text("Topic for a new deck...") },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.weight(1f),
            )
            Button(
                onClick = {
                    if (topic.isNotBlank()) {
                        onGenerateDeck(topic.trim())
                        topic = ""
                        shuffledIds = null
                        reviseOnly = false
                        cardIndex = 0
                    }
                },
                enabled = !isGenerating && topic.isNotBlank(),
                colors = ButtonDefaults.buttonColors(containerColor = AccentViolet),
                modifier = Modifier.height(52.dp),
            ) {
                if (isGenerating) CircularProgressIndicator(color = PaperSheet, strokeWidth = 2.dp, modifier = Modifier.size(18.dp))
                else Icon(Icons.Default.Add, contentDescription = "Create deck")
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

        if (decks.size > 1) {
            Row(
                modifier = Modifier
                    .horizontalScroll(rememberScrollState())
                    .padding(vertical = 10.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                decks.forEach { d ->
                    FilterChip(
                        selected = deck?.id == d.id,
                        onClick = {
                            onSelectDeck(d)
                            shuffledIds = null
                            cardIndex = 0
                            flipped = false
                        },
                        label = { Text(d.title) },
                    )
                }
            }
        }

        deck?.let { d ->
            val knownCount = d.cards.count { it.status == "known" }
            val reviseCount = d.cards.count { it.status == "revise" }

            Spacer(Modifier.height(10.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column {
                    Text(d.title, style = MaterialTheme.typography.headlineMedium)
                    Text("$knownCount known · $reviseCount to revise", style = MaterialTheme.typography.bodySmall)
                }
                OutlinedButton(onClick = {
                    shuffledIds = d.cards.map { it.id }.shuffled()
                    cardIndex = 0
                    flipped = false
                }) {
                    Icon(Icons.Default.Shuffle, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Shuffle")
                }
            }

            Row(
                modifier = Modifier.padding(vertical = 8.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                FilterChip(selected = !reviseOnly, onClick = { reviseOnly = false; cardIndex = 0 }, label = { Text("All (${d.cards.size})") })
                FilterChip(selected = reviseOnly, onClick = { reviseOnly = true; cardIndex = 0 }, label = { Text("Revise ($reviseCount)") })
            }

            if (current != null) {
                Surface(
                    shape = RoundedCornerShape(22.dp),
                    color = if (rotation <= 90f) PaperSheet else PaperNote,
                    shadowElevation = 3.dp,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(270.dp)
                        .graphicsLayer {
                            rotationY = rotation
                            cameraDistance = 12f * density
                        }
                        .border(1.5.dp, PaperLine, RoundedCornerShape(22.dp))
                        .clickable { flipped = !flipped },
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(22.dp)
                            .graphicsLayer {
                                if (rotation > 90f) rotationY = 180f
                            },
                    ) {
                        Text(
                            text = if (rotation <= 90f) current.concept else "Answer · ${current.concept}",
                            style = MaterialTheme.typography.bodySmall,
                            color = AccentViolet,
                            modifier = Modifier.align(Alignment.TopStart),
                        )
                        Text(
                            text = "${safeIndex + 1} / ${visibleCards.size}",
                            style = MaterialTheme.typography.bodySmall,
                            modifier = Modifier.align(Alignment.TopEnd),
                        )
                        Column(
                            modifier = Modifier.align(Alignment.Center),
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            Text(
                                text = if (rotation <= 90f) current.front else current.back,
                                style = if (rotation <= 90f) MaterialTheme.typography.headlineLarge else MaterialTheme.typography.titleLarge,
                                textAlign = TextAlign.Center,
                            )
                            if (rotation > 90f && current.explanation.isNotBlank()) {
                                Spacer(Modifier.height(10.dp))
                                Text(
                                    text = current.explanation,
                                    style = MaterialTheme.typography.bodyMedium,
                                    textAlign = TextAlign.Center,
                                )
                            }
                        }
                        Text(
                            text = if (rotation <= 90f) "Tap to reveal answer" else "Tap to flip back",
                            style = MaterialTheme.typography.bodySmall,
                            color = InkMuted,
                            modifier = Modifier.align(Alignment.BottomCenter),
                        )
                    }
                }

                Spacer(Modifier.height(14.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    OutlinedButton(
                        onClick = {
                            val updated = d.copy(cards = d.cards.map { if (it.id == current.id) it.copy(status = "revise") else it })
                            onUpdateDeck(updated)
                            flipped = false
                            if (safeIndex < visibleCards.lastIndex) cardIndex += 1
                        },
                        modifier = Modifier.weight(1f),
                    ) {
                        Text("Need to revise", color = AccentPeach)
                    }
                    Button(
                        onClick = {
                            val updated = d.copy(cards = d.cards.map { if (it.id == current.id) it.copy(status = "known") else it })
                            onUpdateDeck(updated)
                            flipped = false
                            if (safeIndex < visibleCards.lastIndex) cardIndex += 1
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = AccentSage),
                        modifier = Modifier.weight(1f),
                    ) {
                        Icon(Icons.Default.Check, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("I know this")
                    }
                }

                Spacer(Modifier.height(10.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    OutlinedButton(
                        enabled = safeIndex > 0,
                        onClick = { cardIndex -= 1; flipped = false },
                    ) {
                        Icon(Icons.Default.ChevronLeft, contentDescription = null)
                        Text("Prev")
                    }
                    OutlinedButton(
                        enabled = safeIndex < visibleCards.lastIndex,
                        onClick = { cardIndex += 1; flipped = false },
                    ) {
                        Text("Next")
                        Icon(Icons.Default.ChevronRight, contentDescription = null)
                    }
                }
            } else {
                Surface(
                    shape = RoundedCornerShape(18.dp),
                    color = PaperSheet,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 8.dp),
                ) {
                    Text(
                        "All caught up! Switch back to All cards anytime.",
                        style = MaterialTheme.typography.bodyMedium,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.padding(24.dp),
                    )
                }
            }
        }
        Spacer(Modifier.height(24.dp))
    }
}
