package com.husshuss.whiteboard.data

import com.husshuss.whiteboard.data.model.DrawElement
import com.husshuss.whiteboard.data.model.Flashcard
import com.husshuss.whiteboard.data.model.FlashcardDeck
import com.husshuss.whiteboard.data.model.KeyTerm
import com.husshuss.whiteboard.data.model.Lesson
import com.husshuss.whiteboard.data.model.LessonScene
import com.husshuss.whiteboard.data.model.QuizQuestion
import com.husshuss.whiteboard.data.model.SavedQuiz

object OfflineLessons {
    val starterLessons: List<Lesson> = listOf(
        Lesson(
            id = "builtin-bst",
            title = "Binary Search Trees",
            topic = "Binary Search Trees",
            summary = "See how Binary Search Trees keep numbers organized so searching cuts the work in half at every step.",
            objectives = listOf(
                "Understand root, left child, and right child ordering.",
                "Insert new numbers in the exact right branch.",
                "Search without checking every single item.",
            ),
            keyTerms = listOf(
                KeyTerm("Root Node", "The single top node where every search begins."),
                KeyTerm("Left Subtree", "Values smaller than the parent node."),
                KeyTerm("Right Subtree", "Values larger than the parent node."),
                KeyTerm("Leaf Node", "A node at the bottom with no children."),
            ),
            source = "offline-guide",
            createdAt = 1735450000000L,
            scenes = listOf(
                LessonScene(
                    id = "bst-1",
                    title = "The Golden Rule",
                    subtitle = "One rule organizes the whole tree",
                    narration = "Welcome! Today we are drawing a Binary Search Tree. Start with one starting value called the root, here it is fifty. Smaller numbers walk to the left, and larger numbers walk to the right.",
                    explanationNotes = "Every node stores one value and can have up to two children. Smaller goes left, larger goes right.",
                    highlightTip = "Left is Less, Right is Larger.",
                    example = "Like a sorted dictionary: flip left for earlier words, right for later words.",
                    durationSec = 18,
                    elements = listOf(
                        DrawElement("heading", 500f, 68f, label = "Binary Search Tree: The Golden Rule", color = "pencil", size = "lg", stepOrder = 1),
                        DrawElement("underline", 270f, 92f, x2 = 730f, y2 = 92f, color = "violet", stepOrder = 2),
                        DrawElement("circle", 500f, 200f, r = 46f, label = "50", color = "violet", fill = true, stepOrder = 3),
                        DrawElement("text", 500f, 138f, label = "Root Node (start here)", color = "violet", size = "sm", stepOrder = 4),
                        DrawElement("arrow", 462f, 230f, x2 = 310f, y2 = 345f, color = "blue", stepOrder = 5),
                        DrawElement("arrow", 538f, 230f, x2 = 690f, y2 = 345f, color = "peach", stepOrder = 6),
                        DrawElement("rect", 270f, 390f, w = 240f, h = 76f, label = "Smaller goes Left (< 50)", color = "blue", fill = true, stepOrder = 7),
                        DrawElement("rect", 730f, 390f, w = 240f, h = 76f, label = "Larger goes Right (> 50)", color = "peach", fill = true, stepOrder = 8),
                        DrawElement("highlight", 500f, 495f, w = 510f, h = 44f, label = "Left is Less · Right is Larger", color = "amber", stepOrder = 9),
                    ),
                ),
                LessonScene(
                    id = "bst-2",
                    title = "Building the Tree",
                    subtitle = "Placing 30, 70, 20, and 40",
                    narration = "Thirty is smaller than fifty, so it goes left. Seventy is larger, so it goes right. Twenty goes left of thirty, and forty settles neatly to the right of thirty.",
                    explanationNotes = "To insert a value, compare starting from the root until you reach an empty spot.",
                    durationSec = 20,
                    elements = listOf(
                        DrawElement("heading", 500f, 68f, label = "Placing Numbers Step by Step", color = "pencil", size = "lg", stepOrder = 1),
                        DrawElement("underline", 300f, 92f, x2 = 700f, y2 = 92f, color = "blue", stepOrder = 2),
                        DrawElement("circle", 500f, 170f, r = 40f, label = "50", color = "violet", fill = true, stepOrder = 3),
                        DrawElement("line", 468f, 196f, x2 = 332f, y2 = 274f, color = "pencil", stepOrder = 4),
                        DrawElement("circle", 300f, 298f, r = 38f, label = "30", color = "blue", fill = true, stepOrder = 5),
                        DrawElement("line", 532f, 196f, x2 = 668f, y2 = 274f, color = "pencil", stepOrder = 6),
                        DrawElement("circle", 700f, 298f, r = 38f, label = "70", color = "peach", fill = true, stepOrder = 7),
                        DrawElement("line", 274f, 326f, x2 = 210f, y2 = 402f, color = "blue", stepOrder = 8),
                        DrawElement("circle", 190f, 432f, r = 36f, label = "20", color = "sage", fill = true, stepOrder = 9),
                        DrawElement("line", 326f, 326f, x2 = 390f, y2 = 402f, color = "blue", stepOrder = 10),
                        DrawElement("circle", 410f, 432f, r = 36f, label = "40", color = "sage", fill = true, stepOrder = 11),
                        DrawElement("text", 700f, 398f, label = "70 is a leaf node", color = "pencil", size = "sm", stepOrder = 12),
                    ),
                ),
                LessonScene(
                    id = "bst-3",
                    title = "Summary Checklist",
                    subtitle = "Core notebook takeaways",
                    narration = "Remember three simple ideas: left is smaller, right is larger, and balanced trees keep searching super fast.",
                    explanationNotes = "Try inserting 40, 20, 60, 10, and 30 by hand on the whiteboard drawing layer!",
                    durationSec = 16,
                    elements = listOf(
                        DrawElement("heading", 500f, 74f, label = "Quick Notebook Summary", color = "pencil", size = "lg", stepOrder = 1),
                        DrawElement("underline", 340f, 96f, x2 = 660f, y2 = 96f, color = "amber", stepOrder = 2),
                        DrawElement("icon", 170f, 235f, icon = "bulb", color = "amber", size = "lg", stepOrder = 3),
                        DrawElement("check", 260f, 195f, label = "Left child is smaller than parent.", color = "sage", stepOrder = 4),
                        DrawElement("check", 260f, 265f, label = "Right child is larger than parent.", color = "sage", stepOrder = 5),
                        DrawElement("check", 260f, 335f, label = "Balanced lookup runs in O(log n).", color = "sage", stepOrder = 6),
                        DrawElement("highlight", 500f, 465f, w = 540f, h = 48f, label = "Tip: Keep trees balanced for fast search!", color = "violet", stepOrder = 7),
                    ),
                ),
            ),
        ),
        Lesson(
            id = "builtin-photosynthesis",
            title = "Photosynthesis",
            topic = "Photosynthesis",
            summary = "Discover how green leaves quietly turn sunlight, water, and carbon dioxide into glucose food and fresh oxygen.",
            objectives = listOf(
                "Identify the three inputs plants absorb.",
                "Read the simple chemical equation.",
            ),
            keyTerms = listOf(
                KeyTerm("Chlorophyll", "Green pigment capturing sunlight energy."),
                KeyTerm("Stomata", "Tiny leaf pores for gas exchange."),
            ),
            source = "offline-guide",
            createdAt = 1735440000000L,
            scenes = listOf(
                LessonScene(
                    id = "photo-1",
                    title = "The Leaf Kitchen",
                    subtitle = "Inputs flowing into a leaf",
                    narration = "A green leaf gathers sunlight from above, water rising from the roots, and carbon dioxide drifting in from the air.",
                    explanationNotes = "Inputs: Sunlight, Water (H2O), and Carbon Dioxide (CO2).",
                    durationSec = 18,
                    elements = listOf(
                        DrawElement("heading", 500f, 68f, label = "Photosynthesis: The Leaf Kitchen", color = "pencil", size = "lg", stepOrder = 1),
                        DrawElement("underline", 280f, 92f, x2 = 720f, y2 = 92f, color = "sage", stepOrder = 2),
                        DrawElement("icon", 205f, 185f, icon = "sun", color = "amber", size = "lg", stepOrder = 3),
                        DrawElement("text", 205f, 245f, label = "Sunlight", color = "amber", size = "sm", stepOrder = 4),
                        DrawElement("icon", 205f, 365f, icon = "drop", color = "blue", size = "lg", stepOrder = 5),
                        DrawElement("text", 205f, 425f, label = "Water (H₂O)", color = "blue", size = "sm", stepOrder = 6),
                        DrawElement("arrow", 265f, 195f, x2 = 420f, y2 = 265f, color = "amber", stepOrder = 7),
                        DrawElement("arrow", 265f, 355f, x2 = 420f, y2 = 310f, color = "blue", stepOrder = 8),
                        DrawElement("ellipse", 510f, 292f, w = 200f, h = 118f, label = "Green Leaf", color = "sage", fill = true, stepOrder = 9),
                        DrawElement("arrow", 745f, 292f, x2 = 620f, y2 = 292f, color = "violet", stepOrder = 10),
                        DrawElement("rect", 830f, 292f, w = 155f, h = 68f, label = "CO₂ from Air", color = "violet", fill = true, stepOrder = 11),
                        DrawElement("formula", 500f, 488f, label = "6CO₂ + 6H₂O + Light → C₆H₁₂O₆ + 6O₂", color = "pencil", size = "lg", stepOrder = 12),
                    ),
                ),
            ),
        ),
        Lesson(
            id = "builtin-ohms-law",
            title = "Ohm's Law & Electricity",
            topic = "Ohm's Law",
            summary = "Picture voltage, current, and resistance like water flowing through a pipe.",
            objectives = listOf("Relate V, I, and R intuitively.", "Solve V = I × R examples."),
            keyTerms = listOf(
                KeyTerm("Voltage (V)", "Electrical push measured in Volts."),
                KeyTerm("Current (I)", "Electrical flow measured in Amps."),
                KeyTerm("Resistance (R)", "Opposition to flow measured in Ohms."),
            ),
            source = "offline-guide",
            createdAt = 1735430000000L,
            scenes = listOf(
                LessonScene(
                    id = "ohm-1",
                    title = "Voltage, Current, Resistance",
                    subtitle = "V equals I times R",
                    narration = "Voltage pushes charges forward, current is the steady flow through the wire, and resistance slows that flow down.",
                    explanationNotes = "More voltage gives more current; more resistance gives less current.",
                    durationSec = 18,
                    elements = listOf(
                        DrawElement("heading", 500f, 68f, label = "Understanding Ohm's Law", color = "pencil", size = "lg", stepOrder = 1),
                        DrawElement("underline", 330f, 92f, x2 = 670f, y2 = 92f, color = "blue", stepOrder = 2),
                        DrawElement("rect", 200f, 265f, w = 220f, h = 116f, label = "Voltage (V)\nThe push", color = "amber", fill = true, stepOrder = 3),
                        DrawElement("arrow", 318f, 265f, x2 = 382f, y2 = 265f, color = "pencil", stepOrder = 4),
                        DrawElement("rect", 500f, 265f, w = 220f, h = 116f, label = "Current (I)\nThe flow", color = "blue", fill = true, stepOrder = 5),
                        DrawElement("arrow", 618f, 265f, x2 = 682f, y2 = 265f, color = "pencil", stepOrder = 6),
                        DrawElement("rect", 800f, 265f, w = 220f, h = 116f, label = "Resistance (R)\nThe squeeze", color = "peach", fill = true, stepOrder = 7),
                        DrawElement("formula", 500f, 452f, label = "V  =  I  ×  R", color = "violet", size = "lg", stepOrder = 8),
                    ),
                ),
            ),
        ),
    )

    val starterDeck = FlashcardDeck(
        id = "deck-builtin-bst",
        title = "Binary Search Trees Starter Deck",
        topic = "Binary Search Trees",
        source = "offline-guide",
        createdAt = 1735450000000L,
        cards = listOf(
            Flashcard("sc-1", "Where do smaller numbers go in a BST?", "To the left subtree of the parent node.", "BST Rule", "Larger numbers always go right."),
            Flashcard("sc-2", "What is the root node?", "The very top node where every search begins.", "Root Node", "Think of it as the front door of the tree."),
            Flashcard("sc-3", "What is a leaf node?", "A node with no left or right children.", "Leaf Node", "It sits at the outer bottom edge."),
            Flashcard("sc-4", "Why is balanced BST search fast?", "Each comparison cuts remaining nodes in half.", "Search Speed", "Average lookup runs in O(log n)."),
        ),
    )

    val starterQuiz = SavedQuiz(
        id = "quiz-builtin-bst",
        title = "Binary Search Trees Practice Sheet",
        topic = "Binary Search Trees",
        difficulty = "easy",
        source = "offline-guide",
        createdAt = 1735450000000L,
        questions = listOf(
            QuizQuestion("sq-1", "mcq", "If the root is 50, where does 32 go?", listOf("Left side", "Right side", "Replaces 50", "Anywhere"), "Left side", "32 is smaller than 50, so it steps left.", "BST Ordering Rule"),
            QuizQuestion("sq-2", "truefalse", "A node with no children is called a leaf node.", listOf("True", "False"), "True", "Leaf nodes sit at the end of branches with zero children.", "Tree Terminology"),
            QuizQuestion("sq-3", "mcq", "What is the search speed of a balanced BST?", listOf("O(1)", "O(log n)", "O(n²)", "O(n!)"), "O(log n)", "Each step skips half the remaining tree.", "Search Efficiency"),
            QuizQuestion("sq-4", "short", "Which node do you check first when searching a BST?", null, "Root node", "Every lookup starts from the top root node.", "Tree Traversal"),
        ),
    )
}
