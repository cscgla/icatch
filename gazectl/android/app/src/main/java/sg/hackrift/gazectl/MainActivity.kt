package sg.hackrift.gazectl

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.provider.Settings
import android.text.InputType
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/**
 * One-time caregiver setup. After this the user never needs to touch the phone:
 * the accessibility service starts the camera and everything else is by eye.
 */
class MainActivity : Activity() {
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(48, 96, 48, 48) }
        fun btn(label: String, onTap: () -> Unit) = col.addView(Button(this).apply { text = label; textSize = 18f; setOnClickListener { onTap() } })
        val fields = mutableMapOf<String, EditText>()
        fun field(hint: String, key: String, value: String, secret: Boolean = false) = col.addView(EditText(this).apply {
            this.hint = hint; setText(value)
            if (secret) inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
            fields[key] = this
        })
        col.addView(TextView(this).apply { text = "gazectl setup (for the caregiver)"; textSize = 24f })
        btn("1. Allow camera + microphone + notifications") {
            requestPermissions(arrayOf(Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO, Manifest.permission.POST_NOTIFICATIONS), 1)
        }
        btn("2. Turn on gazectl in Accessibility") { startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) }
        btn("3. Enable + choose the gaze keyboard") { startActivity(Intent(Settings.ACTION_INPUT_METHOD_SETTINGS)) }
        field("Claude API key (for AI suggestions)", "api_key", GazeBus.apiKey(this), secret = true)
        field("Carer alert URL, e.g. https://ntfy.sh/your-secret-topic", "webhook", GazeBus.webhook(this))
        btn("Save") { fields.forEach { (k, e) -> GazeBus.save(this, k, e.text.toString().trim()) }; title = "Saved" }
        btn("Recalibrate now") { GazeBus.calibrate?.invoke() ?: run { title = "Turn on the accessibility service first" } }
        setContentView(ScrollView(this).apply { addView(col) })
    }
}
