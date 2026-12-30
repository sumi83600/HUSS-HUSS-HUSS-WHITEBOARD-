package com.husshuss.whiteboard.ui.components

import android.graphics.Paint
import android.graphics.Typeface
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.rememberTransformableState
import androidx.compose.foundation.gestures.transformable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Brush
import androidx.compose.material.icons.filled.CenterFocusWeak
import androidx.compose.material.icons.filled.DeleteSweep
import androidx.compose.material.icons.filled.Undo
import androidx.compose.material.icons.filled.ZoomIn
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.PathMeasure
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.husshuss.whiteboard.data.model.DrawElement
import com.husshuss.whiteboard.data.model.LessonScene
import com.husshuss.whiteboard.ui.theme.AccentBlue
import com.husshuss.whiteboard.ui.theme.AccentPeach
import com.husshuss.whiteboard.ui.theme.AccentSage
import com.husshuss.whiteboard.ui.theme.AccentViolet
import com.husshuss.whiteboard.ui.theme.InkMuted
import com.husshuss.whiteboard.ui.theme.InkPrimary
import com.husshuss.whiteboard.ui.theme.PaperCream
import com.husshuss.whiteboard.ui.theme.PaperLine
import com.husshuss.whiteboard.ui.theme.PaperSheet
import com.husshuss.whiteboard.ui.theme.inkPaletteFor
import kotlin.math.PI
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.sin

private const val LOGICAL_W = 1000f
private const val LOGICAL_H = 580f

data class FreehandStroke(
    val points: List<Offset>,
    val color: Color,
    val width: Float = 5f,
)

private val DRAW_COLORS = listOf(
    Color(0xFF3C3630),
    AccentViolet,
    AccentBlue,
    AccentPeach,
    AccentSage,
)

@Composable
fun WhiteboardCanvas(
    scene: LessonScene,
    progress: Float,
    isDrawingActive: Boolean,
    modifier: Modifier = Modifier,
) {
    var scale by remember(scene.id) { mutableFloatStateOf(1f) }
    var offset by remember(scene.id) { mutableStateOf(Offset.Zero) }
    var drawMode by remember { mutableStateOf(false) }
    var activeColor by remember { mutableStateOf(DRAW_COLORS[1]) }

    val userStrokes = remember(scene.id) { mutableStateListOf<FreehandStroke>() }
    var currentStrokePoints by remember { mutableStateOf<List<Offset>>(emptyList()) }

    val transformState = rememberTransformableState { zoomChange, panChange, _ ->
        val nextScale = (scale * zoomChange).coerceIn(1f, 3.2f)
        scale = nextScale
        offset = if (nextScale <= 1.01f) {
            Offset.Zero
        } else {
            Offset(
                x = (offset.x + panChange.x).coerceIn(-600f, 600f),
                y = (offset.y + panChange.y).coerceIn(-380f, 380f),
            )
        }
    }

    val sortedElements = remember(scene) {
        scene.elements.sortedBy { it.stepOrder }
    }

    Column(modifier = modifier.fillMaxWidth()) {
        // Touch-enabled sketchbook stage
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .aspectRatio(LOGICAL_W / LOGICAL_H)
                .clip(RoundedCornerShape(18.dp))
                .background(Color(0xFFFFFDF8))
                .border(1.5.dp, Color(0xFFD8CDBA), RoundedCornerShape(18.dp))
                .then(
                    if (!drawMode) {
                        Modifier.transformable(state = transformState)
                    } else {
                        Modifier.pointerInput(activeColor) {
                            detectDragGestures(
                                onDragStart = { start ->
                                    currentStrokePoints = listOf(start)
                                },
                                onDrag = { change, _ ->
                                    change.consume()
                                    currentStrokePoints = currentStrokePoints + change.position
                                },
                                onDragEnd = {
                                    if (currentStrokePoints.size > 1) {
                                        userStrokes.add(FreehandStroke(currentStrokePoints, activeColor))
                                    }
                                    currentStrokePoints = emptyList()
                                },
                                onDragCancel = {
                                    currentStrokePoints = emptyList()
                                },
                            )
                        }
                    },
                ),
        ) {
            Canvas(
                modifier = Modifier
                    .fillMaxSize()
                    .graphicsLayer {
                        scaleX = scale
                        scaleY = scale
                        translationX = offset.x
                        translationY = offset.y
                    },
            ) {
                val sx = size.width / LOGICAL_W
                val sy = size.height / LOGICAL_H

                // Subtle sketchbook dot grid
                val dotColor = Color(0x28827868)
                var gx = 28f * sx
                while (gx < size.width) {
                    var gy = 28f * sy
                    while (gy < size.height) {
                        drawCircle(dotColor, radius = 1.6f, center = Offset(gx, gy))
                        gy += 28f * sy
                    }
                    gx += 28f * sx
                }

                // Bottom margin guide
                drawLine(
                    color = Color(0xFFE5DCCB),
                    start = Offset(44f * sx, (LOGICAL_H - 28f) * sy),
                    end = Offset((LOGICAL_W - 44f) * sx, (LOGICAL_H - 28f) * sy),
                    strokeWidth = 1.5f,
                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(8f, 10f)),
                )

                val total = sortedElements.size.coerceAtLeast(1)
                val drawTimeline = (progress / 0.88f).coerceIn(0f, 1f)
                val scaled = drawTimeline * total
                var activeTip: Offset? = null

                sortedElements.forEachIndexed { idx, el ->
                    val localP = (scaled - idx).coerceIn(0f, 1f)
                    if (localP <= 0f) return@forEachIndexed
                    val tip = drawElement(el, localP, sx, sy)
                    if (isDrawingActive && idx == floor(scaled).toInt().coerceAtMost(total - 1) && drawTimeline < 0.995f) {
                        activeTip = tip
                    }
                }

                // Draw charming moving wooden pencil sprite
                activeTip?.let { tip ->
                    withTransform({
                        translate(left = tip.x, top = tip.y)
                        rotate(degrees = -34f, pivot = Offset.Zero)
                    }) {
                        val cone = Path().apply {
                            moveTo(0f, 0f)
                            lineTo(10f * sx, -20f * sy)
                            lineTo(20f * sx, -20f * sy)
                            close()
                        }
                        drawPath(cone, color = Color(0xFFEBD1B2))
                        drawPath(cone, color = Color(0xFF3C3630), style = Stroke(width = 1.8f))
                        drawRect(
                            color = Color(0xFF9A89BE),
                            topLeft = Offset(10f * sx, -60f * sy),
                            size = Size(12f * sx, 40f * sy),
                        )
                        drawRect(
                            color = Color(0xFFE8B8B8),
                            topLeft = Offset(10f * sx, -70f * sy),
                            size = Size(12f * sx, 10f * sy),
                        )
                    }
                }
            }

            // Student freehand annotation layer
            Canvas(modifier = Modifier.fillMaxSize()) {
                userStrokes.forEach { stroke ->
                    drawFreehandPath(stroke.points, stroke.color, stroke.width)
                }
                if (currentStrokePoints.size > 1) {
                    drawFreehandPath(currentStrokePoints, activeColor, 5f)
                }
            }

            // Subtle corner subtitle
            if (scene.subtitle.isNotBlank()) {
                Text(
                    text = scene.subtitle,
                    color = InkMuted,
                    fontSize = 11.sp,
                    modifier = Modifier
                        .align(Alignment.BottomEnd)
                        .padding(horizontal = 12.dp, vertical = 6.dp),
                )
            }
        }

        // Compact mobile drawing & zoom toolbar right below board
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(top = 8.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Surface(
                    shape = RoundedCornerShape(10.dp),
                    color = if (drawMode) Color(0xFFEBE5F5) else PaperSheet,
                    modifier = Modifier
                        .border(1.dp, if (drawMode) AccentViolet else PaperLine, RoundedCornerShape(10.dp))
                        .clickable { drawMode = !drawMode },
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(5.dp),
                    ) {
                        Icon(
                            imageVector = if (drawMode) Icons.Default.Brush else Icons.Default.ZoomIn,
                            contentDescription = null,
                            tint = if (drawMode) AccentViolet else InkPrimary,
                            modifier = Modifier.size(16.dp),
                        )
                        Text(
                            text = if (drawMode) "Drawing" else "Zoom / Pan",
                            fontSize = 12.sp,
                            color = if (drawMode) AccentViolet else InkPrimary,
                        )
                    }
                }

                if (drawMode) {
                    DRAW_COLORS.forEach { swatch ->
                        Box(
                            modifier = Modifier
                                .size(22.dp)
                                .clip(CircleShape)
                                .background(swatch)
                                .border(
                                    width = if (activeColor == swatch) 2.5.dp else 1.dp,
                                    color = if (activeColor == swatch) InkPrimary else PaperLine,
                                    shape = CircleShape,
                                )
                                .clickable { activeColor = swatch },
                        )
                    }
                }
            }

            Row(verticalAlignment = Alignment.CenterVertically) {
                if (userStrokes.isNotEmpty()) {
                    IconButton(
                        onClick = { userStrokes.removeAt(userStrokes.lastIndex) },
                        modifier = Modifier.size(34.dp),
                    ) {
                        Icon(Icons.Default.Undo, contentDescription = "Undo drawing", tint = InkPrimary, modifier = Modifier.size(18.dp))
                    }
                    IconButton(
                        onClick = { userStrokes.clear() },
                        modifier = Modifier.size(34.dp),
                    ) {
                        Icon(Icons.Default.DeleteSweep, contentDescription = "Clear drawing", tint = AccentPeach, modifier = Modifier.size(18.dp))
                    }
                }
                if (scale > 1.05f || offset != Offset.Zero) {
                    IconButton(
                        onClick = {
                            scale = 1f
                            offset = Offset.Zero
                        },
                        modifier = Modifier.size(34.dp),
                    ) {
                        Icon(Icons.Default.CenterFocusWeak, contentDescription = "Reset zoom", tint = AccentBlue, modifier = Modifier.size(18.dp))
                    }
                }
            }
        }
    }
}

private fun DrawScope.drawFreehandPath(points: List<Offset>, color: Color, width: Float) {
    if (points.size < 2) return
    val path = Path().apply {
        moveTo(points.first().x, points.first().y)
        for (i in 1 until points.size) {
            lineTo(points[i].x, points[i].y)
        }
    }
    drawPath(
        path = path,
        color = color.copy(alpha = 0.88f),
        style = Stroke(width = width, cap = StrokeCap.Round, join = StrokeJoin.Round),
    )
}

private fun DrawScope.drawProgressivePath(
    path: Path,
    color: Color,
    strokeWidth: Float,
    progress: Float,
    dashed: Boolean = false,
): Offset {
    val measure = PathMeasure()
    measure.setPath(path, false)
    val len = measure.length
    if (len <= 0f) return Offset.Zero

    val segment = Path()
    val stop = len * progress.coerceIn(0f, 1f)
    measure.getSegment(0f, stop, segment, true)
    drawPath(
        path = segment,
        color = color,
        style = Stroke(
            width = strokeWidth,
            cap = StrokeCap.Round,
            join = StrokeJoin.Round,
            pathEffect = if (dashed) PathEffect.dashPathEffect(floatArrayOf(12f, 10f)) else null,
        ),
    )
    return measure.getPosition(stop)
}

private fun DrawScope.drawElement(
    el: DrawElement,
    p: Float,
    sx: Float,
    sy: Float,
): Offset {
    val pal = inkPaletteFor(el.color)
    val strokeW = (if (el.size == "lg") 3.6f else 2.8f) * ((sx + sy) / 2f).coerceAtLeast(0.6f)
    val x = el.x * sx
    val y = el.y * sy
    var tip = Offset(x, y)

    val fillAlpha = if (el.kind == "highlight") (p * 0.8f).coerceAtMost(0.75f) else ((p - 0.3f) / 0.7f).coerceIn(0f, 0.88f)
    val textAlpha = if (el.kind == "heading" || el.kind == "text" || el.kind == "formula") (p * 1.4f).coerceIn(0f, 1f) else ((p - 0.25f) / 0.6f).coerceIn(0f, 1f)

    when (el.kind) {
        "rect" -> {
            val w = (el.w ?: 160f) * sx
            val h = (el.h ?: 70f) * sy
            if (el.fill) {
                drawRoundRect(
                    color = pal.fill.copy(alpha = fillAlpha),
                    topLeft = Offset(x - w / 2, y - h / 2),
                    size = Size(w, h),
                    cornerRadius = androidx.compose.ui.geometry.CornerRadius(10f * sx, 10f * sy),
                )
            }
            val path = Path().apply {
                moveTo(x - w / 2, y - h / 2 + 2f)
                lineTo(x + w / 2, y - h / 2 - 1f)
                lineTo(x + w / 2 - 1f, y + h / 2 + 1f)
                lineTo(x - w / 2 + 2f, y + h / 2 - 1f)
                close()
            }
            tip = drawProgressivePath(path, pal.stroke, strokeW, p, el.dashed)
        }

        "highlight" -> {
            val w = (el.w ?: 320f) * sx
            val h = (el.h ?: 42f) * sy
            drawRoundRect(
                color = pal.fill.copy(alpha = fillAlpha),
                topLeft = Offset(x - w / 2, y - h / 2),
                size = Size(w * p, h),
                cornerRadius = androidx.compose.ui.geometry.CornerRadius(10f * sx, 10f * sy),
            )
            tip = Offset(x - w / 2 + w * p, y)
        }

        "circle" -> {
            val r = (el.r ?: 42f) * ((sx + sy) / 2f)
            if (el.fill) drawCircle(pal.fill.copy(alpha = fillAlpha), r, Offset(x, y))
            val path = Path().apply {
                addOval(Rect(x - r, y - r, x + r, y + r))
            }
            tip = drawProgressivePath(path, pal.stroke, strokeW, p, el.dashed)
        }

        "ellipse" -> {
            val w = (el.w ?: 180f) * sx
            val h = (el.h ?: 100f) * sy
            if (el.fill) drawOval(pal.fill.copy(alpha = fillAlpha), Offset(x - w / 2, y - h / 2), Size(w, h))
            val path = Path().apply {
                addOval(Rect(x - w / 2, y - h / 2, x + w / 2, y + h / 2))
            }
            tip = drawProgressivePath(path, pal.stroke, strokeW, p, el.dashed)
        }

        "diamond" -> {
            val r = (el.r ?: 46f) * ((sx + sy) / 2f)
            val path = Path().apply {
                moveTo(x, y - r)
                lineTo(x + r * 1.15f, y)
                lineTo(x, y + r)
                lineTo(x - r * 1.15f, y)
                close()
            }
            if (el.fill) drawPath(path, pal.fill.copy(alpha = fillAlpha))
            tip = drawProgressivePath(path, pal.stroke, strokeW, p, el.dashed)
        }

        "line", "underline" -> {
            val x2 = (el.x2 ?: (el.x + (el.w ?: 160f))) * sx
            val y2 = (el.y2 ?: el.y) * sy
            val path = Path().apply {
                moveTo(x, y)
                quadraticTo((x + x2) / 2f, (y + y2) / 2f + if (el.kind == "underline") 3f * sy else 0f, x2, y2)
            }
            tip = drawProgressivePath(
                path,
                pal.stroke,
                if (el.kind == "underline") strokeW * 1.35f else strokeW,
                p,
                el.dashed,
            )
        }

        "arrow" -> {
            val x2 = (el.x2 ?: (el.x + 120f)) * sx
            val y2 = (el.y2 ?: el.y) * sy
            val shaft = Path().apply {
                moveTo(x, y)
                lineTo(x2, y2)
            }
            tip = drawProgressivePath(shaft, pal.stroke, strokeW, p, el.dashed)
            if (p > 0.7f) {
                val angle = atan2((y2 - y).toDouble(), (x2 - x).toDouble())
                val hl = 15f * ((sx + sy) / 2f)
                val head = Path().apply {
                    moveTo(x2 - hl * cos(angle - PI / 6).toFloat(), y2 - hl * sin(angle - PI / 6).toFloat())
                    lineTo(x2, y2)
                    lineTo(x2 - hl * cos(angle + PI / 6).toFloat(), y2 - hl * sin(angle + PI / 6).toFloat())
                }
                drawPath(head, pal.stroke, style = Stroke(strokeW, cap = StrokeCap.Round, join = StrokeJoin.Round))
            }
        }

        "curve" -> {
            val x2 = (el.x2 ?: (el.x + 140f)) * sx
            val y2 = (el.y2 ?: el.y) * sy
            val cx = (el.cx ?: (el.x + (el.x2 ?: (el.x + 140f))) / 2f) * sx
            val cy = (el.cy ?: (minOf(el.y, el.y2 ?: el.y) - 55f)) * sy
            val path = Path().apply {
                moveTo(x, y)
                quadraticTo(cx, cy, x2, y2)
            }
            tip = drawProgressivePath(path, pal.stroke, strokeW, p, el.dashed)
        }

        "check" -> {
            val s = ((sx + sy) / 2f)
            val path = Path().apply {
                moveTo(x - 10f * s, y)
                lineTo(x - 2f * s, y + 8f * s)
                lineTo(x + 12f * s, y - 9f * s)
            }
            tip = drawProgressivePath(path, pal.stroke, strokeW * 1.3f, p)
        }

        "icon" -> {
            val r = 24f * ((sx + sy) / 2f)
            val path = Path().apply {
                when (el.icon) {
                    "sun" -> {
                        addOval(Rect(x - r * 0.65f, y - r * 0.65f, x + r * 0.65f, y + r * 0.65f))
                        for (i in 0 until 8) {
                            val a = i * (PI / 4.0)
                            moveTo(x + (r * 0.9f * cos(a)).toFloat(), y + (r * 0.9f * sin(a)).toFloat())
                            lineTo(x + (r * 1.25f * cos(a)).toFloat(), y + (r * 1.25f * sin(a)).toFloat())
                        }
                    }
                    "drop" -> {
                        moveTo(x, y - r)
                        cubicTo(x + r * 0.8f, y, x + r * 0.8f, y + r, x, y + r)
                        cubicTo(x - r * 0.8f, y + r, x - r * 0.8f, y, x, y - r)
                    }
                    "leaf" -> {
                        moveTo(x - r * 0.8f, y + r * 0.7f)
                        cubicTo(x - r * 0.7f, y - r * 0.4f, x + r * 0.1f, y - r, x + r, y - r * 0.8f)
                        cubicTo(x + r * 0.8f, y + r * 0.2f, x + r * 0.2f, y + r * 0.9f, x - r * 0.8f, y + r * 0.7f)
                    }
                    else -> {
                        addOval(Rect(x - r * 0.6f, y - r * 0.8f, x + r * 0.6f, y + r * 0.4f))
                        moveTo(x - r * 0.35f, y + r * 0.65f)
                        lineTo(x + r * 0.35f, y + r * 0.65f)
                        moveTo(x - r * 0.25f, y + r * 0.9f)
                        lineTo(x + r * 0.25f, y + r * 0.9f)
                    }
                }
            }
            tip = drawProgressivePath(path, pal.stroke, strokeW, p)
        }
    }

    // Crisp native canvas text label rendering
    val label = el.label
    if (!label.isNullOrBlank()) {
        val baseSize = when (el.kind) {
            "heading" -> 32f
            "formula" -> if (el.size == "lg") 24f else 19f
            "circle" -> if (label.length <= 4) 24f else 15f
            else -> when (el.size) {
                "lg" -> 21f
                "sm" -> 15f
                else -> 18f
            }
        }
        val paint = Paint().apply {
            isAntiAlias = true
            color = pal.text.copy(alpha = textAlpha).toArgb()
            textSize = baseSize * ((sx + sy) / 2f).coerceAtLeast(0.55f)
            textAlign = if (el.kind == "check") Paint.Align.LEFT else Paint.Align.CENTER
            typeface = when (el.kind) {
                "formula" -> Typeface.MONOSPACE
                "heading" -> Typeface.create(Typeface.SERIF, Typeface.BOLD_ITALIC)
                else -> Typeface.create(Typeface.SANS_SERIF, if (el.kind == "circle") Typeface.BOLD else Typeface.NORMAL)
            }
        }
        val lines = label.split("\n")
        val lh = paint.textSize * 1.25f
        val startX = if (el.kind == "check") x + 22f * sx else x
        val startY = if (el.kind == "check") {
            y + paint.textSize * 0.35f
        } else {
            y - ((lines.size - 1) * lh) / 2f + paint.textSize * 0.35f
        }
        lines.forEachIndexed { idx, line ->
            drawContext.canvas.nativeCanvas.drawText(line, startX, startY + idx * lh, paint)
        }
    }

    return tip
}
