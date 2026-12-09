package sg.hackrift.gazectl

import android.graphics.Color
import android.inputmethodservice.InputMethodService
import android.view.Gravity
import android.view.KeyEvent
import sg.hackrift.gazecore.KEY_GROUPS
import sg.hackrift.gazecore.decodeGroups
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout

/**
 * A keyboard with huge keys and word prediction.
 *
 * It contains no gaze code at all. Its keys are ordinary Buttons, so they show up as
 * clickable accessibility nodes, and GazeAccessibilityService snaps to and presses them
 * exactly like any other app's buttons. That keeps one input path (and one set of
 * timings) for everything, and the keyboard also works by touch for a caregiver.
 */
class GazeIme : InputMethodService() {
    private lateinit var predRow: LinearLayout
    private val words = ("i you the to and is it my me for that what please can not yes no want need help water " +
        "pain nurse doctor call toilet hungry thirsty cold hot tired sleep bed turn medicine thank thanks love okay " +
        "sorry hurt now later today home family mum dad phone tv music more how when where why good bad very lah " +
        // further words for one-step decoding (ranked after the ones above)
        "have be do with this are was at so we he she they your will just like get go on of in a am up down " +
        "here there come see look take give put stop open close door window light off over back head leg arm " +
        "chest stomach sick dizzy sore itchy breathe drink eat food tea coffee dinner lunch breakfast blanket " +
        "wash bath shower glasses son daughter wife husband friend morning night tomorrow soon wait again sit " +
        "lie down side pillow hurts feel feeling better worse little bit time who could would should").split(" ")
    private val seq = mutableListOf<String>()   // one-step: letter groups of the current word
    private var spelling = false                // ...or this word is spelled two-step

    override fun onCreateInputView(): View {
        val dm = resources.displayMetrics
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.rgb(8, 12, 24))
            // ~55% of the screen: each key ~150x150 px, larger than phone gaze error after snapping.
            layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, (dm.heightPixels * 0.55).toInt())
        }
        predRow = row(root)
        // Two-step keyboard (as on the desktop): 6 big letter groups, then the letter.
        // Rows 1-2 show the groups; picking one swaps them for that group's letters.
        groupRows = listOf(row(root), row(root))
        showGroups()
        val ctl = row(root)
        key(ctl, "space") {
            // space after a group sequence takes the top decoded word
            val best = decodeGroups(seq, words, 1).firstOrNull()
            if (seq.isNotEmpty() && best != null) { seq.clear(); type("$best ") } else { seq.clear(); spelling = false; type(" ") }
        }
        key(ctl, "⌫") {
            if (seq.isNotEmpty()) seq.removeAt(seq.size - 1) else currentInputConnection?.deleteSurroundingText(1, 0)
            refresh()
        }
        key(ctl, "Spell…", Color.DKGRAY) { seq.clear(); spelling = true; showGroups(); refresh() }
        key(ctl, "AI", Color.rgb(74, 43, 122)) { GazeBus.imeAction("ai") }
        key(ctl, "Speak", Color.rgb(31, 77, 92)) { GazeBus.speak(currentText()) }
        key(ctl, "Send", Color.rgb(179, 38, 30)) {
            // Many chat apps treat Enter as send; others ignore the IME action - try both.
            currentInputConnection?.performEditorAction(android.view.inputmethod.EditorInfo.IME_ACTION_SEND)
            sendDownUpKeyEvents(KeyEvent.KEYCODE_ENTER)
        }
        key(ctl, "Hide", Color.DKGRAY) { requestHideSelf(0) }
        refresh()
        return root
    }

    private lateinit var groupRows: List<LinearLayout>

    private fun showGroups() {
        groupRows.forEach { it.removeAllViews() }
        KEY_GROUPS.forEachIndexed { i, g ->
            key(groupRows[i / 3], g.uppercase().toList().joinToString(" ")) {
                if (spelling) showLetters(g) else { seq.add(g); refresh() }   // one-step: add the group
            }
        }
    }

    private fun showLetters(g: String) {
        groupRows.forEach { it.removeAllViews() }
        g.forEach { c -> key(groupRows[0], c.uppercase()) { type(c.toString()); showGroups() } }
        key(groupRows[1], "Back", Color.DKGRAY) { showGroups() }
    }

    private fun row(parent: LinearLayout) = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL
        parent.addView(this, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
    }

    private fun key(row: LinearLayout, label: String, bg: Int = Color.rgb(43, 58, 85), onTap: () -> Unit) {
        row.addView(Button(this).apply {
            text = label; textSize = 22f; setTextColor(Color.WHITE); setBackgroundColor(bg); gravity = Gravity.CENTER
            contentDescription = label   // the label the accessibility service (and the AI) sees
            setOnClickListener { onTap() }
        }, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1f).apply { setMargins(4, 4, 4, 4) })
    }

    private fun currentText() = currentInputConnection?.getTextBeforeCursor(500, 0)?.toString() ?: ""

    private fun type(s: String) { currentInputConnection?.commitText(s, 1); refresh() }

    private fun refresh() {
        val before = currentText()
        val partial = if (before.endsWith(" ") || before.isEmpty()) "" else before.substringAfterLast(' ').lowercase()
        val sugg = if (seq.isNotEmpty()) decodeGroups(seq, words) else words.filter { it.startsWith(partial) && it != partial }.take(4)
        val cut = if (seq.isNotEmpty()) 0 else partial.length   // decoded words are not typed yet
        predRow.removeAllViews()
        sugg.forEach { w ->
            key(predRow, w, Color.rgb(43, 90, 58)) {
                seq.clear(); spelling = false
                currentInputConnection?.deleteSurroundingText(cut, 0)
                currentInputConnection?.commitText("$w ", 1)
                refresh()
            }
        }
    }
}
